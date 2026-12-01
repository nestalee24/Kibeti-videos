"""Build the narration: one TTS call per script paragraph (keeps natural intonation),
then assemble with breaths, varied pauses and gentle mastering. Outputs vo.wav + vo_timeline.json."""
import asyncio, json, os, re, random, subprocess, sys
import numpy as np, edge_tts
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

OUT = sys.argv[1]; os.makedirs(OUT + "/lines", exist_ok=True)
SR = 48000; VOICE = "en-KE-AsiliaNeural"
random.seed(7); np.random.seed(7)

script = open(os.path.join(os.path.dirname(__file__), "../script/kibeti-10min-script.md")).read()
scenes = []
for block in re.split(r"\n## ", script)[1:]:
    num = int(re.match(r"SCENE (\d+)", block).group(1))
    lines = [l[2:].strip() for l in block.splitlines() if l.startswith("> ")]
    if num == 1:
        lines = ["Think of us as your helping hand, guiding you to achieve your goals with ease."]
    scenes.append((num, lines))

SAY = [  # pronunciation helpers (display text keeps the original)
    (r"\*", ""), (r"PAYE", "P.A.Y.E."), (r"P9A", "P nine A"), (r"IPOs", "I.P.O.s"),
    (r"T-bills", "T bills"), (r"Mauzo360", "Mauzo three-sixty"), (r"SACCO", "Sacco"), (r"SHIF", "S.H.I.F."), (r"PIN", "PIN"),
    (r" — ", ", "), (r"“|”|\"", ""),
]
def say(t):
    for a, b in SAY: t = re.sub(a, b, t)
    return t

