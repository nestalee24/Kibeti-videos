"""Mix a promo soundtrack (stereo, 48 kHz) from the scene's cue list: music bed + SFX (+ voiceover).
usage: python3 mix.py <cues.json> <sfxDir> <voDir> <music.wav> <musicStart> <muted|voiced> <out.wav>

Voice   : high-pass 80 Hz, gentle compression, a little presence and de-essing, -16 LUFS (voiced only).
Music   : stereo, -27 LUFS under the voice and ducked a further 5 dB while it speaks (250 ms ramps);
          -17 LUFS in the muted cut. Cue "dip" pulls it down 7 dB for a beat before a big hit.
SFX     : levelled per cue; a name ending in "_rev" plays the sound reversed (a riser into a hit);
          each cue can carry a pan (-1..1). SFX landing on a spoken word are pulled back 6 dB.
Master  : light glue compression, -14 LUFS integrated, true peak limited to -1 dBTP.

MUSIC_LUFS=<x> (env, e.g. -40.5): a quiet, steady bed instead. The music sits at <x> LUFS in the FINISHED file, with no
ducking, in both cuts. The muted cut is the voiced mix minus the voice at the same gain (no loudness push), so the music
and SFX play exactly as loud as they do under the voice."""
import json, subprocess, sys, numpy as np, pyloudnorm as pyln
from scipy.io import wavfile
cues_p, sfx_d, vo_d, music_p, m0, mode, out = sys.argv[1:8]; m0 = float(m0)
SR = 48000; C = json.load(open(cues_p)); dur = C["dur"]; N = int(dur * SR)
meter = pyln.Meter(SR)
VOICE_FX = "highpass=f=80,acompressor=threshold=-21dB:ratio=2.5:attack=6:release=90:makeup=2,equalizer=f=180:t=q:w=1.2:g=-1.5,equalizer=f=4200:t=q:w=1.4:g=2,deesser=i=0.35"

def load(p, start=0.0, length=None, ch=1, af=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", p] + (["-t", str(length)] if length else []) + (["-af", af] if af else []) + \
          ["-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"]
    x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
    return x.reshape(-1, ch) if ch > 1 else x
def place(buf, x, t, g=1.0, pan=0.0):
    s = int(round(t * SR)); e = min(N, s + len(x))
    if s >= N or e <= max(s, 0): return
    a = max(0, -s); y = x[a:e - s] * g
    if buf.ndim == 2:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)        # constant-power pan
        buf[max(s, 0):e, 0] += y * l * 1.414; buf[max(s, 0):e, 1] += y * r * 1.414
    else: buf[max(s, 0):e] += y
def lufs(x): return meter.integrated_loudness(x.astype(np.float64))
def to_lufs(x, target): return x * 10 ** ((target - lufs(x)) / 20)
def ramp(mask, ms): k = max(1, int(ms / 1000 * SR)); return np.convolve(mask, np.ones(k) / k, "same")

t = np.arange(N) / SR
sfx = np.zeros((N, 2)); vo = np.zeros(N); spans = []; cache = {}
import os
BED = os.environ.get("MUSIC_LUFS"); BED = float(BED) if BED else None
if mode == "voiced" or BED is not None:
    for c in C["cues"]:
        if c["s"].startswith("vo"):
            y = load(f"{vo_d}/line_{c['s'][2:]}.wav", af=VOICE_FX)
            if "a0" in c:                                            # a phrase cut out of the line (placed on the beat)
                y = y[int(c["a0"] * SR):int(c["a1"] * SR)].copy(); f = int(.012 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
            place(vo, y, c["t"]); spans.append((c["t"], c["t"] + len(y) / SR))
for c in C["cues"]:
    s = c["s"]
    if s.startswith("vo") or s == "dip": continue
    rev = s.endswith("_rev"); name = s[:-4] if rev else s
    if name not in cache: cache[name] = load(f"{sfx_d}/{name}.wav")
    y = cache[name][::-1].copy() if rev else cache[name]
    tt = c["t"] - (len(y) / SR if rev else 0)                    # a reversed sound ends on its cue time
    under = any(a - .05 < c["t"] < b for a, b in spans)
    place(sfx, y, tt, 10 ** ((c["g"] - (6 if under else 0)) / 20), c.get("p", 0.0))

music = load(music_p, m0, dur + 0.5, ch=2)[:N]; music = np.pad(music, ((0, N - len(music)), (0, 0)))
env = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 2.2, 0, 1) ** 1.3          # quick fade in, long fade out
dip = np.zeros(N)
for c in C["cues"]:
    if c["s"] == "dip": dip[(t > c["t"]) & (t < c["t"] + c.get("d", .35))] = 1
