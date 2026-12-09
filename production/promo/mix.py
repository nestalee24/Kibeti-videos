"""Mix a promo soundtrack from the scene's cue list: lofi bed + synthesised SFX (+ voiceover).
usage: python3 mix.py <cues.json> <sfxDir> <voDir> <music.wav> <musicStart> <muted|voiced> <out.wav>
Levels: muted  -> music -18 LUFS, SFX on top;  voiced -> voice -16 LUFS, music -27 LUFS ducked a further 5 dB
under the voice, SFX -3 dB. Master: -14 LUFS integrated, peaks limited to -1 dBFS."""
import json, subprocess, sys, numpy as np, pyloudnorm as pyln
from scipy.io import wavfile
cues_p, sfx_d, vo_d, music_p, m0, mode, out = sys.argv[1:8]; m0 = float(m0)
SR = 48000; C = json.load(open(cues_p)); dur = C["dur"]; N = int(dur * SR)
meter = pyln.Meter(SR)
def load(p, start=0.0, length=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", p] + (["-t", str(length)] if length else []) + ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
def place(buf, x, t, g=1.0):
    s = int(round(t * SR)); e = min(N, s + len(x))
    if s < N: buf[s:e] += x[:e - s] * g
def lufs(x): return meter.integrated_loudness(x.astype(np.float64))
def to_lufs(x, target): return x * 10 ** ((target - lufs(x)) / 20)

sfx = np.zeros(N); vo = np.zeros(N); spans = []
vspans = [(c["t"], c["t"] + len(load(f"{vo_d}/line_{c['s'][2:]}.wav")) / SR) for c in C["cues"] if c["s"].startswith("vo")] if mode == "voiced" else []
for c in C["cues"]:
    if c["s"].startswith("vo"):
        if mode != "voiced": continue
        y = load(f"{vo_d}/line_{c['s'][2:]}.wav"); place(vo, y, c["t"]); spans.append((c["t"], c["t"] + len(y) / SR))
    else:
        under = any(a - .05 < c["t"] < b for a, b in vspans)          # SFX landing on a spoken word: pull back 6 dB
        place(sfx, load(f"{sfx_d}/{c['s']}.wav"), c["t"], 10 ** ((c["g"] - (6 if under else 0)) / 20))
music = load(music_p, m0, dur + 0.5)[:N]; music = np.pad(music, (0, N - len(music)))
t = np.arange(N) / SR
music *= np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 2.2, 0, 1) ** 1.3      # quick fade in, long fade out
if mode == "voiced":
    vin = np.concatenate([vo[int(a * SR):int(b * SR)] for a, b in spans]); vo *= 10 ** ((-16 - lufs(vin)) / 20)
    music = to_lufs(music, -27)
    duck = np.zeros(N)
    for a, b in spans: duck[(t > a - .15) & (t < b + .1)] = 1
    k = int(.25 * SR); duck = np.convolve(duck, np.ones(k) / k, "same")              # smooth 250 ms ramps
    music *= 10 ** (-5 * duck / 20); sfx *= 10 ** (-3 / 20)
else:
    music = to_lufs(music, -18)
mix = music + sfx + vo
mix = to_lufs(mix, -14)
tmp = out + ".pre.wav"; wavfile.write(tmp, SR, mix.astype(np.float32))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "alimiter=limit=0.891:attack=2:release=40:level=disabled", "-ar", str(SR), out], check=True)
y = load(out)
print(f"{mode}: {lufs(y):.1f} LUFS, peak {20*np.log10(np.max(np.abs(y))):.1f} dBFS")
