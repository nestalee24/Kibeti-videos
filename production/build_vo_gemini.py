"""Narration with Google Gemini TTS, voice "Charon", steered by a natural-language style prompt.

One request per script paragraph (keeps the intonation flowing across sentences), cached by hash.
Takes are trimmed, joined with natural pauses and music-only holds solved so the track is exactly
TARGET seconds, then mastered. Word timings come from Whisper (align_words.py), not from the TTS.

The API key is never read here: the environment's network secret for generativelanguage.googleapis.com
injects it into each request (the placeholder header below is replaced by the proxy).

usage: python3 build_vo_gemini.py <outDir>
"""
import base64, hashlib, json, os, random, re, subprocess, sys, time, urllib.request, urllib.error
import numpy as np
from scipy.io import wavfile

OUT = sys.argv[1]; os.makedirs(f"{OUT}/takes", exist_ok=True)
SR = 48000
VOICE = "Charon"
STYLE = "Natural well spoken urban Kenyan man with a rich, urban well spoken Kenyan accent"
DIRECTION = ("Read this as a relaxed, confident product walkthrough for a Kenyan audience: warm, conversational and "
             "flowing, with clear articulation, natural breaths and short pauses at commas and full stops. "
             "Say 'KES' amounts as shillings, 'M-Pesa' as em-pesa, and Kenyan names naturally.")
MODEL = os.environ.get("TTS_MODEL", "")          # chosen automatically when empty
API = "https://generativelanguage.googleapis.com/v1beta"
random.seed(7)

# Key: a network secret (preferred, injected by the proxy) or, for a one-off run, a file named in GEMINI_KEY_FILE
# that lives outside the repository. The key is never written into the project.
KEY = open(os.environ["GEMINI_KEY_FILE"]).read().strip() if os.environ.get("GEMINI_KEY_FILE") else "injected-by-proxy"
def http(method, url, body=None):
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read())

def pick_model():
    if MODEL: return MODEL
    names = [m["name"].split("/")[-1] for m in http("GET", f"{API}/models?pageSize=200")["models"]]
    tts = [n for n in names if "tts" in n]
    print("TTS models available:", tts)
    for pref in ("pro", "flash"):                   # the Pro TTS model is the most natural
        for n in tts:
            if pref in n: return n
    raise SystemExit("no TTS model available for this key")

script = open(os.path.join(os.path.dirname(__file__), "../script/kibeti-10min-script.md")).read()
paras = []
for block in re.split(r"\n## ", script)[1:]:
    m = re.match(r"SCENE (\d+)", block)
    if not m: continue
    n = int(m.group(1))
    lines = [l[2:].strip() for l in block.splitlines() if l.startswith("> ")]
    if n == 1: lines = ["Think of us as your helping hand, guiding you to achieve your goals with ease."]
    for l in lines: paras.append({"scene": n, "text": l})

SAY = [(r"\*", ""), (r"P9A", "P nine A"), (r"Mauzo360", "Mauzo three-sixty"), (r"SHIF", "S.H.I.F."), (r"T-bills", "T-bills")]
def say(t):
    for a, b in SAY: t = re.sub(a, b, t)
    return t

def tts(model, text, path):
    if os.path.exists(path): return
    body = {"contents": [{"parts": [{"text": f"{STYLE}. {DIRECTION}\n\nSay:\n{text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"], "temperature": 0.9,
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}}}}
    for attempt in range(6):
        try:
            r = http("POST", f"{API}/models/{model}:generateContent", body)
            part = r["candidates"][0]["content"]["parts"][0]["inlineData"]
            rate = int(re.search(r"rate=(\d+)", part.get("mimeType", "rate=24000")).group(1))
            pcm = np.frombuffer(base64.b64decode(part["data"]), np.int16).astype(np.float32) / 32768
            wavfile.write(path, rate, pcm); return
        except urllib.error.HTTPError as e:
            msg = e.read()[:2000]; print("HTTP", e.code, msg[:200])
            if e.code in (400, 401, 403): raise
            if e.code == 429:
                if b"PerDay" in msg or b"per day" in msg.lower(): raise SystemExit("daily TTS quota used up for " + model)
                time.sleep(35); continue
        except Exception as e:
            print("retry", e)
        time.sleep(4 + attempt * 6)
    raise RuntimeError("TTS failed: " + text[:50])