async def tts(i, text, rate, pitch):
    path = f"{OUT}/lines/{i:03d}.mp3"; words = []
    for attempt in range(4):
        try:
            c = edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch, boundary="WordBoundary",
                                     proxy=os.environ.get("HTTPS_PROXY"))
            words = []
            with open(path, "wb") as f:
                async for ch in c.stream():
                    if ch["type"] == "audio": f.write(ch["data"])
                    elif ch["type"] == "WordBoundary":
                        words.append({"w": ch["text"], "t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7})
            return path, words
        except Exception as e:
            print("retry", i, e); await asyncio.sleep(2 + attempt * 3)
    raise RuntimeError(f"TTS failed for line {i}")

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def trim(x, thr=0.004):
    idx = np.where(np.abs(x) > thr)[0]
    a = max(idx[0] - int(0.03 * SR), 0); b = min(idx[-1] + int(0.08 * SR), len(x))
    return x[a:b], a / SR

def breath(dur, level):
    """Soft nasal/mouth inhale: shaped pink-ish noise through two formant bands."""
    n = int(dur * SR); w = np.random.randn(n)
    w = np.cumsum(w); w -= np.convolve(w, np.ones(400) / 400, "same")       # brown-ish -> remove drift
    w = sosfilt(butter(2, [350, 2600], "bandpass", fs=SR, output="sos"), w)
    w += 0.5 * sosfilt(butter(2, [1100, 1900], "bandpass", fs=SR, output="sos"), np.random.randn(n))
    t = np.linspace(0, 1, n); env = np.sin(np.pi * np.clip(t * 1.15, 0, 1)) ** 1.6 * (0.6 + 0.4 * t)
    w = w * env; return (w / (np.max(np.abs(w)) + 1e-9) * level).astype(np.float32)

async def main():
    plan = []; i = 0; pi = 0
    for num, lines in scenes:
        for k, text in enumerate(lines):
            r = random.choice([-9, -8, -8, -7, -6]); p = random.choice([-2, -1, 0, 0, 1])
            if num == 11 and k == len(lines) - 1: r = -12          # slow, warm sign-off
            sents = [x for x in re.split(r"(?<=[.?!])\s+(?=[A-Z“\"])", text) if x.strip()]
            for j, sent in enumerate(sents):
                plan.append(dict(i=i, para=pi, scene=num, k=k, j=j, last=(j == len(sents) - 1), text=sent, para_text=text,
                                 tts=say(sent), rate=f"{r:+d}%", pitch=f"{p:+d}Hz")); i += 1
            pi += 1
    sem = asyncio.Semaphore(4)
    async def job(p):
        async with sem: return await tts(p["i"], p["tts"], p["rate"], p["pitch"])
    res = await asyncio.gather(*[job(p) for p in plan])

    TARGET = float(os.environ.get("TARGET", 600.0))
    lead = {1: 8.6, 2: 1.4}; lead.update({n: 3.8 for n in range(3, 12)})
    tail_after_last = 9.0
    # extra demo time after these paragraphs (relative weights; solved to hit TARGET)
    hold_w = {2:1.5,3:1,6:2,7:2.5,9:2.5,11:2,12:3,13:2,14:2.5,15:2.5,16:1.5,18:2.5,20:1.5,21:3,22:2,23:1.5,24:2,25:1.5,
              26:1.5,27:2,29:2.5,30:2.5,31:2,32:2,35:2.5,36:1.5,37:2.5,39:1.5,40:2,42:2.5,43:2,45:1.5,47:2,48:1.5}
    clips = [trim(load(path)) for path, _ in res]
    gaps = []
    for idx, p in enumerate(plan):
        if p["last"]: g = random.uniform(0.7, 1.0) if not p["text"].endswith("?") else random.uniform(0.8, 1.05)
        else: g = random.uniform(0.28, 0.45) if not p["text"].endswith("?") else random.uniform(0.4, 0.55)
        gaps.append(g)
    breaths = [(len(p["text"]) > 40 and (p["j"] == 0 and random.random() < 0.85 or p["j"] > 0 and random.random() < 0.35)) for p in plan]
    bdur = [random.uniform(0.32, 0.48) for _ in plan]; blev = [random.uniform(0.016, 0.028) for _ in plan]; bgap = [random.uniform(0.06, 0.12) for _ in plan]
    base = sum(len(c[0]) / SR for c in clips) + sum(gaps) + sum(lead[n] for n in lead) + tail_after_last \
         + sum(bdur[i] + bgap[i] for i in range(len(plan)) if breaths[i])
    scale = (TARGET - base) / sum(hold_w.values()); print("base", round(base, 2), "hold scale", round(scale, 3))
    assert 0.3 < scale < 3, "holds out of range"
    track = [np.zeros(0, np.float32)]; t = 0.0; timeline = []
    def add(x):
        nonlocal t; track.append(x); t += len(x) / SR
    def sil(s): add(np.zeros(int(round(s * SR)), np.float32))
    prev_scene = None
    for idx, (p, (path, words), (x, off)) in enumerate(zip(plan, res, clips)):
        if p["scene"] != prev_scene:
            timeline.append({"scene_start": p["scene"], "t": round(t, 3)})
            sil(lead[p["scene"]]); prev_scene = p["scene"]
        if breaths[idx]:
            add(breath(bdur[idx], blev[idx])); sil(bgap[idx])
        start = t; add(x)
        timeline.append({"line": p["i"], "para": p["para"], "scene": p["scene"], "text": p["text"], "start": round(start, 3), "end": round(t, 3),
                         "words": [{"w": w["w"], "t": round(start + w["t"] - off, 3), "d": round(w["d"], 3)} for w in words]})
        sil(gaps[idx])
        if p["last"] and p["para"] in hold_w: sil(hold_w[p["para"]] * scale)
    sil(tail_after_last)
    y = np.concatenate(track)
    wavfile.write(f"{OUT}/vo_raw.wav", SR, y)
    json.dump({"duration": round(len(y) / SR, 3), "events": timeline}, open(f"{OUT}/vo_timeline.json", "w"), indent=1)
    print("duration", len(y) / SR)

asyncio.run(main())

# Mastering: rumble cut, a little warmth and presence, gentle de-essing and compression, a very light room.
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{OUT}/vo_raw.wav", "-af",
                "highpass=f=75,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=1.2,deesser=i=0.35,"
                "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,aecho=0.85:0.6:19|31:0.07|0.045,alimiter=limit=0.89",
                "-ar", "48000", f"{OUT}/vo.wav"], check=True)
