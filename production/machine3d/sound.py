"""python sound.py cues.json out.wav  -- every sound is made here from the same event list that moves the toys. No voice, no music track, no samples.
The mix is circular: tails that run past the end come back at the start, so the loop has no seam in the sound either."""
import sys, json, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
from scipy.io import wavfile
SR = 48000; rng = np.random.default_rng(7); pi = np.pi
def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR * .49)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def env(d, a=.003, tau=.1, r=.01): t = tt(d); return np.minimum(1, t / a) * np.exp(-t / tau) * np.clip((d - t) / r, 0, 1)
def swell(d, a=.3, p=1.): t = tt(d) / d; return np.where(t < a, (t / a), ((1 - t) / (1 - a))) ** p
def sweep(f, d, shape='sin'):                       # f: an array of frequencies or (start, end) on a log scale
    n = int(d * SR); f = np.geomspace(f[0], f[1], n) if isinstance(f, tuple) else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(f)), f); ph = 2 * pi * np.cumsum(f) / SR
    return np.sin(ph) if shape == 'sin' else 2 * ((ph / (2 * pi)) % 1) - 1 if shape == 'saw' else np.tanh(4 * np.sin(ph)) if shape == 'sq' else 2 / pi * np.arcsin(np.sin(ph))
def modes(d, fs, taus, amps, a=.0008): t = tt(d); return sum(A * np.exp(-t / T) * np.sin(2 * pi * f * t + i) for i, (f, T, A) in enumerate(zip(fs, taus, amps))) * np.minimum(1, t / a) * np.clip((d - t) / .02, 0, 1)
def add(*xs):                                        # (delay, sound) pairs
    xs = [(x if isinstance(x, tuple) else (0, x)) for x in xs]; n = max(int(d * SR) + len(x) for d, x in xs); o = np.zeros(n)
    for d, x in xs: i = int(d * SR); o[i:i + len(x)] += x
    return o
def click(f=2500, d=.02, g=1.): return g * bp(noise(d), f * .6, f * 1.6) * env(d, .0003, .004, .004)
def wood(f, d=.25, g=1.): return g * add(modes(d, [f, f * 2.42, f * 4.1, f * 6.3], [.05, .03, .018, .01], [1, .5, .3, .15]), click(f * 4, .015, .5))
def metal(f, d=.8, g=1.): return g * modes(d, [f, f * 1.51, f * 2.27, f * 3.12, f * 4.4, f * 5.9], [.35, .28, .2, .15, .1, .06], [1, .7, .55, .4, .3, .2])
def coin(f=2700, g=1., d=.7): return g * add(metal(f, d, .5), (.0, metal(f * 1.013, d, .4)), click(6000, .01, .5))
def bubble(f0, f1, d=.09, g=1.): return g * sweep((f0, f1), d) * env(d, .004, d * .45, .02)
def voice(f, d, form=(900, 1700), g=1., vib=0, vr=22):   # a tiny squeaky toy voice, no words
    t = tt(d); fr = np.interp(np.linspace(0, 1, len(t)), np.linspace(0, 1, len(f)), f) * (1 + vib * np.sin(2 * pi * vr * t)); s = 2 * ((np.cumsum(fr) / SR) % 1) - 1
    return g * (bp(s, form[0] * .75, form[0] * 1.3) + .7 * bp(s, form[1] * .8, form[1] * 1.25) + .25 * lp(s, 700)) * np.minimum(1, t / .015) * np.clip((d - t) / .05, 0, 1)