env *= 10 ** (-7 * ramp(dip, 60) / 20)
if BED is not None:
    vin = np.concatenate([vo[int(a * SR):int(b * SR)] for a, b in spans]); vo *= 10 ** ((-16 - lufs(vin)) / 20)
    sfx *= 10 ** (-3 / 20)
    glue = "acompressor=threshold=-14dB:ratio=1.6:attack=20:release=200"
    def master(x, path, gain_db=None):
        tmp = path + ".pre.wav"; wavfile.write(tmp, SR, x.astype(np.float32))
        if gain_db is None:
            meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", f"{glue},loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
            J = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
            af = (f"{glue},loudnorm=I=-14:TP=-1:LRA=11:measured_I={J['input_i']}:measured_TP={J['input_tp']}:measured_LRA={J['input_lra']}:"
                  f"measured_thresh={J['input_thresh']}:offset={J['target_offset']}:linear=true")
        else: af = f"{glue},volume={gain_db:.2f}dB"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"{af},alimiter=limit=0.891:attack=1:release=50:level=disabled", "-ar", str(SR), path], check=True)
        os.remove(tmp); return load(path, ch=2)
    dry = sfx + vo[:, None]; G = -14 - lufs(dry)                    # what the master will add, near enough
    music = to_lufs(music, BED - G) * env[:, None]
    pre = music + sfx + vo[:, None]
    yv = master(pre, out if mode == "voiced" else out + ".voiced.wav")
    gain = lufs(yv) - lufs(pre)                                       # the gain the master really applied
    if mode == "muted": y = master(music + sfx, out, gain); os.remove(out + ".voiced.wav")
    else: y = yv
    print(f"{mode}: {lufs(y):.1f} LUFS, peak {20*np.log10(np.max(np.abs(y))):.1f} dBFS, music bed {lufs(music) + gain:.1f} LUFS")
    sys.exit(0)
if mode == "voiced":
    vin = np.concatenate([vo[int(a * SR):int(b * SR)] for a, b in spans]); vo *= 10 ** ((-16 - lufs(vin)) / 20)
    music = to_lufs(music, -27)
    duck = np.zeros(N)
    for a, b in spans: duck[(t > a - .15) & (t < b + .1)] = 1
    env *= 10 ** (-5 * ramp(duck, 250) / 20); sfx *= 10 ** (-3 / 20)
else:
    music = to_lufs(music, -17)
music *= env[:, None]
mix = music + sfx + vo[:, None]
tmp = out + ".pre.wav"; wavfile.write(tmp, SR, mix.astype(np.float32))
# glue + loudness + true-peak limit in ffmpeg (two-pass loudnorm for an exact -14 LUFS)
glue = "acompressor=threshold=-14dB:ratio=1.6:attack=20:release=200"
meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", f"{glue},loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
J = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
ln = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={J['input_i']}:measured_TP={J['input_tp']}:measured_LRA={J['input_lra']}:"
      f"measured_thresh={J['input_thresh']}:offset={J['target_offset']}:linear=true")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"{glue},{ln},alimiter=limit=0.891:attack=1:release=50:level=disabled", "-ar", str(SR), out], check=True)
y = load(out, ch=2)
print(f"{mode}: {lufs(y):.1f} LUFS, peak {20*np.log10(np.max(np.abs(y))):.1f} dBFS")
