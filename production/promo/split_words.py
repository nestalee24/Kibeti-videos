"""Re-split a promo voiceover take into its lines using Whisper word timings (robust to pauses inside a line).
usage: python3 split_words.py <spec.json> <voDir>"""
import json, sys, re, numpy as np
from scipy.io import wavfile
import whisper
spec = json.load(open(sys.argv[1])); D = sys.argv[2]
lines = [l["text"] for l in spec["vo"]]
sr, x = wavfile.read(f"{D}/take.wav"); x = x.astype(np.float32)
m = whisper.load_model("base.en")
r = m.transcribe(f"{D}/take.wav", word_timestamps=True, language="en")
W = [w for s in r["segments"] for w in s["words"]]
print(" ".join(w["word"].strip() for w in W))
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
# line starts: the first Whisper word matching each line's key (spec "key", else its first word), searched in
# order from a little before where the word count expects it; falls back to the word-count guess, snapped to the longest gap
starts = [0]; acc = 0
for i, l in enumerate(lines[1:], 1):
    acc += len(lines[i - 1].split()); key = norm(spec["vo"][i].get("key", l.split()[0]))
    lo = starts[-1] + 1; hit = next((j for j in range(lo, len(W)) if norm(W[j]["word"]) and
               (norm(W[j]["word"]).startswith(key) or key.startswith(norm(W[j]["word"])))), None)
    if hit is None:
        k = min(max(acc, lo), len(W) - 1); cands = [j for j in (k - 1, k, k + 1) if lo <= j < len(W)]
        hit = max(cands, key=lambda j: (W[j]["start"] - W[j - 1]["end"]) - (0.02 if j != k else 0))
    starts.append(hit)
info = []
for i, k in enumerate(starts):
    k2 = starts[i + 1] if i + 1 < len(starts) else len(W)
    a = max(0.0, W[k]["start"] - 0.06); b = W[k2 - 1]["end"] + 0.18
    if i + 1 < len(starts): b = min(b, W[k2]["start"] - 0.05)
    y = x[int(a * sr):int(b * sr)].copy(); f = int(0.01 * sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    words = [{"w": w["word"].strip(), "t": w["start"] - a, "e": w["end"] - a} for w in W[k:k2]]
    # cap pauses inside the line at CAP s (cut out the middle of the silence), shifting later word times
    # shorten every pause longer than CAP, found from the audio level (Whisper's word edges run into pauses)
    CAP = 0.45; hop = int(.01 * sr); out = []; pos = 0; removed = []
    env = np.array([np.sqrt(np.mean(y[q0:q0 + hop] ** 2)) for q0 in range(0, len(y) - hop, hop)])
    thr = 0.12 * np.percentile(env, 90); quiet = env < thr; j = 0
    while j < len(quiet):
        if quiet[j]:
            k = j
            while k < len(quiet) and quiet[k]: k += 1
            if j > 5 and k < len(quiet) - 5 and (k - j) * hop / sr > CAP + .05:      # inner pauses only
                c0 = j * hop + int(CAP / 2 * sr); c1 = k * hop - int(CAP / 2 * sr)
                out.append(y[pos:c0]); pos = c1; removed.append((c0 / sr, (c1 - c0) / sr))
            j = k
        else: j += 1
    for w in words:
        d = sum(r for c, r in removed if c < w["t"]); w["t"] -= d; w["e"] -= d
    out.append(y[pos:]); y = np.concatenate(out) if len(out) > 1 else y
    for w in words: w["t"] = round(w["t"], 3); w["e"] = round(w["e"], 3)
    wavfile.write(f"{D}/line_{i}.wav", sr, y)
    info.append({"i": i, "dur": round(len(y) / sr, 3), "text": lines[i], "heard": " ".join(w["w"] for w in words), "words": words})
    print(f"line {i}: {len(y)/sr:5.2f}s  {info[-1]['heard']}")
json.dump(info, open(f"{D}/lines.json", "w"), indent=1)
