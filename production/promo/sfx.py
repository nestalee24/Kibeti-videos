"""Synthesised UI sound effects for the Kibeti promos (original, no samples): pops, whooshes, taps, key clicks,
counter ticks, a cha-ching, a marker swipe, rising marimba notes and a closing chime. 48 kHz mono.
usage: python3 sfx.py <outDir>"""
import os, sys, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SR = 48000
rng = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR
def env(n, a, d, curve=4.0):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-curve * np.maximum(0, t - a) / max(d, 1e-4)); return e
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def norm(x, peak=-6.0): x = x - np.mean(x); return (x / (np.max(np.abs(x)) + 1e-9) * 10 ** (peak / 20)).astype(np.float32)

def pop(f0=520, f1=260, d=.11):
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t * 40); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env(len(t), .002, d * .35, 3.5) + .25 * bp(rng.standard_normal(len(t)), 1500, 5000) * env(len(t), .001, .01)
    return x
def whoosh(d=.45, lo=300, hi=3500, peak=.6, up=True):
    """Air sweep: noise through bands from lo to hi, crossfaded over time (smooth, no filter restarts)."""
    n = int(d * SR); x = rng.standard_normal(n); k = np.arange(n) / n; k = k if up else 1 - k
    cs = np.geomspace(lo, hi, 6); out = np.zeros(n)
    for i, c in enumerate(cs):
        w = np.clip(1 - np.abs(k * (len(cs) - 1) - i), 0, 1)
        out += bp(x, c * .7, min(c * 1.45, SR / 2 - 100), 2) * w
    a = np.clip(k if up else np.arange(n) / n, 0, 1); pos = np.arange(n) / n
    amp = np.where(pos < peak, np.sin(np.pi / 2 * pos / peak), np.cos(np.pi / 2 * (pos - peak) / (1 - peak))) ** 2
    return lp(out * amp, 7000)
def tap(): t = T(.06); return bp(rng.standard_normal(len(t)), 1800, 6000) * env(len(t), .0005, .006, 5) + .5 * np.sin(2 * np.pi * 2200 * t) * env(len(t), .0005, .012, 5)
def key(): t = T(.04); return bp(rng.standard_normal(len(t)), 2500, 8000) * env(len(t), .0003, .004, 5) * .8
def tick(): t = T(.03); return np.sin(2 * np.pi * 3200 * t) * env(len(t), .0003, .006, 5)
def bell(freqs, d=1.2, amps=None):
    t = T(d); amps = amps or [1] * len(freqs)
    return sum(a * np.sin(2 * np.pi * f * t) * env(len(t), .001, d / (1 + i * .6), 4) for i, (f, a) in enumerate(zip(freqs, amps)))
def chaching():
    cha = hp(rng.standard_normal(int(.09 * SR)), 2500) * env(int(.09 * SR), .001, .03, 4) * .7
    ching = bell([2093, 2637, 3136, 4186, 5274], 1.1, [1, .7, .6, .45, .3])
    x = np.zeros(int(1.25 * SR)); x[:len(cha)] += cha; s = int(.09 * SR); x[s:s + len(ching)] += ching[:len(x) - s]; return x
def marimba(f, d=.5):
    t = T(d); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)) * env(len(t), .002, .18, 4)
def thud(): t = T(.25); f = 90 + 60 * np.exp(-t * 25); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .002, .12, 4)
def marker(): x = whoosh(.35, 1500, 4500, .5); return hp(x, 1200) * .8
def chime(): a = marimba(659.25, 1.2) * .8; b = np.pad(marimba(987.77, 1.0), (int(.12 * SR), int(.2 * SR)))[:len(a)] * .7; return a + b

if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    S = {"pop": (pop(), -8), "pop_hi": (pop(780, 390), -8), "whoosh": (whoosh(.45), -10), "whoosh_soft": (whoosh(.5, 250, 2200), -14),
         "whoosh_up": (whoosh(.6, 200, 3000, .75), -10), "whoosh_big": (lp(whoosh(.9, 150, 2500, .6), 4000), -8),
         "tap": (tap(), -10), "key": (key(), -16), "tick": (tick(), -18), "chaching": (chaching(), -8), "thud": (thud(), -8),
         "marker": (marker(), -14), "chime": (chime(), -8)}
    for i, f in enumerate([523.25, 659.25, 783.99, 1046.5]): S[f"note{i}"] = (marimba(f), -10)
    for k, (x, p) in S.items(): wavfile.write(f"{out}/{k}.wav", SR, norm(x, p))
    print(len(S), "sfx written")
