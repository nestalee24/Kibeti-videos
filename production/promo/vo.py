"""Voiceover for a 30-second Kibeti feature promo: one Gemini TTS request per video (single speaker),
split into lines at the pauses so each line can be placed on its own cue.

usage: GEMINI_KEY_FILE=... python3 vo.py <spec.json> <outDir>
The key is read from GEMINI_KEY_FILE (outside the repo) or injected by the network proxy; never written here.
"""
import base64, json, os, re, subprocess, sys, time, urllib.request, urllib.error
import numpy as np
from scipy.io import wavfile

API = "https://generativelanguage.googleapis.com/v1beta"
MODEL = os.environ.get("TTS_MODEL", "gemini-3.1-flash-tts-preview")
KEY = open(os.environ["GEMINI_KEY_FILE"]).read().strip() if os.environ.get("GEMINI_KEY_FILE") else "injected-by-proxy"
VOICES = {"F": ("Sulafat", "a natural, well-spoken urban Kenyan woman with a warm, rich, urban Kenyan accent"),
          "M": ("Charon", "a natural, well-spoken urban Kenyan man with a rich, urban Kenyan accent")}
STYLE = ("Read this short app feature video voiceover as {desc}. Sound like a friend showing someone a neat trick on "
         "their phone: warm, bright, relaxed and clear, with a light smile in the voice. Never a sales pitch, never "
         "hyped. Comfortable, natural pace. Leave a clear one-second pause between lines. Read the lines exactly as "
         "written and nothing else.\n\n")
SR = 24000

def tts(text, voice, path):
    if os.path.exists(path): return
    body = {"contents": [{"parts": [{"text": text}]}],
            "generationConfig": {"responseModalities": ["AUDIO"], "temperature": 0.7,
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    for attempt in range(5):
        try:
            req = urllib.request.Request(f"{API}/models/{MODEL}:generateContent", method="POST", data=json.dumps(body).encode(),
                                         headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
            with urllib.request.urlopen(req, timeout=300) as r: res = json.loads(r.read())
            part = res["candidates"][0]["content"]["parts"][0]["inlineData"]
            pcm = np.frombuffer(base64.b64decode(part["data"]), np.int16).astype(np.float32) / 32768
            wavfile.write(path, SR, pcm); return
        except urllib.error.HTTPError as e:
            msg = e.read()[:400]; print("HTTP", e.code, msg[:200])
            if e.code in (400, 401, 403): raise
            if e.code == 429 and b"day" in msg.lower(): raise SystemExit("daily TTS quota used up")
            time.sleep(35 if e.code == 429 else 5)
        except Exception as e:
            print("retry", e); time.sleep(5)
    raise RuntimeError("TTS failed")

def split(x, n):
    """Split a take into n lines at the n-1 longest pauses."""
    hop = int(0.01 * SR); env = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    on = env > 0.012; idx = np.where(on)[0]; s0, s1 = idx[0], idx[-1]
    gaps = []; i = s0
    while i < s1:
        if not on[i]:
            j = i
            while j < s1 and not on[j]: j += 1
            gaps.append((j - i, i, j)); i = j
        else: i += 1
    cuts = sorted(sorted(gaps, reverse=True)[:n - 1], key=lambda g: g[1])
    if len(cuts) < n - 1: raise SystemExit(f"found {len(cuts) + 1} lines, expected {n}")
    bounds = [s0] + [c for g in cuts for c in (g[1], g[2])] + [s1 + 1]
    segs = []
    for a, b in zip(bounds[::2], bounds[1::2]):
        a = max(0, a * hop - int(0.04 * SR)); b = min(len(x), b * hop + int(0.12 * SR))
        y = x[a:b].copy(); f = int(0.008 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); segs.append(y)
    return segs

if __name__ == "__main__":
    spec = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    v = spec.get("voice", "F"); lines = [l["text"] for l in spec["vo"]]
    say = [re.sub(r"\bKES\b", "K E S", l) for l in lines]
    take = f"{out}/take.wav"
    tts(STYLE.format(desc=VOICES[v][1]) + "\n".join(say), VOICES[v][0], take)
    sr, x = wavfile.read(take); x = x.astype(np.float32)
    segs = split(x, len(lines))
    info = []
    for i, y in enumerate(segs):
        wavfile.write(f"{out}/line_{i}.wav", SR, y); info.append({"i": i, "dur": round(len(y) / SR, 3), "text": lines[i]})
        print(f"line {i}: {len(y) / SR:5.2f}s  {lines[i]}")
    json.dump(info, open(f"{out}/lines.json", "w"), indent=1)
