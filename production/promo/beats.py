"""Beat grid for a promo's music bed, so cuts, camera kicks and pops land on the music.
usage: python3 beats.py <music.wav> <approxStart> <dur> <anchor> <out.json>
Finds the beats near <approxStart>, picks the downbeat phase (the strongest of the 4), then shifts the start
(by less than one bar) so a downbeat falls exactly on <anchor> seconds of video (e.g. the big reveal).
Writes {"start": musicStart, "bpm": ..., "beats": [{"t": videoTime, "d": isDownbeat}, ...]}."""
import json, sys, numpy as np, librosa
path, m0, dur, anchor, out = sys.argv[1], *map(float, sys.argv[2:5]), sys.argv[5]
y, sr = librosa.load(path, sr=22050, mono=True, offset=max(0, m0 - 4), duration=dur + 12)
off = max(0, m0 - 4)
env = librosa.onset.onset_strength(y=y, sr=sr)
tempo, fr = librosa.beat.beat_track(onset_envelope=env, sr=sr)
bt = librosa.frames_to_time(fr, sr=sr) + off
strength = env[fr]
phase = int(np.argmax([strength[p::4].mean() for p in range(4)]))      # which of every 4 beats hits hardest
down = bt[phase::4]
# choose the downbeat closest to (m0 + anchor) and start the music so it lands on the anchor
target = m0 + anchor; db = down[np.argmin(np.abs(down - target))]; start = db - anchor
beats = [{"t": round(b - start, 3), "d": bool((i - phase) % 4 == 0)} for i, b in enumerate(bt) if 0 <= b - start <= dur]
json.dump({"start": round(float(start), 3), "bpm": float(np.atleast_1d(tempo)[0]), "beats": beats}, open(out, "w"))
print(f"start {start:.2f}s  bpm {float(np.atleast_1d(tempo)[0]):.1f}  {len(beats)} beats, downbeat on {anchor}s")
