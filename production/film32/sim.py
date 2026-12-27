"""PAYDAY: where every coin is at every moment.  Each state is a pure function of time, so any frame can be rendered on its own.  Units: metres and frames (24 a second)."""
import numpy as np
N = 26000; WALL = 10.3; G = .02; R = np.random.default_rng(5); U = lambda a, b, n=N: R.uniform(a, b, n)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def qmul(a, b): w, x, y, z = a.T; W, X, Y, Z = b.T; return np.stack([w * W - x * X - y * Y - z * Z, w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W], 1)
def qaa(ax, an): return np.c_[np.cos(an / 2), ax * np.sin(an / 2)[:, None]]
def qalign(n):                                                                        # turns the coin's axis (z) onto n
    q = np.c_[1 + n[:, 2], -n[:, 1], n[:, 0], np.zeros(len(n))]; b = q[:, 0] < 1e-4; q[b] = (0, 1, 0, 0); return unit(q)
AX = unit(R.normal(size=(N, 3))); TW = qaa(np.tile((0, 0, 1.), (N, 1)), U(0, 6.28)); W0 = U(.12, .42) * R.choice([-1, 1], N); PH = U(0, 6.28); TILT = np.abs(R.normal(0, .34, N)); SIZE = U(.36, .52) * np.where(R.random(N) < .06, 1.35, 1)
R0J = R.uniform(-1, 1, N); NEARK = np.where(R.random(N) < .012, .3, R.uniform(1, 1.5, N))                        # a few coins may brush past the lens
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
# ---------------------------------------------------------------- the wave, in the plane of travel: u forward, z up
FACE = np.array([(30, .15), (20, .3), (12, .8), (6, 2.3), (1.6, 5.4), (-.8, 9.6), (-1.2, 13.6), (.8, 17.6), (4.4, 20.4), (8.6, 21.4), (12, 20.2), (14.4, 17.2)], float)
TOP = np.array([(-95, .2), (-62, 4), (-40, 10), (-24, 16.5), (-12, 21.6), (-3, 24.8), (4, 25.6), (10, 24.2), (13.6, 21.2), (15.2, 17)], float)
class Path:
    def __init__(s, p):
        from scipy.interpolate import CubicSpline
        k = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; c = CubicSpline(k, p); t = np.linspace(0, k[-1], 900); q = c(t); s.L = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; s.len = s.L[-1]; s.p = q; d = np.gradient(q, axis=0); s.d = d / np.linalg.norm(d, axis=1, keepdims=True)
    def at(s, l): return np.c_[np.interp(l, s.L, s.p[:, 0]), np.interp(l, s.L, s.p[:, 1])], np.c_[np.interp(l, s.L, s.d[:, 0]), np.interp(l, s.L, s.d[:, 1])]
PF, PT = Path(FACE), Path(TOP)
def swell(x, u, z, t, H):                                                             # makes it a living, lopsided sheet and not a tube
    k = z / 25; a = 1 + k * (.10 * np.sin(.33 * x + .11 * t) + .06 * np.sin(.81 * x - .17 * t + 1) + .10 * (x / WALL) ** 2); f = k * (2.4 * np.sin(.23 * x + .06 * t + 2) + 1.1 * np.sin(.7 * x - .13 * t)) + 3.4 * (1 - (x / WALL) ** 2) * (1 - .5 * k); return u + f, z * a * H
nA, nB, nC = 11000, 7600, 5200; nD = N - nA - nB - nC; iA, iB, iC, iD = np.split(np.arange(N), [nA, nA + nB, nA + nB + nC]); X = U(-WALL, WALL); S0 = U(0, 1); OFF = U(-.25, .55); V1, V2, V3 = U(0, 1), U(0, 1), U(0, 1)
def wave_pos(t, F, H=1.):
    x = X.copy(); u = np.empty(N); z = np.empty(N); n = np.zeros((N, 3)); sz = np.ones(N)
    for i, P, sp, sg in ((iA, PF, 1.15, 1), (iB, PT, .8, -1)):
        l = (S0[i] * P.len + t * sp * (.8 + .4 * V1[i])) % P.len; q, d = P.at(l); m = sg * np.c_[d[:, 1], -d[:, 0]]; q = q + m * OFF[i][:, None]; u[i], z[i] = swell(x[i], q[:, 0], q[:, 1], t, H); n[i] = np.c_[0 * l, m[:, 0], m[:, 1]]; e = np.minimum(l, P.len - l); sz[i] = smooth(e / 1.6)
    i = iC; T = 40 + 26 * V2[i]; a = (S0[i] * T + t) % T; lip = V3[i] < .5; u0 = np.where(lip, 13.5, 2 + 9 * V1[i]); z0 = np.where(lip, 19.5, 24.5); u0, z0 = swell(x[i], u0, z0, t - a, H); vu = np.where(lip, -.10 + .22 * V1[i], -.2 + .34 * V1[i]); vz = np.where(lip, -.02 + .20 * V2[i], .06 + .26 * V2[i]); zz = z0 + vz * a - G / 2 * a * a; b = np.maximum(0, a - (vz + np.sqrt(np.maximum(vz ** 2 + 2 * G * z0, 0))) / G); u[i] = u0 + vu * a - b * .5; z[i] = np.where(b > 0, .2 + np.abs(.22 * b * np.maximum(0, 1 - b / 18)), zz); x[i] = np.clip(x[i] + (V3[i] - .5) * .16 * a, -WALL, WALL); sz[i] = smooth(a / 3) * smooth((T - a) / 3)
    i = iD; T = 60.; a = (S0[i] * T + t * (.7 + .5 * V1[i])) % T; u[i] = 50 - 46 * a / T + 4 * V1[i]; z[i] = .1 + 1.5 * V2[i] ** 2 * np.abs(np.sin(a * (.10 + .14 * V3[i]) + PH[i])) * smooth(a / 25); sz[i] = smooth(a / 6) * smooth((T - a) / 5)
    return np.c_[x, F(t) + u, z], n, sz
