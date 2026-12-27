"""PAYDAY: music and sound, all made here.  144 beats a minute: one beat is 10 frames, so every cut lands on the grid.  usage: python3 score.py <workdir>  -> mix.wav"""
import sys, os, subprocess, numpy as np, mido; from scipy.signal import butter, sosfilt, fftconvolve; from scipy.io import wavfile
W = sys.argv[1]; SR = 48000; NF = 680; LEN = NF * 2000; F = lambda f: f / 24; B = lambda b: b * 10 / 24; pi = np.pi; rng = np.random.default_rng(3); db = lambda d: 10 ** (d / 20); tt = lambda d: np.arange(int(d * SR)) / SR; noise = lambda d: rng.standard_normal(int(d * SR))
def flt(x, f, k, o=2): return sosfilt(butter(o, np.minimum(f, SR * .49), k, fs=SR, output='sos'), x, axis=0)
bp = lambda x, a, b, o=2: flt(x, [a, b], 'band', o); lp = lambda x, f, o=2: flt(x, f, 'low', o); hp = lambda x, f, o=2: flt(x, f, 'high', o)
env = lambda d, a=.002, tau=.1: np.minimum(1, tt(d) / a) * np.exp(-tt(d) / tau) * np.clip((d - tt(d)) / .01, 0, 1)
def st(x, p=0.): return np.c_[x * np.cos((p + 1) * pi / 4), x * np.sin((p + 1) * pi / 4)] * 1.41 if x.ndim == 1 else x
def put(bus, t, x, g=1., p=0., wrap=False):
    x = st(x, p) * g; i = int(round(t * SR)); a = max(0, -i); n = min(len(x) - a, LEN - i - a)
    if n > 0: bus[i + a:i + a + n] += x[a:a + n]
    if wrap and n > 0 and len(x) - a > n: r = x[a + n:][:LEN]; bus[:len(r)] += r                    # what rings past the end is heard at the start: the loop has no seam
def hall(d, lo, hi, seed): r = np.random.default_rng(seed); n = int(d * SR); x = lp(hp(r.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None], lo, 1), hi, 1); return x / np.sqrt((x ** 2).sum(0))
def wet(x, ir, g): return x + g * np.c_[fftconvolve(x[:, 0], ir[:, 0])[:len(x)], fftconvolve(x[:, 1], ir[:, 1])[:len(x)]]
# ---------------------------------------------------------------- players
TR = {}; PROG = dict(kalimba=108, marimba=12, brass=61, choir=52, strings=48, horns=60, pizz=45, bones=57, bell=14, pad=89, taiko=116)
def note(i, b, d, n, v): TR.setdefault(i, []).append((B(b), B(b + d), n, int(max(1, min(127, v)))))
def chord(i, b, d, ns, v): [note(i, b, d, n, v) for n in ns]
def play():
    out = {}
    def one(i, ev, prog, ch=0):
        m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); t.append(mido.Message('program_change', program=prog, channel=ch)); E = sorted([(a, 1, n, v) for a, z, n, v in ev] + [(z, 0, n, 0) for a, z, n, v in ev]); last = 0
        for s, on, n, v in E: k = int(round(s * 1920)); t.append(mido.Message('note_on' if on else 'note_off', note=n, velocity=v, time=k - last, channel=ch)); last = k
        p = f'{W}/m_{i}'; m.save(p + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.7', '-R', '0', '-C', '0', '-r', str(SR), '-F', p + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', p + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); _, x = wavfile.read(p + '.wav'); x = x.astype(float) / 32768; os.remove(p + '.wav'); os.remove(p + '.mid'); y = np.zeros((LEN, 2)); n = min(LEN, len(x)); y[:n] = x[:n]; r = x[LEN:2 * LEN]; y[:len(r)] += r; return y
    for i, ev in TR.items(): out[i] = one(i, ev, 0, 9) if i == 'perc' else one(i, ev, PROG[i])
    return out
kick_ = lambda g=1.: g * np.tanh(2.2 * np.sin(2 * pi * np.cumsum(47 + 150 * np.exp(-tt(.34) / .022)) / SR) * np.exp(-tt(.34) / .13)) * np.clip((.34 - tt(.34)) / .03, 0, 1) + g * .25 * hp(noise(.34), 3000) * env(.34, .0005, .004)
def clap2(g):
    n = int(.32 * SR); x = np.zeros(n)
    for o, ta in ((0, .008), (.011, .008), (.024, .085)): y = bp(noise(.32 - o), 1000, 5600) * env(.32 - o, .0005, ta); i = int(o * SR); x[i:i + len(y)] += y[:n - i]
    return g * x