P5 = [1046.5, 1318.5, 1568.0, 1318.5, 1046.5, 784.0, 880.0, 1046.5, 1318.5, 1046.5, 880.0, 784.0]        # the twelve bars, high to low and back like the zigzag
def xylo(f, bright=1., d=.9): return add(modes(d, [f, f * 3.0, f * 6.1, f * .5], [.34, .10, .04, .2], [1, .32 * bright, .13 * bright, .10]), click(3500, .012, .35 * bright), wood(f * .37, .08, .12))
def make(c):
    s, n, d = c['s'], c.get('n', 0), c.get('d', .5)
    if s == 'phone_in': return add(wood(210, .2, .6), (.0, coin(2300, .35)), (.03, bubble(500, 1300, .1, .6)), (.12, modes(.7, [1318, 1976], [.22, .2], [.4, .3])), (.2, modes(.9, [1976, 2637], [.3, .25], [.45, .25])))
    if s == 'glitch': x = np.concatenate([sweep((f, f), .028, 'sq') for f in (900, 1500, 700, 2100, 1200, 2600)]); return .22 * lp(x, 5000)
    if s == 'blip': f = (784, 988, 1175)[n]; return .55 * add(lp(sweep((f, f), .07, 'sq') * env(.07, .002, .05), 4500), (.07, lp(sweep((f * 1.5, f * 1.5), .22, 'sq') * env(.22, .002, .08), 4500)), (0, wood(500, .1, .5)))
    if s == 'pop_out': return add(bubble(300, 1500, .11, 1.), (.02, wood(260, .2, .6)), (.05, bubble(700, 2100, .07, .35)))
    if s == 'thunk': return add(wood(150, .35, 1.1), wood(233, .25, .5), (.0, coin(2500, .22, .5)), (.09, wood(170, .15, .25)))
    if s == 'roll':                                  # a coin on wood: rumble with a wobble that speeds up
        t = tt(d); sp = c['a'] + (c['b'] - c['a']) * t / d; w = .55 + .45 * np.sin(2 * pi * np.cumsum(5 + 9 * sp) / SR); x = bp(noise(d), 140, 520) * 1.6 + .35 * bp(noise(d), 1800, 3400); return x * w * sp * np.minimum(1, t / .08) * np.clip((d - t) / .06, 0, 1) * .8
    if s == 'bump': return add(wood(320, .15, .8), coin(2900, .2, .4))
    if s == 'eep': return voice([900, 1500, 1350], .2, (1500, 3000), .8, .03)
    if s == 'gasp': return add(.5 * bp(noise(.28), 1500, 5000) * swell(.28, .8, 1.5), (.02, voice([1000, 1700], .22, (1600, 3200), .35)))
    if s == 'creak': t = tt(d); f = 60 + 60 * swell(d, .5); x = (np.diff(np.floor(np.cumsum(f) / SR), prepend=0) > 0).astype(float); return 9 * (bp(x, 500, 900, 1) + .7 * bp(x, 1500, 2300, 1)) * swell(d, .2, .5)
    if s == 'chomp': return add(wood(120, .3, 1.5), modes(.3, [72], [.09], [1.6]), (.0, click(1800, .05, 2.)), (.008, coin(1900, .5, .6)), *[(.02 + .018 * i, bp(noise(.03), 1200, 5200) * env(.03, .001, .008) * (1.1 - .1 * i)) for i in range(7)])
    if s == 'chew': return add(*[(.014 * i, bp(noise(.03), 700 + 90 * n, 3000) * env(.03, .001, .008) * rng.uniform(.4, 1)) for i in range(6)], (.0, bubble(190 + 15 * n, 120, .1, .8)))
    if s == 'slide': return .8 * bp(noise(d), 500, 2400) * swell(d, .6) + .5 * sweep((500, 1100), d, 'tri') * swell(d, .6) * .4
    if s == 'gulp': return add(bubble(420, 130, .16, 1.2), (.13, bubble(150, 480, .1, .8)))
    if s == 'burp': d = .5; t = tt(d); return voice(np.array([85, 118, 105, 92, 110, 78]), d, (420, 1050), 2.2, .10, 31) * (1 + .5 * np.sign(np.sin(2 * pi * 27 * t)))
    if s == 'whistle': return .42 * (sweep(np.geomspace(1900, 620, 60) if d < .7 else np.geomspace(2100, 560, 60), d) * (1 + .15 * np.sin(2 * pi * 11 * tt(d))) + .08 * bp(noise(d), 900, 3000)) * swell(d, .15, .7)
    if s == 'gulp_in': return add(metal(520, .5, .35), wood(180, .25, .8), (.06, coin(2200, .35)), (.12, bubble(700, 180, .22, .9)), (.3, wood(140, .2, .6)))
    if s == 'tick': return wood(1500 + 220 * n, .06, .7)
    if s == 'tock': return add(wood(760 + 160 * n, .08, .8), metal(3200, .1, .07))
    if s == 'motor': t = tt(d); x = lp(sweep((82, 82), d, 'saw'), 420) * (.7 + .3 * np.sin(2 * pi * 8 * t)) + .5 * bp(noise(d), 300, 900) * (np.sin(2 * pi * 4 * t) > 0); return .7 * x * np.minimum(1, t / .12) * np.clip((d - t) / .25, 0, 1)
    if s == 'pop': f = (520, 620, 700, 840)[n]; return add(bubble(f, f * 2.6, .08, 1.), click(2200, .01, .5), (.03, voice([f * 2, f * 2.6], .1, (1600, 3000), .3)))
    if s == 'pop_big': return add(bubble(260, 1300, .15, 1.3), wood(200, .2, .7), (.04, coin(2093, .45, .9)))
    if s == 'sparkle': return add(*[(.045 * i, modes(.5, [f, f * 2.76], [.16, .07], [.35, .12])) for i, f in enumerate((2093, 2637, 3136, 4186, 5274))])
    if s == 'note': return (xylo(P5[n], 1.2) * 1.0 if c.get('hero') else xylo(P5[n] * 2, .6, .5) * .7)
    if s == 'thud_in': return add(wood(170, .3, .9), modes(.3, [92], [.08], [.8]), (.02, coin(2600, .25, .4)))
    if s == 'door': return add(wood(240, .25, 1.), wood(410, .15, .5), (.07, click(3000, .02, .6)))
    if s == 'dingdong': return add(modes(1.1, [1318.5, 2637, 3955], [.4, .2, .1], [.7, .2, .1]), (.25, modes(1.3, [1046.5, 2093, 3139], [.5, .25, .1], [.7, .2, .1])))
    if s == 'basket': return add(wood(130, .25, .7), *[(.012 * i, bp(noise(.05), 500, 2600) * env(.05, .002, .014) * .8) for i in range(8)], (.1, sweep([260, 520, 300, 470, 340, 420], .35, 'tri') * env(.35, .01, .14) * .55))
    if s == 'veg': return add(*[(.05 * i + .01 * (i % 2), wood(f, .12, .7)) for i, f in enumerate((300, 420, 260, 520))], (.08, bp(noise(.15), 2500, 7000) * env(.15, .01, .04) * .35))
    if s == 'horn':                                  # a cheerful two-tone toy horn: beep, beeeep
        h = lambda d: lp(sum(sweep((f, f), d, 'saw') for f in (466, 587, 932)) / 3, 3200) * np.minimum(1, tt(d) / .012) * np.clip((d - tt(d)) / .04, 0, 1); return .85 * add(h(.13), (.25, h(.27)))
    if s == 'engine': t = tt(d); f = 60 + 120 * (t / d) ** 1.2; x = 2 * ((np.cumsum(f) / SR) % 1) - 1; return (1.5 * lp(x, 520) * (.75 + .25 * np.sin(2 * pi * np.cumsum(f / 4) / SR)) + .25 * bp(noise(d), 300, 1500)) * np.minimum(1, t / .05) * np.clip((1 - t / d) * 1.6, 0, 1)
    if s == 'plug': return add(metal(1250, .3, .3), wood(300, .15, .7), (.03, coin(2700, .25, .4)), (.13, click(2600, .015, 1.2)))
    if s == 'zap': t = tt(.16); return .55 * bp(sweep((120, 120), .16, 'saw') * (rng.random(len(t)) > .35), 900, 6500) * env(.16, .002, .06)
    if s == 'bulb': return add(modes(1.4, [1568, 2349, 3136, 4699], [.5, .4, .25, .15], [.5, .35, .25, .12]), (.02, .3 * sweep((784, 1568), .2) * env(.2, .02, .1)))
    if s == 'rail':                                  # metal rails: a singing roll that follows the speed, plus the ties going by
        t = tt(d); v = np.interp(t / d, [0, .3, .42, .62, .8, 1], [.3, .85, 1., .5, 1., .85]); w = .7 + .3 * np.sin(2 * pi * np.cumsum(9 + 16 * v) / SR); x = (bp(noise(d), 380, 900) * 1.1 + .5 * bp(noise(d), 2300, 3000) + .12 * np.sin(2 * pi * np.cumsum(500 + 420 * v) / SR)) * v * w * np.minimum(1, t / .05) * np.clip((d - t) / .04, 0, 1)
        ph = np.cumsum(5 + 11 * v) / SR; hits = np.flatnonzero(np.diff(np.floor(ph)) > 0); return add(x, *[(h / SR, metal(1500 + 60 * (i % 3), .1, .11)) for i, h in enumerate(hits)])
    if s == 'loop': t = tt(d); return .7 * bp(noise(d), 500, 1400) * swell(d, .5) + .30 * sweep([500, 1000, 1500, 1000, 700], d) * swell(d, .5)
    if s == 'launch': return add(sweep([180, 420, 700, 1050], .3, 'tri') * env(.3, .005, .16) * .8, wood(300, .15, .6), .7 * bp(noise(.35), 700, 3200) * swell(.35, .3))
    if s == 'slowmo':                                # time stretches: the air slides down, then rushes back up
        t = tt(d); f = np.interp(t / d, [0, .35, .7, 1], [900, 260, 250, 1000]); x = noise(d); y = np.zeros(len(t)); a = b = 0.
        k = 2 * np.sin(pi * f / SR)
        for i in range(len(t)): a += k[i] * b; h = x[i] - a - .35 * b; b += k[i] * h; y[i] = b
        return .75 * y * np.interp(t / d, [0, .15, .5, .9, 1], [0, 1, .55, 1, 0]) + .22 * np.sin(2 * pi * np.cumsum(f * 1.5) / SR) * swell(d, .4)
    if s == 'heart': b = lambda g: g * modes(.25, [58, 116], [.07, .04], [1.8, .6], .004); return add(b(1.), (.15, b(.7)))
    if s == 'jar': return add(modes(1.2, [2210, 3480, 5120, 6900], [.35, .25, .16, .1], [.55, .4, .25, .15]), (.0, coin(2637, .7)), *[(.05 + .045 * i, coin(f, .42 - .04 * i, .4)) for i, f in enumerate((3136, 2349, 2794, 3520, 2093, 2637, 3322))], (.02, wood(190, .2, .5)))
    if s == 'grow': t = tt(d); f = np.geomspace(220, 1500, len(t)) * (1 + .035 * np.sin(2 * pi * 13 * t)); return .5 * (np.sin(2 * pi * np.cumsum(f) / SR) + .4 * np.sin(4 * pi * np.cumsum(f) / SR)) * swell(d, .7, .6) + .25 * bp(noise(d), 300, 1100) * (np.sin(2 * pi * 13 * t) > .3) * swell(d, .7)
    if s == 'leaf': return add(bubble(500 + 70 * n, 1100 + 120 * n, .06, 1.), .5 * hp(noise(.08), 3000) * env(.08, .005, .025))
    if s == 'fruit': f = (1046.5, 1174.7, 1318.5, 1568, 1760, 2093)[n]; return add(bubble(f * .5, f, .06, .7), (.02, modes(.7, [f, f * 2.76, f * 5.4], [.28, .12, .05], [.8, .25, .1])))
    if s == 'blink': return add((0, wood(1900, .05, .5)), (.07, wood(2300, .05, .5)))
    if s == 'shiver': return add(voice([1100, 1300, 1000], d, (1500, 2900), .5, .09, 17), *[(.05 * i, coin(3300, .07, .1)) for i in range(7)])
    if s == 'snap': return add(click(1700, .04, 2.2), wood(620, .12, 1.), (.012, click(3200, .02, 1.2)), (.03, sweep([500, 260, 430, 300, 360], .3, 'tri') * env(.3, .005, .1) * .5))
    raise SystemExit('no sound called ' + s)