def wave(t, F, H=1.):
    p, n, sz = wave_pos(t, F, H); p2, _, _ = wave_pos(t + .5, F, H); v = (p2 - p) * 2; bad = np.linalg.norm(v, axis=1) > 6; v[bad] = 0; sz = np.where(bad, 0, sz) * SIZE; surf = np.zeros(N, bool); surf[:nA + nB] = True
    w = W0 * np.where(surf, 0, 1); an = np.where(surf, TILT * np.sin(PH + .16 * t), W0 * t + PH); base = np.tile((1., 0, 0, 0), (N, 1)); base[surf] = qalign(unit(n[surf])); q = qmul(qaa(AX, an), qmul(base, TW)); return p, v, q, AX * w[:, None], sz
def sheet(t, F, H=1., nx=36, ns=120):                                                  # the solid gold under the coins
    x = np.linspace(-WALL - .3, WALL + .3, nx); out = []
    for P, sg in ((PF, 1), (PT, -1)):
        q, d = P.at(np.linspace(0, P.len, ns)); q = q - .42 * sg * np.c_[d[:, 1], -d[:, 0]]; q[:, 1] = np.maximum(q[:, 1], -.1); XX, I = np.meshgrid(x, np.arange(ns)); u, z = swell(XX, q[I, 0], q[I, 1], t, H); out.append(np.stack([XX, F(t) + u, z], -1).reshape(-1, 3))
    return np.concatenate(out)
def ride(t, F, z=5., x=0., H=1., yaw=0., lift=.35):                                    # a place on the face for the matatu: where, and which way is forward and up
    l = np.interp(z, PF.p[:560, 1], PF.L[:560]); q, d = PF.at(np.array([l])); m = np.array([d[0, 1], -d[0, 0]]); q = q[0] + m * lift; u, zz = swell(np.array([x]), q[:1], q[1:], t, H); fw = np.array([0, -d[0, 0], -d[0, 1]]); up = np.array([0, m[0], m[1]]); rt = np.cross(fw, up); fw = fw * np.cos(yaw) + rt * np.sin(yaw); return np.array([x, F(t) + u[0], zz[0]]), unit(fw), unit(up)
# ---------------------------------------------------------------- the drains
HOLES = [210., 238., 266.]; RH = 6.6
funnel = lambda r: -15 * np.clip(1 - r / RH, 0, 1) ** 1.5
HI = R.integers(0, 3, N); TA = U(0, 6.28); K1 = U(0, 1)
def drain(t, level=1., only=None):
    T = 58.
    def P(t): a = (K1 + t / T * (.85 + .3 * V1)) % 1; r = 2.35 * RH * (1 - a) ** .85 + .5; th = TA + 3.6 * np.log(2.4 * RH / r) + .035 * t; c = np.array(HOLES)[HI if only is None else np.full(N, only)]; x, y = r * np.cos(th), c + r * np.sin(th); return np.c_[x, y, funnel(r) + .12 + .9 * V2 ** 3 + .25 * V3], r, a
    p, r, a = P(t); v = (P(t + .5)[0] - p) * 2; sz = SIZE * 1.15 * smooth(a / .05) * smooth((1 - a) / .04) * (np.abs(p[:, 0]) < WALL) * (V3 < level); bad = np.linalg.norm(v, axis=1) > 5; v[bad] = 0; sz[bad] = 0
    n = np.stack([-p[:, 0] / np.maximum(r, .1) * .8 * (r < RH), -(p[:, 1] - np.array(HOLES)[HI if only is None else np.full(N, only)]) / np.maximum(r, .1) * .8 * (r < RH), np.ones(N)], 1); q = qmul(qaa(AX, TILT * 1.3 * np.sin(PH + .2 * t)), qmul(qalign(unit(n)), TW)); return p, v, q, AX * 0, sz