def logdrum(n, d, slide=0., g=1.):                                                    # the round, bouncing bass of the dance floor
    t = tt(d); f = 440 * 2 ** ((n - 69 + slide * np.exp(-t / .05)) / 12); ph = 2 * pi * np.cumsum(f) / SR; m = np.exp(-t / .09); x = np.sin(ph + 2.6 * m * np.sin(ph * 2)) + .35 * np.sin(ph * 2) * m; return g * np.tanh(1.9 * x * np.exp(-t / (d * .55))) * np.minimum(1, t / .003) * np.clip((d - t) / .02, 0, 1)
hat = lambda o=False, g=1.: g * hp(noise(.22 if o else .05), 7800) * env(.22 if o else .05, .0005, .07 if o else .013)
def hey(g=1., n=57):                                                                  # a street full of people: many rough voices on one shout
    d = .42; t = tt(d); y = np.zeros((len(t), 2))
    for k in range(16): f = 440 * 2 ** ((n - 69 + rng.choice([0, 0, 12, 7]) + rng.normal(0, .35) - 2.5 * t / d) / 12); ph = np.cumsum(f) / SR + rng.random(); s = 2 * (ph % 1) - 1 + .25 * noise(d); v = bp(s, 480, 760) * 1. + .8 * bp(s, 1500, 2100) + .3 * bp(s, 2400, 3000); o = int(rng.uniform(0, .025) * SR); v = np.r_[np.zeros(o), v[:len(v) - o]]; y += st(v * np.minimum(1, t / .02) * np.exp(-t / .17), rng.uniform(-.9, .9))
    return g * y / 5
def boom(d=2.4, f0=110, f1=29, g=1.): t = tt(d); return g * np.tanh(1.8 * np.sin(2 * pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .055)) / SR) * np.exp(-t / (d * .3))) * np.clip((d - t) / .2, 0, 1)
def crack(g=1., d=1.4): x = hp(noise(d), 1800, 1) * env(d, .001, .22) + .7 * bp(noise(d), 150, 1200) * env(d, .001, .10); return g * np.tanh(1.5 * x)
def braam(d, n, g=1.): t = tt(d); f = 440 * 2 ** ((n - 69) / 12); x = sum(2 * ((f * m * (1 + e) * t + p) % 1) - 1 for m, e, p in ((1, 0, 0), (1, .005, .3), (1, -.006, .6), (2, .003, .2), (2, -.004, .7), (3, .002, .5), (.5, 0, .1))) / 6; m = np.exp(-t / (d * .2)); return g * np.tanh(3. * (lp(x, 200) + lp(x, 900) * (.3 + .7 * m) + lp(x, 3600) * m)) * np.minimum(1, t / .015) * np.exp(-t / (d * .5)) * np.clip((d - t) / .1, 0, 1)
def sweep(d, f0, f1, g=1., p=2.):
    x = noise(d); t = tt(d); n = 28; z = np.zeros(len(x)); c = np.linspace(0, d, n); [z.__iadd__(bp(x, f0 * (f1 / f0) ** (i / (n - 1)) * .72, f0 * (f1 / f0) ** (i / (n - 1)) * 1.4) * np.clip(1 - np.abs(t - c[i]) / (d / (n - 1)), 0, 1)) for i in range(n)]; return g * z * (t / d) ** p
