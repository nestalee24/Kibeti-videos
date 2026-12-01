"""Mix narration + music with timeline-driven ducking, then loudness-normalise to -14 LUFS."""
import json, subprocess, sys
import numpy as np
from scipy.io import wavfile
S = sys.argv[1]; SR = 48000; DUR = 600.0
def load(p, ch=2):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()
vo = load(f"{S}/vo/vo.wav"); mu = load(f"{S}/music/music_raw.wav")
N = int(DUR * SR); vo = np.pad(vo, ((0, max(0, N - len(vo))), (0, 0)))[:N]; mu = np.pad(mu, ((0, max(0, N - len(mu))), (0, 0)))[:N]
tl = json.load(open(f"{S}/vo/vo_timeline.json"))
spans = sorted((e["start"] - 0.35, e["end"] + 0.45) for e in tl["events"] if "line" in e)
merged = []
for a, b in spans:  # bridge gaps shorter than 1.2 s so the music doesn't pump between sentences
    if merged and a - merged[-1][1] < 1.2: merged[-1][1] = max(merged[-1][1], b)
    else: merged.append([a, b])
duck_db = -16.0; base_db = 4.0
g = np.zeros(N, np.float32)
for a, b in merged: g[int(max(a, 0) * SR):int(min(b, DUR) * SR)] = duck_db
k = int(0.35 * SR); kern = np.ones(k, np.float32) / k
g = np.convolve(g, kern, "same")                       # smooth 350 ms ramps
gain = 10 ** ((g + base_db) / 20)
t = np.arange(N) / SR
gain *= np.clip(t / 1.5, 0, 1) * np.clip((DUR - t) / 7.0, 0, 1)   # fade in / out
mix = vo + mu * gain[:, None]
wavfile.write(f"{S}/premix.wav", SR, mix.astype(np.float32))
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{S}/premix.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=20:print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
af = (f"loudnorm=I=-14:TP=-1.5:LRA=20:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
      f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{S}/premix.wav", "-af", af, "-ar", "48000", "-c:a", "pcm_s16le", f"{S}/mix.wav"], check=True)
print("duck spans", len(merged))