def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def trim(x, thr=0.006):
    idx = np.where(np.abs(x) > thr)[0]
    return x[max(idx[0] - int(0.04 * SR), 0): min(idx[-1] + int(0.12 * SR), len(x))]

model = pick_model(); print("model:", model)
# One request per SCENE (free-tier quotas allow only a few requests a minute), read as one continuous take,
# then split back into paragraphs at the pauses Whisper finds between them.
import difflib, whisper
wmodel = whisper.load_model(os.environ.get("WHISPER_MODEL", "small.en"))
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
takes = [None] * len(paras)
# free tier: 10 requests per model per day, so scenes are grouped into a few long takes
GROUPS = json.loads(os.environ.get("TTS_GROUPS", "[[1,2,3],[4,5],[6,7],[8,9,10,11]]"))
last_call = 0.0
for gi, grp in enumerate(GROUPS):
    sc = gi + 1
    idx = [i for i, p in enumerate(paras) if p["scene"] in grp]
    text = "\n\n".join(say(paras[i]["text"]) for i in idx)
    h = hashlib.sha1(f"{model}|{VOICE}|{STYLE}|{DIRECTION}|{text}".encode()).hexdigest()[:12]
    path = f"{OUT}/takes/group{sc:02d}_{h}.wav"
    if not os.path.exists(path):
        wait = 22 - (time.time() - last_call)
        if wait > 0: time.sleep(wait)
        tts(model, text, path); last_call = time.time()
    x = load(path)
    if len(idx) == 1:
        takes[idx[0]] = trim(x); print(f"scene {sc}: 1 paragraph, {len(takes[idx[0]]) / SR:.1f}s"); continue
    # word timestamps for the scene take, aligned to the script words
    r = wmodel.transcribe(path, language="en", word_timestamps=True, condition_on_previous_text=False)
    heard = [(norm(w["word"]), w["start"], w["end"]) for s_ in r["segments"] for w in s_.get("words", []) if norm(w["word"])]
    script_words, owner = [], []
    for k, i in enumerate(idx):
        for w in paras[i]["text"].split():
            if norm(w): script_words.append(norm(w)); owner.append(k)
    sm = difflib.SequenceMatcher(a=script_words, b=[h_[0] for h_ in heard], autojunk=False)
    first_heard = {}; last_heard = {}
    for blk in sm.get_matching_blocks():
        for j in range(blk.size):
            k = owner[blk.a + j]; t0, t1 = heard[blk.b + j][1], heard[blk.b + j][2]
            first_heard.setdefault(k, t0); last_heard[k] = max(last_heard.get(k, 0), t1)
    cuts = [0.0]
    for k in range(1, len(idx)):
        a_, b_ = last_heard.get(k - 1), first_heard.get(k)
        if a_ is None or b_ is None: raise SystemExit(f"group {sc}: could not place paragraph {k}: {paras[idx[k]]['text'][:50]}")
        # cut in the middle of the LONGEST pause between the two paragraphs (a sentence break), never in a short
        # gap between two words: Whisper writes numbers as digits ("15,000"), so the last matched script word can
        # sit before the true end of the paragraph.
        lo, hi = int(a_ * SR), max(int(a_ * SR) + 1, int(b_ * SR))
        hop = int(0.01 * SR); env_ = np.array([np.abs(x[j:j + hop]).max() for j in range(lo, hi, hop)]) if hi - lo > hop else np.zeros(1)
        # take the LAST pause of at least 0.2 s before the next paragraph's first word: inside a number such as
        # "fifteen | thousand" the TTS may pause longer than at the paragraph break, so "longest" is not safe.
        quiet = env_ < 0.012; runs, cur = [], 0
        for j, q in enumerate(quiet):
            if q: cur += 1
            else:
                if cur: runs.append((j - cur, j)); cur = 0
        if cur: runs.append((len(quiet) - cur, len(quiet)))
        good = [r for r in runs if r[1] - r[0] >= 20] or runs
        cut = lo + int(((good[-1][0] + good[-1][1]) / 2) * hop) if good else (lo + hi) // 2
        cuts.append(cut / SR)
    cuts.append(len(x) / SR)
    for k, i in enumerate(idx):
        takes[i] = trim(x[int(cuts[k] * SR): int(cuts[k + 1] * SR)])
        # gently slow any paragraph read faster than ~195 words a minute (time-stretch, pitch kept)
        wpm = len(paras[i]["text"].split()) / (len(takes[i]) / SR) * 60
        if wpm > 195:
            tmp = f"{OUT}/takes/_slow_{i}.wav"; wavfile.write(tmp, SR, takes[i])
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", tmp, "-af", f"atempo={185 / wpm:.4f}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
            takes[i] = np.frombuffer(raw, np.float32).copy(); print(f"  para {i}: {wpm:.0f} wpm -> 185 wpm")
    print(f"group {grp}: {len(idx)} paragraphs, " + ", ".join(f"{len(takes[i]) / SR:.1f}s" for i in idx))