whoosh = lambda d, g=1., lo=300, hi=4200: g * bp(noise(d), lo, hi) * np.sin(pi * (tt(d) / d) ** 1.5) ** 2
def ching(f=3300, d=.7, g=1.): t = tt(d); p = f * rng.uniform(.9, 1.12); return g * sum(a * np.exp(-t / ta) * np.sin(2 * pi * p * m * t + m) for m, a, ta in ((1, 1, .26), (1.483, .8, .2), (2.09, .6, .15), (2.71, .35, .1))) * np.minimum(1, t / .0006)
def horn(ns, d, g=1.): t = tt(d); x = sum(np.sign(np.sin(2 * pi * 440 * 2 ** ((n + dt - 69) / 12) * t)) * .5 + 2 * ((440 * 2 ** ((n - dt - 69) / 12) * t) % 1) - 1 for n in ns for dt in (.06,)); return g * bp(x, 420, 3600) * np.minimum(1, t / .008) * np.clip((d - t) / .02, 0, 1) / len(ns)
music, drum, bass, fx = (np.zeros((LEN, 2)) for _ in range(4)); KICKS = []
def K(b, g=1.): KICKS.append(B(b)); put(drum, B(b), kick_(g), .95)
# ---------------------------------------------------------------- one bar of the groove
RIFF = [(0, 74), (.5, 77), (.75, 74), (1.25, 72), (1.75, 74), (2.25, 69), (2.75, 72), (3.25, 74), (3.5, 77)]; RIFF2 = [(0, 81), (.5, 79), (.75, 77), (1.25, 79), (1.75, 77), (2.25, 74), (2.75, 72), (3.25, 69), (3.5, 72)]
def bar(b, root, lv, riff, major=False, n=4.):
    up = {77: 78, 72: 73} if major else {}
    for k in (0, 1, 2, 3): (K(b + k, 1. if k % 2 == 0 else .9) if k < n else None)
    for k in (1, 3): (put(drum, B(b + k), clap2(1.), .50) if k < n else None)
    for k in np.arange(0, n, .25): put(drum, B(b + k + (.02 if (k * 4) % 2 else 0)), hat(g=.9 if (k * 4) % 4 == 2 else .5), .17, .3 * (-1) ** int(k * 4)); note('perc', b + k, .1, 70 if (k * 4) % 2 else 69, 60 + 34 * ((k * 4) % 4 == 2))
    for k in (.5, 1.5, 2.5, 3.5): (put(drum, B(b + k), hat(True), .16, -.2) if k < n else None)
    for k, h, v in ((.75, 64, 90), (1.25, 63, 100), (1.5, 62, 84), (2.75, 64, 92), (3.25, 63, 104), (3.5, 63, 90), (3.75, 62, 84)): (note('perc', b + k, .2, h, v) if k < n else None)
    for k, d, s, nn in ((0, .7, 7, 0), (.75, .45, 0, 0), (1.5, .45, 5, 12), (2.25, .5, 0, 0), (2.75, .45, -5, 7), (3.5, .45, 12, 0)): (put(bass, B(b + k), logdrum(root + nn, B(d), s), .62) if k < n else None)
    for k, m in riff:
        if k < n: m = up.get(m, m); note('kalimba', b + k, .5, m, 112); note('marimba', b + k, .4, m - 12, 96); (note('bell', b + k, .4, m + 12, 40) if lv > 1 else None)
    if lv:
        c = [root + 24 + x for x in ((0, 4, 7) if major else (0, 3, 7))]
        for k, d in ((0, .4), (.75, .3), (1.5, .4), (2.25, .3), (3., .6)): (chord('brass', b + k, d, [x + 12 for x in c], 96 + 8 * lv), chord('bones', b + k, d, c, 92)) if k < n else None
        chord('strings', b, n, [x + 24 for x in c], 62 + 10 * lv)
    if lv > 1: chord('choir', b, n, [root + 24 + x for x in ((0, 7, 12, 16) if major else (0, 7, 12, 15))], 104)
