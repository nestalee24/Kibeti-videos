"""31 Days: the whole soundtrack. An orchestra (FluidR3 samples) playing a score written for this cut, plus every hit, clack and coin placed from the same
physics that moves the picture. usage: python3 score.py <workdir>   -> music.wav sfx.wav vo.wav, mix.wav, mix_novoice.wav   (90 beats a minute: one beat = 16 frames)"""
import sys, os, json, subprocess, numpy as np, mido
from scipy.signal import butter, sosfilt, fftconvolve; from scipy.io import wavfile
import geo
W = sys.argv[1]; SR = 48000; FPS = 24; T = json.load(open(W + '/time.json')); END = T['shots'][-1][1] / FPS + .0; LEN = int((END + .0) * SR); rng = np.random.default_rng(31); pi = np.pi; F = lambda f: f / FPS; B = lambda b: b * 16 / FPS
db = lambda d: 10 ** (d / 20); tt = lambda d: np.arange(int(d * SR)) / SR; noise = lambda d: rng.standard_normal(int(d * SR))
def flt(x, f, kind, o=2): return sosfilt(butter(o, np.minimum(f, SR * .49), kind, fs=SR, output='sos'), x, axis=0)
bp = lambda x, a, b, o=2: flt(x, [a, b], 'band', o); lp = lambda x, f, o=2: flt(x, f, 'low', o); hp = lambda x, f, o=2: flt(x, f, 'high', o)
env = lambda d, a=.003, tau=.1, r=.02: np.minimum(1, tt(d) / a) * np.exp(-tt(d) / tau) * np.clip((d - tt(d)) / r, 0, 1)
def modes(d, fs, taus, amps): t = tt(d); return sum(A * np.exp(-t / Ta) * np.sin(2 * pi * f * t + i * 1.3) for i, (f, Ta, A) in enumerate(zip(fs, taus, amps))) * np.minimum(1, t / .0008) * np.clip((d - t) / .02, 0, 1)
def st(x, p=0.): return np.c_[x * np.cos((p + 1) * pi / 4), x * np.sin((p + 1) * pi / 4)] * 1.0 if x.ndim == 1 else x
def put(bus, t, x, g=1., p=0.):
    x = st(x, p) * g; i = int(round(t * SR)); a = max(0, -i); n = min(len(x) - a, LEN - i - a)
    if n > 0: bus[i + a:i + a + n] += x[a:a + n]
def hall(d=3.2, lo=250, hi=5200, pre=.028, seed=1):
    r = np.random.default_rng(seed); n = int(d * SR); x = r.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]; x = lp(hp(x, lo, 1), hi, 1); x = np.r_[np.zeros((int(pre * SR), 2)), x]; return x / np.sqrt((x ** 2).sum(0))