def main(cues, out):
    j = json.load(open(cues)); N = int(round(j['dur'] * SR)); dry = np.zeros((2, N)); LV = dict(note=.8, roll=.5, rail=.55, tick=.6, tock=.7, motor=.55, chew=.8, engine=.7, slide=.5, heart=1.1)
    for c in j['cues']:
        x = make(c); x = x / max(1e-9, np.abs(x).max()) * .5 * LV.get(c['s'], 1.) * 10 ** (c['g'] / 20); p = np.clip(c['pan'], -1, 1) * .55; L, R = np.cos((p + 1) * pi / 4), np.sin((p + 1) * pi / 4); i = (int(round(c['t'] * SR)) + np.arange(len(x))) % N
        np.add.at(dry[0], i, x * L * 1.414); np.add.at(dry[1], i, x * R * 1.414)
    t = tt(.9); wet = []
    for ch in (0, 1):                                # a small, warm toy room, wrapped round the loop
        ir = lp(np.random.default_rng(20 + ch).standard_normal(len(t)), 5200) * np.exp(-t / .16); ir[:int(.011 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); F = np.fft.rfft; wet.append(np.fft.irfft(F(dry[ch]) * F(ir, N), N))
    m = dry + .20 * hp(np.array(wet), 220, 1); m = hp(np.tile(m, 2), 38)[:, N:]; m = np.tanh(m * 1.3) / 1.3; wavfile.write(out, SR, (m.T / max(1, np.abs(m).max()) * .95).astype(np.float32)); print('peak', np.abs(m).max())
if __name__ == '__main__': main(*sys.argv[1:3])