D, Bb, G_, A = 26, 34 - 12, 31, 33
# 1  payday: full speed from the first frame
bar(0, 38 - 12, 1, RIFF); bar(4, 34 - 12, 1, RIFF2); bar(8, 31, 2, RIFF); bar(12, 33, 2, RIFF2, n=2)
[put(drum, B(k), hey(1., 57), .60) for k in (0, 3, 3.5, 7, 7.5, 11, 11.5)]; put(fx, 0, boom(1.6), .8, wrap=True); put(fx, 0, crack(), .30)
[put(drum, B(14 + .0), x, .5) for x in (clap2(1),)]; put(fx, B(14), whoosh(1.0, 1., 200, 2600), .35); chord('choir', 14, 1.8, (50, 57, 62, 65, 69), 84); note('kalimba', 14, 1, 81, 90); note('kalimba', 14.5, 1, 86, 90)     # in the air: the beat drops away
put(fx, B(16) - .8, sweep(.8, 300, 7000), .5)
# 2  the bills
for f, n, g in ((160, 26, 1.), (180, 24, .9), (190, 25, .9), (200, 22, 1.)): put(fx, F(f), braam(1.1 if f != 200 else 2.4, n + 12), .62 * g); put(fx, F(f), boom(1.3 if f < 200 else 2.4), .95 * g); put(fx, F(f), crack(), .36)
for k in np.arange(16, 20, .25): put(drum, B(k), hat(g=1.), .20, .4 * (-1) ** int(k * 4)); note('taiko', k, .2, 45 if (k * 4) % 2 else 38, 118 if (k * 4) % 4 == 0 else 84)
for k in (16, 17, 18, 19): K(k)
for k in (17, 19): put(drum, B(k), clap2(1.), .55)
chord('trem' if False else 'strings', 16, 4, (62, 63, 68), 92)
t = tt(F(40)); fall = np.exp(-t * 1.25); ph = 2 * pi * np.cumsum(310 * fall + 34) / SR; y = np.tanh(2 * (np.sin(ph) + .5 * np.sin(1.5 * ph) + .4 * np.sin(2.01 * ph))) * np.clip((F(40) - t) / .12, 0, 1) * np.minimum(1, t / .05) * (.7 + .3 * np.sin(2 * pi * np.cumsum(9 * np.exp(-t * .9) + 1.5) / SR)); put(fx, F(200), y, .20); q = .20; b_ = 20.                 # everything slows as it drains away
while b_ < 23.6: put(drum, B(b_), kick_(1.) if int(round(q * 100)) % 2 == 0 else clap2(.9), .55 * (1 - (b_ - 20) / 5)); b_ += q; q *= 1.17
# 3  nothing left
crick = lambda: np.concatenate([np.sin(2 * pi * 4300 * tt(.022)) * np.hanning(int(.022 * SR)) for _ in range(3) for __ in (0,)] ) ; air = lp(noise(F(82)), 500, 1); air *= np.clip(tt(F(82)) / .3, 0, 1) * np.clip((F(82) - tt(F(82))) / .4, 0, 1); put(fx, F(240), air, .020)
for k in range(6): put(fx, F(246 + k * 11.5), crick(), .035, .6)
thud = lambda g=1.: g * (np.r_[boom(.5, 120, 50)] * .8 + np.r_[bp(noise(.5), 200, 1400) * env(.5, .001, .05)] * .5); put(fx, F(249), thud(), .85, .1); put(fx, F(256.6), thud(.5), .6, .1)
sq = lambda f, d: np.sin(2 * pi * np.cumsum(f * (1 + .12 * np.sin(2 * pi * 5 * tt(d)))) / SR) * np.sin(pi * tt(d) / d) ** 2; put(fx, F(251.5), sq(1500, .22), .035, .2); put(fx, F(258.5), sq(1320, .26), .028, .2); [put(fx, F(249) + .02 * k ** 1.3, ching(2500 + 300 * k, .3), .05, .3) for k in range(5)]
a = F(243); per = .30; k = 0                                                           # the last coin rolls, wobbles, and rings itself flat
while a < F(289): g = .05 + .10 * min(1, k / 12); put(fx, a, ching(3000, .5, 1.), g * (1. if a < F(284) else .8), -.4 + .4 * min(1, k / 20)); per = .30 if a < F(264) else per * .90; per = max(.028, per); a += per; k += 1
for b, n in ((25.5, 74), (26.25, 72), (27, 69)): note('kalimba', b, 2, n, 58)                              # the hook again, alone and slow
# the buzz of a phone
bz = lambda: np.tanh(2 * np.sin(2 * pi * 158 * tt(.17))) * np.minimum(1, tt(.17) / .01) * np.clip((.17 - tt(.17)) / .02, 0, 1) + .25 * bp(noise(.17), 800, 2500); [put(fx, F(f), bz(), .22) for f in (294, 299.5)]; put(fx, F(320) - 1.0, sweep(1.0, 200, 8000, 1., 2.4), .55); [put(fx, F(320) - .9 + k * .075, ching(2400 * 2 ** (k / 12), .4), .05 + .008 * k, .5 * (-1) ** k) for k in range(12)]
# 4  Kibeti: the hit, the burst, the frozen moment
put(fx, F(320), boom(3., 130, 27), 1.1); put(fx, F(320), crack(1., 2.), .42); put(fx, F(320), braam(2.2, 38), .42); chord('choir', 32, 3.6, (50, 57, 62, 66, 69), 118); chord('brass', 32, 1.8, (62, 66, 69, 74), 112); chord('horns', 32, 2, (50, 57, 62), 112); K(32)
put(fx, F(340) - .35, sweep(.35, 300, 5000), .4); put(fx, F(340), boom(2., 140, 30), .9); put(fx, F(340), crack(1., 1.6), .34); chord('brass', 34, 1.2, (64, 69, 73, 76), 112); K(34)
[put(fx, F(341) + (k / 150) ** 1.6 * 2.6, ching(rng.uniform(2300, 5200), .5), .055 * (1 - k / 190), rng.uniform(-.9, .9)) for k in range(150)]                           # coins flung up, then thinning as time slows
t = tt(1.3); put(fx, F(358), np.sin(2 * pi * np.cumsum(620 * np.exp(-t * 2.6) + 40) / SR) * np.exp(-t * 1.8), .22)
chord('pad', 36, 8, (50, 57, 62, 66), 92); chord('strings', 38, 6, (62, 69, 74, 78), 50); chord('choir', 40, 4, (57, 62, 66, 69), 72)
for b, n in ((36.5, 86), (37.25, 90), (38, 81), (38.75, 85), (39.5, 86), (40.25, 93), (41, 90), (41.5, 86), (42, 88), (42.5, 90), (43, 93), (43.5, 98)): note('kalimba', b, 2, n - 12, 86); note('bell', b, 2, n, 44)
for b in (37, 38, 39, 40, 41, 42): put(fx, B(b), boom(.6, 70, 40), .42 if b % 1 == 0 else .3)
[put(fx, F(364 + k * 6.3), ching(rng.uniform(3500, 6000), .9), .035, rng.uniform(-.9, .9)) for k in range(12)]; put(fx, F(440) - 1.6, sweep(1.6, 200, 9000, 1., 2.6), .55)
for k in range(16): put(drum, B(42 + k * .125), clap2(1.), .08 + .025 * k)
# 5  the plan: everything back, brighter
M1 = [(0, 74), (.5, 78), (.75, 81), (1.25, 78), (1.75, 74), (2.25, 76), (2.75, 78), (3.25, 81), (3.5, 86)]; M2 = [(0, 83), (.5, 81), (.75, 78), (1.25, 81), (1.75, 78), (2.25, 76), (2.75, 74), (3.25, 76), (3.5, 78)]
for b, r, m, mj in ((44, 26, M1, True), (48, 31, M2, True), (52, 23, M1, False), (56, 33, M2, True), (60, 26, M1, True)): bar(b, r, 2, m, mj)
[put(drum, B(k), hey(1., 57), .60) for k in (44, 47, 47.5, 48, 51, 51.5, 52, 55, 55.5, 56, 59, 59.5, 60, 63, 63.5)]
for f in (440, 460, 480, 500, 540, 570): put(fx, F(f), boom(1.4), .6); put(fx, F(f), crack(), .22)
for f0, n in ((440, 17), (460, 17), (480, 17), (500, 34)):                              # coins locking into place, higher and higher
    for k in range(n * 2): put(fx, F(f0 + 1 + k * .5), ching(1900 * 2 ** (k / n * 1.1), .22), .075, .6 * (-1) ** k)