def wet(x, ir, g): return x + g * np.c_[fftconvolve(x[:, 0], ir[:, 0])[:len(x)], fftconvolve(x[:, 1], ir[:, 1])[:len(x)]]
# ------------------------------------------------ the score
TR = {}; PROG = dict(strings=48, trem=44, cello=42, bass=43, horns=60, bones=57, tuba=58, brass=61, choir=52, timp=47, taiko=116, harp=46, piano=0, glock=9, bells=14, violin=40, pizz=45, viola=41)
def note(ins, b, d, n, v): TR.setdefault(ins, []).append((B(b), B(b + d), n, int(v)))
def chord(ins, b, d, ns, v): [note(ins, b, d, n, v) for n in ns]
def render():
    out = {}
    for ins, ev in TR.items():
        m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000)); tr.append(mido.Message('program_change', program=PROG[ins])); E = []
        for a, z, n, v in ev: E += [(a, 1, n, v), (z, 0, n, 0)]
        E.sort(); last = 0
        for t, on, n, v in E: k = int(round(t * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', note=n, velocity=v, time=k - last)); last = k
        m.save(f'{W}/m_{ins}.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.7', '-R', '0', '-C', '0', '-r', str(SR), '-F', f'{W}/m_{ins}.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f'{W}/m_{ins}.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        _, x = wavfile.read(f'{W}/m_{ins}.wav'); x = x.astype(float) / 32768; y = np.zeros((LEN, 2)); n = min(LEN, len(x)); y[:n] = x[:n]; out[ins] = y; os.remove(f'{W}/m_{ins}.wav'); os.remove(f'{W}/m_{ins}.mid')
    return out
Dm, Bb, Gm, Am, CC = (38, 50, 57, 62, 65), (34, 46, 53, 58, 62), (31, 43, 55, 58, 62), (33, 45, 52, 57, 61), (36, 48, 55, 60, 64)
# intro: harp drops over a low D, then violas and cellos open up
for b, n in ((0, 62), (1.5, 69), (3, 65), (4.5, 64), (6, 62), (7.5, 69), (9, 74), (10.5, 72)): note('piano', b, 2.5, n, 50); note('harp', b, 2.5, n + 12, 38)
note('bass', 0, 13, 26, 62); note('cello', 3, 5, 38, 48); chord('strings', 6, 3.6, (50, 57, 62), 46); chord('strings', 9.5, 3.4, (46, 53, 58, 65), 58); chord('choir', 9.5, 3.3, (58, 62), 40)
for b in (13,): chord('bones', b, 1.9, (26, 38, 45), 118); chord('tuba', b, 1.9, (26,), 120); chord('horns', b, 1.9, (50, 57), 105); note('timp', b, 1, 38, 120)
# one salary: plucked pulse and a held breath
for k in range(20): note('pizz', 15 + k * .25, .22, (50, 57, 62, 57)[k % 4], 48 + k)
chord('strings', 15, 5, (38, 50), 46); chord('trem', 17.5, 5.4, (62, 65), 44); chord('trem', 20, 3, (69, 74), 52)
# the fall: a driving figure, louder with every cut
SEC = [(23, 4, Dm, 0), (27, 3, Bb, 0), (30, 3, Gm, 1), (33, 3, Am, 1), (36, 4, Dm, 2), (40, 1, Bb, 2), (41, 1, CC, 2), (42, 1, Am, 2), (43, 2, Am, 3)]
for b, d, c, lv in SEC:
    r = c[1]; pat = (0, 12, 7, 12, 3 if c in (Dm, Gm) else 4, 12, 7, 12)
    for k in range(int(d * 4)): v = 76 + 9 * lv + (18 if k % 4 == 0 else 0) + (6 if k % 2 == 0 else 0); note('cello', b + k * .25, .2, r + pat[k % 8], min(127, v)); note('viola', b + k * .25, .2, r + 12 + pat[(k + 2) % 8], min(127, v - 14)); (note('violin', b + k * .25, .2, r + 24 + pat[(k + 4) % 8], min(127, v - 18)) if lv >= 1 else None)
    chord('bones', b, d * .92, c[:2], 92 + 9 * lv); chord('tuba', b, d * .9, c[:1], 104); chord('horns', b, d * .95, c[2:4], 78 + 13 * lv); chord('strings', b, d, [n + 12 for n in c[2:]], 62 + 13 * lv)
    if lv >= 2: chord('brass', b, d * .8, [n + 12 for n in c[2:]], 92); chord('choir', b, d, [n + 12 for n in c[1:4]], 88)
    note('timp', b, .5, 38 if c[0] in (38, 26) else c[0] + 12, 124)
    for k in range(int(d * 2)): note('taiko', b + k * .5, .4, 45 if k % 2 else 38, (118 if k % 2 == 0 else 84) + 0); (note('taiko', b + k * .5 + .25, .2, 50, 66 + 12 * lv) if lv else None)
for b, n, d in ((23, 62, 3), (26, 64, 1), (27, 65, 2), (29, 62, 1), (30, 67, 2), (32, 65, 1), (33, 64, 2.8), (36, 74, 2), (38, 72, 1), (39, 70, 1), (40, 70, 1), (41, 72, 1), (42, 73, 1)): note('horns', b, d * .97, n, 104)
# the hush: one cello note and a glassy high string, then nothing at all before the blow
note('cello', 45.3, 6.2, 38, 40); chord('trem', 46, 5.6, (81, 86), 26)
# the light: choir and violins in D major
chord('choir', 56.6, 5.4, (50, 57, 62), 50); chord('strings', 57, 5, (38, 50, 57, 62, 66), 48); chord('strings', 59.5, 2.5, (69, 74), 54)
for b, n in ((57, 74), (58, 78), (59, 81), (60, 86)): note('harp', b, 2, n, 60); note('glock', b, 2, n + 12, 34)
# time turns: the same figure, now major
D_, A_, Bm, G_, = (38, 50, 57, 62, 66), (37, 49, 57, 61, 64), (35, 47, 54, 59, 62), (31, 43, 55, 59, 62)
for b, d, c, lv in [(62, 1.5, D_, 0), (63.5, 1.5, A_, 0), (65, 2, Bm, 1), (67, 2, G_, 2), (69, 2, (33, 45, 57, 61, 64), 3), (71, 2, D_, 3), (73, 1.5, Bm, 3), (74.5, 1.5, G_, 3), (76, 1, (33, 45, 57, 61, 64), 3)]:
    r = c[1]; pat = (0, 7, 12, 16 if c is not Bm else 15, 19, 16 if c is not Bm else 15, 12, 7)
    for k in range(int(d * 4)): v = 70 + 9 * lv + (14 if k % 4 == 0 else 0); note('cello', b + k * .25, .22, r + pat[k % 8], min(127, v)); note('violin', b + k * .25, .22, r + 24 + pat[(k + 3) % 8], min(127, v - 12)); note('viola', b + k * .25, .22, r + 12 + pat[(k + 5) % 8], min(127, v - 14))
    chord('strings', b, d, [n + 12 for n in c[1:]], 66 + 11 * lv); chord('horns', b, d * .97, c[2:], 66 + 13 * lv); chord('choir', b, d, [n + 12 for n in c[1:4]], 66 + 12 * lv); note('bass', b, d, c[0], 100); chord('bones', b, d * .95, c[:2], 62 + 15 * lv)
    if lv >= 2: chord('brass', b, d * .95, [n + 12 for n in c[2:]], 70 + 10 * lv); note('timp', b, .5, 38 if c is D_ else 45 if c[0] == 33 else c[0] + 12, 118)
    if lv >= 1: [note('taiko', b + k * .5, .4, 45 if k % 2 else 38, 112 if k % 2 == 0 else 80) for k in range(int(d * 2))]
for b, n, d in ((65, 66, 1), (66, 69, 1), (67, 71, 1.5), (68.5, 69, .5), (69, 73, 1), (70, 76, 1), (71, 78, 1.5), (72.5, 76, .5), (73, 74, 1.5), (74.5, 71, 1), (75.5, 74, .5), (76, 73, 1)): note('horns', b, d * .97, n, 108 if b < 71 else 78); note('strings', b, d * .97, n + 12, 96 if b < 71 else 74); note('glock', b, d, n + 24, 50)
b = 77; chord('strings', b, 6.2, (38, 50, 57, 62, 66, 74, 81), 104); chord('horns', b, 5, (57, 62, 66), 108); chord('bones', b, 4.4, (26, 38, 45), 112); note('tuba', b, 4, 26, 112); chord('brass', b, 3.6, (62, 66, 69, 74), 104); chord('choir', b, 6.2, (50, 62, 66, 69, 74), 104); note('timp', b, 1, 38, 127); note('bells', b, 5, 62, 104); note('bells', b, 5, 74, 80); note('bass', b, 6, 26, 108)
for k, n in enumerate((74, 78, 81, 86, 90, 93)): note('harp', b + .5 + k * .25, 3, n, 70); note('glock', b + .5 + k * .25, 3, n + 12, 44)
for b, n in ((80, 74), (80.5, 78), (81, 81), (82, 86)): note('piano', b, 3, n, 52); note('glock', b, 3, n + 12, 30)
GAIN = dict(strings=-3, trem=-3, cello=1, bass=0, horns=-1, bones=-1, tuba=-1, brass=-5, choir=-2, timp=0, taiko=1, harp=-1, piano=-1, glock=-7, bells=-3, violin=-5, pizz=0, viola=-3); PAN = dict(violin=-.45, strings=0, viola=.15, cello=.35, bass=.4, horns=-.3, bones=.35, tuba=.2, harp=-.5, glock=.4, piano=-.1, bells=.3, brass=.1)
st_ = render(); music = np.zeros((LEN, 2))
for k, x in st_.items(): p = PAN.get(k, 0); music += x * db(GAIN[k]) * np.array([1 - max(0, p) * .6, 1 + min(0, p) * .6])
music = wet(music, hall(3.4), .55)
# synthetic weight under the orchestra
def braam(d, f=36.7, g=1.):
    t = tt(d); x = sum(2 * ((f * m * (1 + dt) * t + ph) % 1) - 1 for m, dt, ph in ((1, 0, 0), (1, .004, .3), (1, -.005, .6), (2, .003, .2), (2, -.004, .7), (3, .002, .5))) / 6; e = np.minimum(1, t / .05) * np.exp(-t / (d * .42)) * np.clip((d - t) / .3, 0, 1)
    lo, md, hi_ = lp(x, 180, 2), lp(x, 750, 2), lp(x, 2600, 2); m = np.exp(-t / (d * .16)); y = np.tanh(2.6 * (lo + md * (.35 + .65 * m) + hi_ * m * .9)); return np.c_[y, np.roll(y, 310)] * e[:, None] * g
def boom(d=2.6, f0=95, f1=27, g=1.): t = tt(d); f = f1 + (f0 - f1) * np.exp(-t / .06); return g * np.tanh(1.6 * np.sin(2 * pi * np.cumsum(f) / SR) * np.exp(-t / (d * .3))) * np.clip((d - t) / .2, 0, 1)
def riser(d, g=1., f0=200, f1=5000): t = tt(d); k = t / d; x = noise(d); n = 24; y = np.zeros_like(x); seg = np.array_split(np.arange(len(x)), n); z = [bp(x, f0 * (f1 / f0) ** (i / (n - 1)) * .7, f0 * (f1 / f0) ** (i / (n - 1)) * 1.4) for i in range(n)]; y = sum(zz * np.clip(1 - np.abs(k * (n - 1) - i), 0, 1) for i, zz in enumerate(z)); s = np.sin(2 * pi * np.cumsum(110 * 2 ** (2.4 * k)) / SR) * .12; return g * (y * 1.3 + s) * k ** 2.2
def whoosh(d=.5, g=1., lo=250, hi=3500): t = tt(d) / d; return g * bp(noise(d), lo, hi) * np.sin(pi * t ** 1.6) ** 2
def drone(d, f=36.7, g=1.): t = tt(d); x = sum(np.sin(2 * pi * f * m * t + 2 * np.sin(2 * pi * r * t)) * a for m, r, a in ((1, .07, 1), (2, .11, .4), (3, .05, .16), (4.02, .13, .07))); return g * x * np.minimum(1, t / 1.5) * np.clip((d - t) / 1., 0, 1)
fx = np.zeros((LEN, 2)); dry = np.zeros((LEN, 2))
put(fx, 0, drone(F(208)), .13); put(fx, F(720), drone(F(118), 32.7), .10)
for f, g in ((208, .62), (368, .42), (480, .30), (576, .42), (640, .34), (656, .34), (672, .38)): put(fx, F(f), braam(2.6 if f == 208 else 1.7), g)
for f, g in ((208, .8), (368, .7), (432, .4), (480, .5), (528, .4), (576, .7), (640, .5), (656, .5), (672, .55), (1072, .5), (1136, .7), (1232, .95)): put(fx, F(f), boom(), g * .7)
for f, d, g in ((208, 2.6, .22), (368, 1.4, .30), (576, 1.0, .16), (720, 1.9, .34), (1072, 1.3, .18), (1136, 1.3, .20), (1232, 1.0, .2)): put(fx, F(f) - d, riser(d), g)
rev = lambda d, g: g * hp(noise(d), 2500) * (tt(d) / d) ** 3.5
for f, d, g in ((896, .5, .05), (992, 1.2, .10), (1040, .6, .08), (1072, .8, .10), (1136, .9, .10), (1232, 1.4, .14)): put(fx, F(f) - d, rev(d, 1), g)
crash = lambda d=3.: hp(noise(d), 3000, 1) * env(d, .002, .8) + .4 * modes(d, [3170, 4410, 5230, 6890], [.9, .7, .6, .4], [.2, .2, .15, .1])
for f, g in ((368, .10), (576, .10), (1136, .10), (1232, .13)): put(fx, F(f), crash(), g, .2)
# ------------------------------------------------ things you can see
click = lambda f, d=.03, g=1.: g * bp(noise(d), f * .6, f * 1.6) * env(d, .0003, .005, .005)
def clack(g=1., s=0.): p = 2 ** ((s + rng.uniform(-1.2, 1.2)) / 12); d = .22; x = modes(d, [610 * p, 1480 * p, 2630 * p, 4120 * p], [.035, .022, .014, .008], [1, .75, .5, .3]); y = click(3800 * p, .02, .9); x[:len(y)] += y; z = modes(d, [165 * p], [.05], [.9]); return g * (x + z)
def ching(g=1., f=3300, d=1.1): p = f * rng.uniform(.93, 1.08); return g * modes(d, [p, p * 1.483, p * 2.09, p * 2.71, p * 3.4], [.42, .33, .24, .15, .1], [1, .8, .6, .35, .25])
tau = {int(k): v for k, v in T['tau'].items()}; shot = {n: (a, b) for a, b, n in T['shots']}; hz = 240; P = np.load(W + '/coins.npz')['p']; y = P[:, :, 1]; vy = np.diff(y, axis=0) * hz; HIT = [(i, k / hz, -vy[k - 1, i]) for i in range(30) for k in range(3, len(vy)) if vy[k - 1, i] < -.9 and vy[k, i] > -.25 * abs(vy[k - 1, i])]
def events(name, gd=1., gc=1., back=False, every=1):
    a, b = shot[name]
    for f in range(a, b - 1):
        if f not in tau or f + 1 not in tau: continue
        u, v = tau[f], tau[f + 1]; lo, hi_ = min(u, v), max(u, v)
        for k in range(1, 31):
            if lo <= geo.T0[k] < hi_ and k % every == 0: x = clack(gd * rng.uniform(.8, 1.1), k * .10); x = x[::-1] if back else x; put(dry, F(f + (geo.T0[k] - u) / (v - u)) - (len(x) / SR if back else 0), x, .42, np.clip(geo.POS[k][0] / 3, -.7, .7))
        for i, tk, sp in HIT:
            if lo <= tk < hi_: x = ching(gc * min(1, sp / 5) * rng.uniform(.6, 1), 2900 if i % 3 else 3900, .9); x = x[::-1] if back else x; put(dry, F(f + (tk - u) / (v - u)) - (len(x) / SR if back else 0), x, .085, rng.uniform(-.6, .6))
for n, g, c in (('tip', 1.5, 1.), ('track', 1.1, 1.), ('headon', 1.1, 1.), ('coinair', .7, .6), ('chase', 1.1, 1.), ('above', .75, .8), ('rent', 1.3, .5), ('fees', 1.3, .5), ('loan', 1.3, .5), ('tremble', .9, .8)): events(n, g, c)
for n in ('saved', 'back', 'rise'): events(n, .55, .7, True)
for k in range(26):                                                    # the clock: tick, tock, once a beat, then only in the hush
    f = k * 8; g = .16 if k * 8 < 208 else 0
    if g: put(dry, F(f), modes(.09, [2100 if k % 2 else 1650, 4300], [.012, .008], [1, .5]) + 0, g * (1 if k % 2 == 0 else .7), -.3)
for f in range(724, 838, 24): put(dry, F(f), modes(.12, [1500, 3900], [.014, .008], [1, .4]), .10, -.3)
def heart(g=1.):
    x = np.zeros(int(.5 * SR)); a = modes(.22, [52, 78], [.07, .05], [1, .4]); b = modes(.2, [46, 70], [.06, .04], [.7, .3]); x[:len(a)] += a; i = int(.24 * SR); x[i:i + len(b)] += b; return g * x
for f in (726, 758, 790, 816): put(fx, F(f), heart(), .85)
put(dry, F(30), whoosh(2.2, 1, 900, 6000), .018); put(dry, F(100), whoosh(1.6, 1, 200, 1800), .06)
a = 240; t = tt(F(70)); sp = (1 - t / t[-1]) ** .25; roll = (bp(noise(F(70)), 180, 700) * 1.2 + .5 * bp(noise(F(70)), 2200, 5200) * (.6 + .4 * np.sin(2 * pi * np.cumsum(9 * sp) / SR)))[:len(sp)] * sp * np.minimum(1, t / .8) + .05 * np.sin(2 * pi * 3300 * t) * sp * np.minimum(1, t); put(dry, F(a), roll, .10, .3); put(dry, F(310), ching(1, 2700, 2.2), .30, .1); put(dry, F(310), clack(1.6, -5), .5); put(fx, F(310), modes(3, [1318, 1976, 2637], [1.3, 1., .7], [.5, .35, .2]), .10)
for i in range(20): f = 690 + i * 1.5; put(dry, F(f), ching(.4 + i * .03, 4200, .12), .06, .1)                       # the last shilling shivering
cr = tt(F(100)); x = (np.diff(np.floor(np.cumsum(14 + 30 * (cr / cr[-1]) ** 2) / SR), prepend=0) > 0).astype(float); put(dry, F(728), 9 * (bp(x, 420, 900, 1) + .6 * bp(x, 1500, 2600, 1)) * np.sin(pi * np.clip(cr / cr[-1], 0, 1)) ** .6, .05, -.1)
# the blow
s = F(840); put(dry, F(832) - .05, whoosh(.42, 1, 150, 2400), .5); put(fx, s, boom(4.2, 150, 24), 1.25); put(dry, s, np.tanh(3 * lp(noise(.5), 900) * env(.5, .001, .07)), .75); put(dry, s, modes(1.6, [118, 263, 477, 902, 1710], [.5, .28, .18, .1, .06], [1, .7, .5, .35, .2]), .55); put(dry, s, click(5200, .05, 1.), .45); put(fx, s, braam(4.4, 27.5), .75); put(dry, F(847), clack(2.2, -4), .6); put(dry, F(851), clack(.8, -3), .35)
for k, dt in enumerate((.12, .27, .38, .46, .52)): put(dry, s + dt, ching(.8 - .12 * k, 2600, .7), .12, .2)
# the light
hum = tt(F(96)); put(fx, F(910), (np.sin(2 * pi * 73.4 * hum) + .5 * np.sin(2 * pi * 146.8 * hum + np.sin(2 * pi * .3 * hum)) + .2 * np.sin(2 * pi * 220 * hum)) * np.minimum(1, hum / .6) * np.clip((hum[-1] - hum) / 1, 0, 1), .07)
for f in (910, 920): put(dry, F(f), bp(noise(.09), 1500, 7000) * env(.09, .001, .02), .22); put(fx, F(f), modes(.9, [587, 1175, 1760], [.3, .22, .15], [.5, .3, .2]), .12)
bell = lambda ns, d=2.6: sum(np.pad(modes(d, [440 * 2 ** ((n - 69) / 12) * m for m in (1, 2.0, 3.01)], [.9, .5, .3], [1, .3, .12]), (int(i * .07 * SR), int((len(ns) - i) * .07 * SR))) for i, n in enumerate(ns)); put(fx, F(1017), bell((86, 90, 93, 98)), .12); put(fx, F(1017), boom(1.4, 80, 36), .4); put(fx, F(1162), bell((81, 86, 90)), .10); put(dry, F(1162), whoosh(.35, 1, 800, 6000), .06)
IR2 = hall(2.0, 300, 7000, .012, 2); sfx = wet(dry, IR2, .28) + wet(fx, hall(3.8, 80, 4500, .02, 3), .35)
# ------------------------------------------------ the narrator
_, take = wavfile.read(W + '/vo/take.wav'); take = take.astype(float); take /= np.abs(take).max(); from scipy.signal import resample_poly
LINES = [(150, .33, 2.55), (262, 3.76, 5.22), (736, 6.80, 8.36), (780, 9.55, 11.12), (900, 12.96, 13.80), (926, 14.66, 17.30), (1138, 19.75, 20.52), (1157, 22.36, 24.16), (1204, 25.10, 25.78), (1288, 28.95, 29.82)]; vo = np.zeros((LEN, 2)); dk = np.zeros(LEN)
for f, a, b in LINES:
    x = resample_poly(take[int(a * 24000):int(b * 24000)], 2, 1); k = 2 ** (-1.3 / 12); x = np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x); n = int(.03 * SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); x = hp(x, 60); x = x + .9 * lp(bp(x, 80, 220), 400) + .22 * hp(x, 3500, 1); e = np.sqrt(lp(x ** 2, 12, 1).clip(1e-9)); x *= (e / .09 + .35) ** -.45 * 1.0; x /= np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) + 1e-9; put(vo, F(f), x, .15 * (1.45 if f > 1100 else 1.)); i = int(F(f) * SR); dk[i:i + len(x)] = 1; print('vo', f, '->', round(f + len(x) / SR * FPS))
vo = wet(vo, hall(2.2, 200, 4200, .035, 4), .16); g = np.maximum(dk, 0); w = np.hanning(int(.35 * SR)); g = np.clip(fftconvolve(g, w / w.sum(), 'same'), 0, 1)[:, None]
music *= db(-1.5); mt = tt(LEN / SR)[:LEN]; k = np.ones(LEN)
def dip(a, b, to, r=.05): global k; e = np.clip(np.minimum((mt - a) / r, (b - mt) / r), 0, 1); k = np.minimum(k, 1 - (1 - to) * e)
dip(F(832) - .1, F(840), 0., .08)                                       # one third of a second of nothing before the phone lands
for name, x in (('music', music), ('sfx', sfx), ('vo', vo)): wavfile.write(f'{W}/{name}.wav', SR, x.astype(np.float32))
def master(x, out):
    x = hp(x, 24); fade = np.clip((END - mt) / .9, 0, 1) ** 1.2; x = x * fade[:, None]; wavfile.write(W + '/t.wav', SR, x.astype(np.float32)); q = subprocess.run(['ffmpeg', '-hide_banner', '-i', W + '/t.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; I = float(q.split('Integrated loudness:')[1].split('I:')[1].split()[0]); gain = -14 - I
    for _ in range(5):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', W + '/t.wav', '-af', f'volume={gain}dB,acompressor=threshold=-14dB:ratio=2.2:attack=25:release=260:makeup=1,alimiter=limit=0.80:attack=4:release=90:level=false', '-c:a', 'pcm_s24le', out], check=True); q = subprocess.run(['ffmpeg', '-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; I = float(q.split('Integrated loudness:')[1].split('I:')[1].split()[0]); gain += -14 - I
    s_ = q.split('Summary:')[1].split(); print(out.split('/')[-1], 'I', I, 'LRA', s_[s_.index('LRA:') + 1], 'peak', s_[s_.index('Peak:') + 1])
mg = np.interp(mt, [0, F(1250), F(1290), END], [1, 1, .42, .30])[:, None]; kk = k[:, None]; master((music * mg * (1 - (.60 + .17 * (mt > F(1100)))[:, None] * g) + sfx * (1 - .35 * g)) * kk + vo, W + '/mix.wav'); master((music * mg + sfx) * kk, W + '/mix_novoice.wav')
