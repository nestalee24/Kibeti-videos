"""Two-presenter narration with Google Gemini multi-speaker TTS: "Charon" (M) and "Sulafat" (F), each steered
by a natural-language style prompt, reading like co-anchors on a news desk (calm, teacher-like, handing over cleanly).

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
SPEAKERS = {"M": ("Kamau", "Charon", "Natural well spoken urban Kenyan man with a rich, urban well spoken Kenyan accent"),
            "F": ("Achieng", "Sulafat", "Natural well spoken urban Kenyan woman with a warm, rich, urban well spoken Kenyan accent")}
VOICE = "Charon+Sulafat"
STYLE = " | ".join(f"{v[0]}: {v[2]}" for v in SPEAKERS.values())
DIRECTION = ("Two presenters co-host an explainer video for a Kenyan audience, the way two news anchors share a bulletin: "
             "each picks up smoothly from the other, with the same steady pace and energy, so it flows as one conversation. "
             "Tone: a calm, patient teacher explaining how something works. Friendly and clear, never a sales pitch: "
             "no hype, no exaggerated excitement, even energy, a comfortable conversational pace (not slow), clear articulation, natural breaths and "
             "short pauses at commas and full stops. Say 'KES' amounts as shillings, 'M-Pesa' as em-pesa, and Kenyan "
             "names naturally.")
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
    if n == 1: lines = ["**F:** Think of us as your helping hand, guiding you to achieve your goals with ease."]
    for l in lines:
        m2 = re.match(r"\*\*([MF]):\*\*\s*(.*)", l)
        paras.append({"scene": n, "spk": m2.group(1) if m2 else "M", "text": m2.group(2) if m2 else l})

SAY = [(r"\*", ""), (r"P9A", "P nine A"), (r"Mauzo360", "Mauzo three-sixty"), (r"SHIF", "S.H.I.F."), (r"T-bills", "T-bills")]
def say(t):
    for a, b in SAY: t = re.sub(a, b, t)
    return t

def tts(model, text, path):
    if os.path.exists(path): return
    voices = " ".join(f"{v[0]}'s voice: {v[2][0].lower() + v[2][1:]}." for v in SPEAKERS.values())
    body = {"contents": [{"parts": [{"text": f"{DIRECTION} {voices} Read every line exactly as written, in the voice of the "
                                             f"speaker named before it; never say the speaker names.\n\nTRANSCRIPT\n{text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"], "temperature": 0.8,
                                 "speechConfig": {"multiSpeakerVoiceConfig": {"speakerVoiceConfigs": [
                                     {"speaker": v[0], "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": v[1]}}} for v in SPEAKERS.values()]}}}}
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
line = lambda i: f"{SPEAKERS[paras[i]['spk']][0]}: {say(paras[i]['text'])}"
if os.environ.get("SAMPLE"):            # e.g. SAMPLE=1-9 -> one request, OUT/sample.wav, nothing else
    a, b = map(int, os.environ["SAMPLE"].split("-")); text = "\n".join(line(i) for i in range(a, b + 1))
    raw = f"{OUT}/takes/sample_{hashlib.sha1((model + DIRECTION + STYLE + text).encode()).hexdigest()[:10]}.wav"
    tts(model, text, raw)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", "highpass=f=70,deesser=i=0.3,acompressor=threshold=-20dB:ratio=2.2:attack=10:release=150:makeup=2,loudnorm=I=-16:TP=-1.5",
                    "-ar", "48000", f"{OUT}/sample.wav"], check=True)
    print("sample:", f"{OUT}/sample.wav"); sys.exit(0)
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
    text = "\n".join(line(i) for i in idx)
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
    # Guard against a clipped word ending: if a clip opens with a short burst (< 0.35 s) followed by a real pause
    # (>= 0.3 s), that burst is the tail of the previous paragraph's last word, so move the cut to after it.
    hop = int(0.01 * SR)
    for k in range(1, len(idx)):
        a0, a1 = int(cuts[k] * SR), int(cuts[k + 1] * SR)
        env_ = np.array([np.abs(x[j:j + hop]).max() for j in range(a0, a1 - hop, hop)])
        loud = np.where(env_ > 0.012)[0]
        if not len(loud): continue
        j = loud[0]; q = 0; e_ = j
        while e_ < len(env_) and (e_ - q) - j < 35:       # scan while the burst is still short enough to be a word tail
            if env_[e_] > 0.012: q = 0
            else:
                q += 1
                if q >= 30: break
            e_ += 1
        if q >= 30 and (e_ - q) - j < 35 and np.any(env_[e_:] > 0.012):
            burst_end = e_ - q + 1; quiet_end = burst_end
            while quiet_end < len(env_) and env_[quiet_end] <= 0.012: quiet_end += 1
            new = (a0 + ((burst_end + quiet_end) // 2) * hop) / SR
            print(f"  group {sc}: word tail moved back into paragraph {idx[k - 1]} (cut {cuts[k]:.2f} -> {new:.2f} s)")
            cuts[k] = new
    for k, i in enumerate(idx):
        takes[i] = trim(x[int(cuts[k] * SR): int(cuts[k + 1] * SR)])
        f = int(0.008 * SR); takes[i][:f] *= np.linspace(0, 1, f); takes[i][-f:] *= np.linspace(1, 0, f)   # no clicks at the edges
        # gently slow any paragraph read faster than ~195 words a minute (time-stretch, pitch kept)
        wpm = len(paras[i]["text"].split()) / (len(takes[i]) / SR) * 60
        if wpm > 186:
            tmp = f"{OUT}/takes/_slow_{i}.wav"; wavfile.write(tmp, SR, takes[i])
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", tmp, "-af", f"atempo={178 / wpm:.4f}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
            takes[i] = np.frombuffer(raw, np.float32).copy(); print(f"  para {i}: {wpm:.0f} wpm -> 178 wpm")
    print(f"group {grp}: {len(idx)} paragraphs, " + ", ".join(f"{len(takes[i]) / SR:.1f}s" for i in idx))
for i, p in enumerate(paras): print(f"{i:02d} {p['spk']} {len(takes[i]) / SR:5.1f}s  {p['text'][:60]}")
# match the two presenters' levels (RMS of speech above a gate), so neither sounds closer to the mic
def speech_rms(x): x = x[np.abs(x) > 0.02]; return float(np.sqrt(np.mean(x ** 2))) if len(x) else 1.0
lvl = {k: speech_rms(np.concatenate([takes[i] for i, p in enumerate(paras) if p["spk"] == k])) for k in SPEAKERS}
ref = float(np.mean(list(lvl.values())))
# per paragraph: bring each line to the common speech level (within +-3 dB), which also evens out drift inside one voice
for i, p in enumerate(paras):
    g = ref / speech_rms(takes[i]); takes[i] = takes[i] * float(np.clip(g, 10 ** (-3 / 20), 10 ** (3 / 20)))
print("speaker levels", {k: round(20 * np.log10(v), 1) for k, v in lvl.items()})

# Assembly: music-only opening, scene lead-ins, natural gaps, holds solved to hit TARGET.
TARGET = float(os.environ.get("TARGET", 600.0))
lead = {1: 8.6, 2: 1.4}; lead.update({n: 3.4 for n in range(3, 12)})
tail = 9.0
hold_w = {2: 1.5, 3: 1, 6: 2, 7: 2.5, 9: 2.5, 11: 2, 12: 3, 13: 2, 14: 2.5, 15: 2.5, 16: 1.5, 18: 2.5, 20: 1.5, 21: 3, 22: 2, 23: 1.5,
          24: 2, 25: 1.5, 26: 1.5, 27: 2, 29: 2.5, 30: 2.5, 31: 2, 32: 2, 35: 2.5, 36: 1.5, 37: 2.5, 39: 1.5, 40: 2, 42: 2.5, 43: 2,
          45: 1.5, 47: 2, 48: 1.5}
# co-anchor timing: a hand-over is picked up a little quicker than a pause within one presenter's lines
gaps = [random.uniform(0.35, 0.5) if i + 1 < len(paras) and paras[i + 1]["spk"] != p["spk"] and paras[i + 1]["scene"] == p["scene"]
        else random.uniform(0.55, 0.85) for i, p in enumerate(paras)]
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
    timeline.append({"line": i, "para": i, "scene": p["scene"], "speaker": SPEAKERS[p["spk"]][1], "text": p["text"], "start": round(start, 3), "end": round(t, 3), "words": []})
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
