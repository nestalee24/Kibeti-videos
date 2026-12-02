"""Whisper pass over the narration: word timings for the edit, plus a transcript for QA.

Runs openai-whisper locally with word timestamps, then matches the heard words to each scripted
paragraph (inside that paragraph's time span) and writes them into vo_timeline.json.
Also writes whisper_transcript.json (segments + words) and whisper_qa.json (per paragraph:
script text, heard text, word error rate) for the QA reviewer.

usage: python3 align_words.py <voDir> [model]
"""
import difflib, json, re, sys
import whisper

D = sys.argv[1]; MODEL = sys.argv[2] if len(sys.argv) > 2 else "small.en"
tl = json.load(open(f"{D}/vo_timeline.json"))
model = whisper.load_model(MODEL)
res = model.transcribe(f"{D}/vo.wav", language="en", word_timestamps=True, condition_on_previous_text=False,
                       initial_prompt="Kibeti, Karibu, Wanjiru, M-Pesa, Fuliza, SACCO, Kitengela, chama, Mauzo360, PAYE, NSSF, SHIF, P9A, Kibe, Beti, Tibi.")
words = [{"w": w["word"].strip(), "t": round(w["start"], 3), "e": round(w["end"], 3), "p": round(w.get("probability", 0), 3)}
         for s in res["segments"] for w in s.get("words", [])]
json.dump({"model": MODEL, "text": res["text"], "words": words}, open(f"{D}/whisper_transcript.json", "w"), indent=1)

norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("-", " "))
qa = []
for ev in [e for e in tl["events"] if "line" in e]:
    heard = [w for w in words if w["t"] >= ev["start"] - 0.25 and w["t"] < ev["end"] + 0.25]
    ev["words"] = [{"w": w["w"], "t": w["t"], "d": round(w["e"] - w["t"], 3)} for w in heard]
    a, b = norm(ev["text"]).split(), norm(" ".join(w["w"] for w in heard)).split()
    sm = difflib.SequenceMatcher(a=a, b=b)
    errs = sum(max(i2 - i1, j2 - j1) for op, i1, i2, j1, j2 in sm.get_opcodes() if op != "equal")
    qa.append({"para": ev["para"], "start": ev["start"], "script": ev["text"], "heard": " ".join(w["w"] for w in heard),
               "wer": round(errs / max(len(a), 1), 3), "low_confidence": [w["w"] for w in heard if w["p"] < 0.5]})
json.dump(tl, open(f"{D}/vo_timeline.json", "w"), indent=1)
json.dump(qa, open(f"{D}/whisper_qa.json", "w"), indent=1)
bad = [q for q in qa if q["wer"] > 0.08]
print(f"paragraphs {len(qa)}, mean WER {sum(q['wer'] for q in qa) / len(qa):.3f}, over 8%: {[q['para'] for q in bad]}")