for i, p in enumerate(paras): print(f"{i:02d} {len(takes[i]) / SR:5.1f}s  {p['text'][:60]}")

# Assembly: music-only opening, scene lead-ins, natural gaps, holds solved to hit TARGET.
TARGET = float(os.environ.get("TARGET", 600.0))
lead = {1: 8.6, 2: 1.4}; lead.update({n: 3.4 for n in range(3, 12)})
tail = 9.0
hold_w = {2: 1.5, 3: 1, 6: 2, 7: 2.5, 9: 2.5, 11: 2, 12: 3, 13: 2, 14: 2.5, 15: 2.5, 16: 1.5, 18: 2.5, 20: 1.5, 21: 3, 22: 2, 23: 1.5,
          24: 2, 25: 1.5, 26: 1.5, 27: 2, 29: 2.5, 30: 2.5, 31: 2, 32: 2, 35: 2.5, 36: 1.5, 37: 2.5, 39: 1.5, 40: 2, 42: 2.5, 43: 2,
          45: 1.5, 47: 2, 48: 1.5}
gaps = [random.uniform(0.55, 0.85) for _ in paras]
base = sum(len(x) / SR for x in takes) + sum(gaps) + sum(lead.values()) + tail
scale = (TARGET - base) / sum(hold_w.values())
print("speech+gaps", round(base, 1), "hold scale", round(scale, 3))
if scale < 0.2: raise SystemExit("narration too long for TARGET; shorten the script or raise TARGET")
track = []; t = 0.0; timeline = []; prev = None
def add(x):
    global t; track.append(x); t += len(x) / SR
def sil(s): add(np.zeros(int(round(s * SR)), np.float32))
for i, (p, x) in enumerate(zip(paras, takes)):
    if p["scene"] != prev:
        timeline.append({"scene_start": p["scene"], "t": round(t, 3)}); sil(lead[p["scene"]]); prev = p["scene"]
    start = t; add(x)
    timeline.append({"line": i, "para": i, "scene": p["scene"], "text": p["text"], "start": round(start, 3), "end": round(t, 3), "words": []})
    sil(gaps[i] + (hold_w.get(i, 0) * scale))
sil(tail)
y = np.concatenate(track)[: int(TARGET * SR)]
y = np.pad(y, (0, int(TARGET * SR) - len(y)))
wavfile.write(f"{OUT}/vo_raw.wav", SR, y)
json.dump({"duration": TARGET, "voice": VOICE, "model": model, "style": STYLE, "events": timeline}, open(f"{OUT}/vo_timeline.json", "w"), indent=1)
# Mastering: rumble cut, gentle presence, light de-ess and compression. No added reverb (the voice is already natural).
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{OUT}/vo_raw.wav", "-af",
                "highpass=f=70,equalizer=f=3000:t=q:w=1.2:g=1.0,deesser=i=0.3,acompressor=threshold=-20dB:ratio=2.2:attack=10:release=150:makeup=2,alimiter=limit=0.85:level=false",
                "-ar", "48000", f"{OUT}/vo.wav"], check=True)
print("done", len(y) / SR)
