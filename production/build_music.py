"""Compose an original warm Afro-acoustic bed (96 BPM, D major, 240 bars = 600 s) and render it with FluidSynth."""
import json, random, subprocess, sys
import mido
OUT = sys.argv[1]; TL = json.load(open(sys.argv[2]))
random.seed(11)
BPM = 96; TPB = 480; BAR = 4 * TPB; BARS = 240; SEC_PER_BAR = 60 / BPM * 4
mid = mido.MidiFile(ticks_per_beat=TPB)
def track(ch, prog, vol, pan, name):
    t = mido.MidiTrack(); mid.tracks.append(t); t.name = name
    if ch != 9: t.append(mido.Message("program_change", channel=ch, program=prog, time=0))
    t.append(mido.Message("control_change", channel=ch, control=7, value=vol, time=0))
    t.append(mido.Message("control_change", channel=ch, control=10, value=pan, time=0))
    t.append(mido.Message("control_change", channel=ch, control=91, value=50, time=0))  # reverb send
    return t
ev = {}  # name -> list of (abs_tick, msg)
def note(name, ch, tick, n, vel, dur):
    j = random.randint(-14, 14) if name not in ("pad", "bass") else 0
    tick = max(0, tick + j); vel = max(1, min(127, vel + random.randint(-7, 7)))
    ev.setdefault(name, []).append((tick, mido.Message("note_on", channel=ch, note=n, velocity=vel)))
    ev.setdefault(name, []).append((tick + dur, mido.Message("note_off", channel=ch, note=n, velocity=0)))

# D  A  Bm  G   (I V vi IV), with a lift to Em-A on every 4th loop for variety
PROG = [(50, [0, 4, 7]), (45, [0, 4, 7]), (47, [0, 3, 7]), (43, [0, 4, 7])]
ALT = [(50, [0, 4, 7]), (45, [0, 4, 7]), (52, [0, 3, 7]), (45, [0, 4, 7])]

# intensity per bar from scene starts: 3 = title-card beat, 1 = under voice, 0 = intro opening
scene_t = {e["scene_start"]: e["t"] for e in TL["events"] if "scene_start" in e}
first_line = {}
for e in TL["events"]:
    if "line" in e: first_line.setdefault(e["scene"], e["start"])
level = []
for b in range(BARS):
    t0 = b * SEC_PER_BAR; lv = 1
    if t0 < 3.0: lv = 0
    elif t0 < 8.0: lv = 2
    for s, st in scene_t.items():
        if s > 1 and st - 0.5 <= t0 < first_line[s] - 0.6: lv = 2
    if t0 >= 590: lv = 3
    level.append(lv)

for b in range(BARS):
    root, iv = (ALT if (b // 4) % 4 == 3 else PROG)[b % 4]; T = b * BAR; lv = level[b]
    chord = [root + 12 + i for i in iv]
    final = b >= BARS - 2
    # pad
    for n in chord: note("pad", 0, T, n + 12, 40 if lv else 34, BAR - 10)
    if final:
        if b == BARS - 2:
            for n in [50 + 12, 54 + 12, 57 + 12, 62 + 12]: note("pad", 0, T, n, 46, 2 * BAR - 60)
            for k, n in enumerate([62, 66, 69, 74, 78]): note("marimba", 1, T + k * 60, n, 70, BAR)
            note("bass", 3, T, 38, 72, 2 * BAR - 60); note("kalimba", 4, T + 240, 86, 60, BAR)
        continue
    # nylon guitar arpeggio (8ths)
    if lv >= 1:
        arp = [root + 12, root + 19, root + 12 + iv[1] + 12, root + 19, root + 24, root + 19, root + 12 + iv[1] + 12, root + 19]
        for k, n in enumerate(arp): note("guitar", 2, T + k * 240, n, 54 if lv == 1 else 62, 420)
    # bass
    if lv >= 1:
        for pos, iv_, v in [(0, 0, 74), (720, 7, 60), (960, 0, 68), (1680, 12 if b % 2 else 7, 56)]:
            note("bass", 3, T + pos, root - 12 + iv_ + 12 if root < 45 else root - 12 + iv_, v, 220)
    # marimba afro-pop riff (16th grid), lighter under voice
    if lv >= 1:
        pat = [0, 3, 6, 8, 10, 12, 14] if b % 2 == 0 else [0, 2, 6, 7, 10, 13]
        tones = [root + 24 + i for i in iv] + [root + 36]
        for k, pos in enumerate(pat):
            if lv == 1 and k % 2 == 1: continue
            note("marimba", 1, T + pos * 120, tones[(k + b) % len(tones)], 66 if lv == 1 else 80, 200)
    # kalimba sparkle in intro and title beats
    if lv in (0, 2, 3) or b % 8 == 7:
        for k in range(4 if lv != 1 else 2):
            note("kalimba", 4, T + random.choice([0, 2, 4, 5, 6, 7]) * 240, root + 36 + random.choice(iv), 48 if lv == 1 else 60, 400)
    # percussion
    if lv >= 1:
        for s16 in range(16):
            v = (34 if s16 % 2 else 22) + (8 if lv >= 2 else 0)
            note("perc", 9, T + s16 * 120, 82, v, 60)  # shaker
        if lv >= 2:
            for pos, n, v in [(0, 64, 58), (360, 63, 50), (480, 63, 44), (960, 64, 56), (1320, 62, 48), (1440, 63, 50)]:
                note("perc", 9, T + pos, n, v, 100)  # congas
        elif b % 2 == 1:
            note("perc", 9, T + 1440, 64, 40, 100)

tracks = {"pad": track(0, 89, 70, 64, "pad"), "marimba": track(1, 12, 92, 52, "marimba"), "guitar": track(2, 24, 88, 78, "guitar"),
          "bass": track(3, 33, 90, 64, "bass"), "kalimba": track(4, 108, 70, 40, "kalimba"), "perc": track(9, 0, 80, 70, "perc")}
tempo = mido.MidiTrack(); mid.tracks.insert(0, tempo); tempo.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM), time=0))
for name, t in tracks.items():
    last = 0
    for tick, msg in sorted(ev.get(name, []), key=lambda x: (x[0], x[1].type == "note_on")):
        t.append(msg.copy(time=tick - last)); last = tick
mid.save(f"{OUT}/music.mid")
subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.55", "-r", "48000", "-F", f"{OUT}/music_raw.wav",
                "/usr/share/sounds/sf2/FluidR3_GM.sf2", f"{OUT}/music.mid"], check=True)
print("levels", "".join(map(str, level)))
