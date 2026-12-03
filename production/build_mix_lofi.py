"""Music bed from the client's three lofi / jazz-hop tracks, mixed under the narration.

- Each track is loudness-matched (-16 LUFS), then chained 1 -> 2 -> 3 -> (track 1 again for the outro)
  with 6 s equal-power crossfades, cut to exactly 600 s.
- Level: the bed sits at about -25 LUFS while the narrator speaks and rises smoothly to about -19 LUFS
  in the music-only moments (opening, scene breaks, ending), with 0.8 s rises and 0.5 s falls.
- The voice is mastered on its own to -15 LUFS; the mix is only peak-limited (-1.5 dBTP) so the bed
  keeps the level set here.

usage: python3 build_mix_lofi.py <scratch>   (reads vo/vo.wav, vo/vo_timeline.json; writes music/lofi_bed.wav, mix.wav)
"""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile

S = sys.argv[1]; SR = 48000; DUR = 600.0
HERE = os.path.dirname(os.path.abspath(__file__))
TRACKS = [f"{HERE}/music/lofi_1.mp3", f"{HERE}/music/lofi_2.mp3", f"{HERE}/music/lofi_3.mp3"]
os.makedirs(f"{S}/music", exist_ok=True)

def run(*a): subprocess.run(list(a), check=True)
def lufs(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(out.split("I:")[-1].split("LUFS")[0])

# 1) loudness-match each track to -16 LUFS (two-pass linear loudnorm)
norm = []
for i, t in enumerate(TRACKS):
    o = f"{S}/music/t{i + 1}.wav"
    m = subprocess.run(["ffmpeg", "-hide_banner", "-i", t, "-af", "loudnorm=I=-16:TP=-2:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex("{"): m.rindex("}") + 1])
    run("ffmpeg", "-v", "error", "-y", "-i", t, "-af",
        f"loudnorm=I=-16:TP=-2:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}",
        "-ar", str(SR), "-ac", "2", o)
    norm.append(o)

# 2) chain with 6 s equal-power crossfades; reprise track 1 for the outro; cut to 600 s with a 7 s fade
order = norm + [norm[0]]
filt = "".join(f"[{i}:a]" for i in range(2)) + "acrossfade=d=6:c1=qsin:c2=qsin[a1];"
filt += "[a1][2:a]acrossfade=d=6:c1=qsin:c2=qsin[a2];[a2][3:a]acrossfade=d=6:c1=qsin:c2=qsin[a3];"
filt += f"[a3]atrim=0:{DUR},asetpts=N/SR/TB,afade=t=in:st=0:d=0.6,afade=t=out:st={DUR - 7}:d=7[out]"
run("ffmpeg", "-v", "error", "-y", *sum((["-i", o] for o in order), []), "-filter_complex", filt, "-map", "[out]", "-ar", str(SR), f"{S}/music/lofi_bed.wav")

def load(p, ch=2):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()
N = int(DUR * SR)
vo = load(f"{S}/vo/vo.wav"); mu = load(f"{S}/music/lofi_bed.wav")
vo = np.pad(vo, ((0, max(0, N - len(vo))), (0, 0)))[:N]; mu = np.pad(mu, ((0, max(0, N - len(mu))), (0, 0)))[:N]

# 3) voice alone to -15 LUFS
wavfile.write(f"{S}/vo_st.wav", SR, vo)
g_vo = -15 - lufs(f"{S}/vo_st.wav"); vo *= 10 ** (g_vo / 20)

# 4) bed envelope: speech spans (padded, gaps < 1.6 s bridged) -> -25 LUFS; elsewhere -19 LUFS
tl = json.load(open(f"{S}/vo/vo_timeline.json"))
spans = sorted((e["start"] - 0.5, e["end"] + 0.35) for e in tl["events"] if "line" in e)
merged = []
for a, b in spans:
    if merged and a - merged[-1][1] < 1.6: merged[-1][1] = max(merged[-1][1], b)
    else: merged.append([a, b])
bed_lufs = -16.0
UNDER, OPEN = -26.0 - bed_lufs, -19.0 - bed_lufs           # gains in dB relative to the -16 LUFS bed (-26 lands at about -25 LUFS measured)
env = np.full(N, OPEN, np.float32)
for a, b in merged: env[int(max(a, 0) * SR): int(min(b, DUR) * SR)] = UNDER
first = merged[0][0]
env[: int(first * SR)] += 7.0    # track 1 opens quietly; lift it under the papercut hook so the opening has energy
# asymmetric smoothing: falls quickly (0.5 s) before speech, rises slowly (0.8 s) after it
out = env.copy(); up, down = 1 / (0.8 * SR), 1 / (0.5 * SR); step_db = OPEN + 7.0 - UNDER
for i in range(1, N):
    d = env[i] - out[i - 1]
    out[i] = out[i - 1] + np.clip(d, -step_db * down, step_db * up)
gain = 10 ** (out / 20)
mix = vo + mu * gain[:, None]
wavfile.write(f"{S}/premix.wav", SR, mix.astype(np.float32))
run("ffmpeg", "-v", "error", "-y", "-i", f"{S}/premix.wav", "-af", "alimiter=limit=0.74:attack=3:release=60:level=false", "-ar", str(SR), "-c:a", "pcm_s16le", f"{S}/mix.wav")

# report measured levels
def seg_lufs(arr, a, b, name):
    p = f"{S}/_seg.wav"; wavfile.write(p, SR, arr[int(a * SR): int(b * SR)]); return name, round(lufs(p), 1)
bedonly = mu * gain[:, None]
speech = [(a, b) for a, b in merged if b - a > 6]
a, b = speech[len(speech) // 2]
print("voice", seg_lufs(vo, a, b, "")[1], "LUFS | bed under voice", seg_lufs(bedonly, a, b, "")[1], "LUFS | bed in opening", seg_lufs(bedonly, 0.5, 8, "")[1], "LUFS | whole mix", round(lufs(f"{S}/mix.wav"), 1))