# ---------------------------------------------------------------- the burst out of the drains, and the frozen moment
VX, VY, VZ = R.normal(0, .13, N), R.normal(0, .36, N), .42 + 1.0 * U(0, 1) ** 1.3; DLY = U(0, 13)
SEEN = R.random(N) < .145
def burst(tau, rate=1.):
    def P(tau): a = np.maximum(tau - DLY, 0); x = VX * a; x = np.where(np.abs(x) > WALL, np.sign(x) * (2 * WALL - np.abs(x)), x); return np.c_[x, np.array(HOLES)[HI] + VY * a, -3 + VZ * a - G * .36 * a * a], a
    p, a = P(tau); v = (P(tau + .5)[0] - p) * 2 * rate; return p, v, qmul(qaa(AX, W0 * .8 * tau + PH), TW), AX * (W0 * .8 * rate)[:, None], SIZE * 1.25 * smooth(a / 2) * (p[:, 2] > -2.5) * SEEN
# ---------------------------------------------------------------- the golden towers
TOW = [(-5.4, 214., 17., 2), (5.4, 226., 21., 2), (-5.4, 240., 14., 2), (4.4, 262., 44., 3)]; CS = .98; CT = CS * .17
def slots():
    out = []
    for k, (cx, cy, h, rg) in enumerate(TOW):
        cols = [(a + .5 * (b % 2), b * .866) for a in range(-rg - 1, rg + 2) for b in range(-rg - 1, rg + 2)]; cols = [(a, b) for a, b in cols if np.hypot(a, b) <= rg + .1]
        for a, b in cols: hh = h * (1 - .30 * np.hypot(a, b) / rg * R.uniform(.5, 1.2)); out += [(k, cx + a * 2 * CS, cy + b * 2 * CS, CT * (j + .5) * 1.02, j * CT / h) for j in range(int(hh / CT))]
    return np.array(out)
SL = slots(); SL = SL[np.lexsort((R.random(len(SL)),))]; nS = min(len(SL), N - 1500); SL = SL[:nS]; TJ = U(0, 1)
OA, OR, OZ = U(0, 6.28), U(5.5, 10.5), U(-7, 9); LEFT = R.random(N) < .05
def build(t, T0, tau, dur=20., fly=15., clear=0.):                                               # each tower draws its coins in out of a whirl; the last of the frozen cloud hangs on around it
    p0, _, q0, _, s0 = burst(tau); k = SL[:, 0].astype(int); c = np.array(TOW)[k]; s1 = np.c_[SL[:, 1] + R0J[:nS] * .05, SL[:, 2] + R0J[:nS][::-1] * .05, SL[:, 3]]; st = np.array(T0)[k] + dur * SL[:, 4] * .8 + 5 * TJ[:nS] - 4; s0 = s0 * np.where(np.arange(N) < nS, 0, 1) * LEFT * (p0[:, 1] > clear); ln = -np.ones(N); r1 = np.hypot(s1[:, 0] - c[:, 0], s1[:, 1] - c[:, 1]); a1 = np.arctan2(s1[:, 1] - c[:, 1], s1[:, 0] - c[:, 0])
    def P(t):
        f = np.clip((t - st) / fly, 0, 1); e = 1 - (1 - f) ** 2.2; p = p0.copy(); p[:, 2] += .012 * (t - T0[0]); r = mix_(OR[:nS] + r1, r1, e); a = a1 + 3.4 * (1 - e) * (1 + .3 * R0J[:nS]); z = np.maximum(mix_(s1[:, 2] + OZ[:nS], s1[:, 2] + 2.2 * (1 - f), smooth(f * 1.15)), .2); p[:nS] = np.c_[np.clip(c[:, 0] + r * np.cos(a), -WALL, WALL), c[:, 1] + r * np.sin(a), z]; d = f >= 1; p[:nS][d] = s1[d]; return p, f
    p, f = P(t); v = (P(t + .5)[0] - p) * 2; q = q0.copy(); w = smooth((f - .45) / .5)[:, None]; tgt = TW[:nS]; src = qmul(qaa(AX[:nS], W0[:nS] * 1.4 * (t - st)), TW[:nS]); src = src * np.sign((src * tgt).sum(1, keepdims=True) + 1e-9); q[:nS] = unit(src * (1 - w) + tgt * w); s = s0.copy(); s[:nS] = np.where(f > 0, smooth(f / .15) * (.62 * (1 - w[:, 0]) + CS * w[:, 0]), 0); return p, v, q, AX * 0, s
mix_ = lambda a, b, k: a + (b - a) * k
def crest(t, F, u=5., x=0., H=1., yaw=0., lift=.3):                                    # riding the very top
    z = np.interp(u, PT.p[:, 0], PT.p[:, 1]); uu, zz = swell(np.array([x]), np.array([u]), np.array([z]), t, H); z2 = np.interp(u + 3, PT.p[:, 0], PT.p[:, 1]); fw = unit(np.array([np.sin(yaw), 3., z2 - z])); return np.array([x, F(t) + uu[0], zz[0] + lift]), fw, np.array([0, 0, 1.])
def sheet_flat(): return np.zeros((36 * 120 * 2, 3)) - (0, 0, 500)