for f in (450, 470, 490, 508): put(fx, F(f), np.tanh(3 * logdrum(50, .5, 12)), .30); put(fx, F(f), clap2(1.), .5); put(fx, F(f), ching(2100, 1.4), .22)
put(fx, F(600) - .5, sweep(.5, 300, 9000), .4); put(fx, F(600), boom(2.6, 130, 27), 1.); put(fx, F(600), crack(1., 2.2), .34); chord('horns', 60, 4, (62, 66, 69, 74), 118)
# 6  the dive back in: pickup to the first beat
bar(64, 34 - 12, 1, RIFF2, n=2); put(fx, F(640), whoosh(.9, 1., 250, 5000), .6); put(fx, F(660), boom(1.2), .6); put(fx, F(660), crack(), .26); [put(drum, B(66 + k * .25), clap2(1.), .20 + .05 * k) for k in range(8)]; [K(66 + k * .5, .8) for k in range(4)]; put(fx, F(680) - .83, sweep(.83, 250, 9000, 1., 2.), .5)
# ---------------------------------------------------------------- the city and the wave
def rush(a, b, g):                                                                     # a mountain of coins on the move: roar, hiss and thousands of small bells
    d = F(b - a); t = tt(d); e = np.clip(t / .05, 0, 1) * np.clip((d - t) / .06, 0, 1); x = np.stack([lp(noise(d), 260) * 1.6 + .5 * bp(noise(d), 900, 2600) + .55 * hp(noise(d), 5200, 1) for _ in range(2)], 1) * e[:, None] * (1 + .25 * np.sin(2 * pi * 1.7 * t))[:, None]; put(fx, F(a), x, .085 * g); [put(fx, F(a) + rng.uniform(0, d), ching(rng.uniform(2200, 6500), .35), .030 * g * rng.uniform(.4, 1.4), rng.uniform(-1, 1)) for _ in range(int(d * 46))]
for a, b, g in ((0, 40, 1.), (40, 60, 1.1), (60, 80, .9), (80, 120, 1.), (120, 140, 1.4), (140, 160, .45), (160, 200, 1.1), (200, 236, 1.), (640, 660, .6), (660, 680, 1.)): rush(a, b, g)
def eng(d, f0, f1): t = tt(d); f = np.linspace(f0, f1, len(t)) * (1 + .02 * np.sin(2 * pi * 7 * t)); p = np.cumsum(f) / SR; return lp(np.tanh(2.5 * ((2 * (p % 1) - 1) + .6 * (2 * ((p * 1.5) % 1) - 1))), 900) * np.sin(pi * np.clip(t / d, 0, 1)) ** .6
for a, d, x, y in ((40, 20, 70, 105), (60, 20, 90, 130), (140, 20, 120, 210), (570, 30, 80, 130)): put(fx, F(a), eng(F(d), x, y), .10)
for f, seq in ((44, ((0, (74, 78), .10), (.13, (74, 78), .10), (.26, (81, 85), .30))), (62, ((0, (74, 78), .24),)), (142, ((0, (74, 78), .09), (.12, (78, 81), .09), (.24, (81, 85), .09), (.36, (86, 90), .42))), (574, ((0, (74, 78), .10), (.13, (74, 78), .10), (.26, (81, 85), .34)))): [put(fx, F(f) + o, horn(n, d), .17, .25) for o, n, d in seq]   # the matatu says hello
for f in (40, 60, 80, 120, 140, 160, 180, 190, 200, 460, 480, 500, 540, 570): put(fx, F(f) - .16, whoosh(.32), .34)
# ---------------------------------------------------------------- mix
P = play(); GN = dict(kalimba=2, marimba=0, brass=-8, bones=-7, choir=-6, strings=-9, horns=-5, bell=-10, pad=-4, perc=-5, taiko=0)
for k, x in P.items(): music += (hp(x, 120) if k not in ('taiko',) else x) * db(GN.get(k, -4))
music = wet(music, hall(1.5, 300, 7000, 1), .22); fx = wet(fx, hall(2.4, 250, 6000, 2), .20); drum = wet(drum, hall(.6, 400, 8000, 4), .12); t = np.arange(LEN) / SR; duck = np.ones(LEN)
for k in KICKS: i = int(k * SR); n = min(int(.24 * SR), LEN - i); duck[i:i + n] = np.minimum(duck[i:i + n], .35 + .65 * (np.arange(n) / n) ** 1.2)
x = music * (duck ** .8)[:, None] * 1.0 + bass * duck[:, None] * .95 + drum * .92 + fx * (.45 + .55 * duck)[:, None]; dead = np.ones(LEN); a, b = int(F(237.5) * SR), int(F(240) * SR); dead[a:b] = np.linspace(1, 0, b - a) ** 2; x *= dead[:, None]; x = hp(x, 26); x = np.tanh(x * 1.25) / 1.1
wavfile.write(W + '/raw.wav', SR, (x / np.abs(x).max() * .97).astype(np.float32)); q = subprocess.run(['ffmpeg', '-hide_banner', '-i', W + '/raw.wav', '-af', 'loudnorm=I=-13.5:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; import json; j = json.loads(q[q.rindex('{'):q.rindex('}') + 1]); gain = -13.5 - float(j['input_i'])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', W + '/raw.wav', '-af', f'volume={gain}dB,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=0,aresample=48000', '-c:a', 'pcm_s24le', W + '/mix.wav'], check=True); print(j['input_i'], gain)
