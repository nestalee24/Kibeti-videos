"""PAYDAY: the cut.  144 beats a minute at 24 frames a second = a beat every 10 frames, a bar every 40."""
import math, numpy as np, sim; from types import SimpleNamespace as NS
NF = 680; v = lambda *a: np.array(a, float); ss = lambda x: sim.smooth(np.float64(x)); mix = lambda a, b, k: a + (b - a) * k; back = lambda x: 0. if x <= 0 else 1 if x >= 1 else 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2
NIGHT = ((.30, .07, .20), (.07, .025, .12), (.012, .012, .04), (.003, .004, .012), 1.); DEAD = ((.05, .06, .10), (.02, .025, .05), (.006, .008, .02), (.002, .003, .008), 1.); JADE = ((.03, .22, .14), (.01, .07, .07), (.005, .015, .03), (.002, .004, .010), 1.); DAWN = ((3.4, 1.35, .34), (2.7, 1.0, .30), (1.05, .40, .42), (.10, .15, .46), 1.)
RED, GRN = (1., .03, .02), (.03, 1., .28); WARM, COOL = (1., .74, .45), (.35, .5, 1.); SHOTS = []
def shot(a, b, cam, coins, mat=None, sheet=None, lights=None, props=None, sky=NIGHT, dof=None, near=6., size=1.65, each=None, look={}, clear=0, moon=1., every=False): SHOTS.append(NS(a=a, b=b, cam=cam, coins=coins, mat=mat, sheet=sheet, lights=lights, props=props, sky=sky, dof=dof, near=near, size=size, each=each, look=look, clear=clear, moon=moon, every=every))
def surf(a, b, cam, F, m, t0=0, k=1., near=5., key=30000, look={}, size=2.1, clear=8., H=1., moon=1.):
    T = lambda t: t0 + t * k
    shot(a, b, lambda t: cam(T(t)), lambda t: (lambda s: (s[0], s[1] * k, s[2], s[3] * k, s[4]))(sim.wave(T(t), F, H)), lambda t: m(T(t)), lambda t: sim.sheet(T(t), F, H), lambda t: {'key': (v(4, F(T(t)) + 44, 26), v(0, F(T(t)), 9), key, WARM, 12), 'rim': (v(-3, F(T(t)) - 14, 46), v(0, F(T(t)) + 9, 12), 30000, COOL, 14)}, near=near, look=look, size=size, clear=clear, moon=moon)
carve = lambda t, r=.09, x=1.8: (x * math.sin(t * r), .30 * math.sin(t * r + 1.2), 13 * math.sin(t * r + .4))
def rider(F, z=5.4, r=.09, x=1.8, H=1.): return lambda t: (lambda c: (*sim.ride(t, F, z + .8 * math.sin(t * .13), c[0], H, c[1], .5), c[2]))(carve(t, r, x))
jig = lambda t, a=.12: v(a * math.sin(1.9 * t) + a * .6 * math.sin(3.1 * t + 1), a * .5 * math.sin(2.3 * t), a * math.sin(2.7 * t + 2))
# ---- 1  payday
F1 = lambda t: 40 + 1.5 * t; surf(0, 40, lambda t: (v(-5.2 + .05 * t, F1(t) + 45 - .12 * t, 2.4) + jig(t), v(1.2, F1(t) + 9, 11.), 64, -6 + .1 * t), F1, rider(F1, 3.8, H=.78), H=.78)
F2 = lambda t: 90 + 1.6 * t; surf(40, 60, lambda t: (v(9.4, F2(t) + 24 + .1 * t, 3.4) + jig(t), v(-1.5, F2(t) + 4.5, 7.4), 74, 12 - .4 * t), F2, rider(F2, 3.8, .16, 1.2), 12, near=3.2)
F3 = lambda t: 150 + 1.7 * t; surf(60, 80, lambda t: (v(4.2, F3(t) - 23 + .2 * t, 38) + jig(t), v(-1., F3(t) + 22, 22), 74, 7 - .5 * t), F3, lambda t: (*sim.crest(t, F3, 4.5, .4, 1., .12 * math.sin(t * .15)), 7 * math.sin(t * .2)), 30, near=4)
F4 = lambda t: 60 + 1.6 * t
def c4(t): k = ss(t / 38); return mix(v(7.5, F4(t) + 92, 84), v(-6.4, F4(t) + 33, 3.2), k) + jig(t, .1), mix(v(0, F4(t) + 8, 14), v(1.4, F4(t) + 7, 11), k), mix(66, 70, k), mix(-42, 7, k)
surf(80, 120, c4, F4, rider(F4, 4., H=.8), 0, H=.8)
F5 = lambda t: 200 + 1.6 * t; surf(120, 140, lambda t: (v(-9.6 + .05 * t, F5(t) + 13, 5.4) + jig(t, .08), v(4, F5(t) + 4.6, 8.4), 92, -9 + .8 * t), F5, lambda t: (lambda m: (m[0] + v(3.2, 0, 0), m[1], m[2], m[3]))(rider(F5, 4.4, .12, 1.)(t)), 40, near=2.4, size=1.7, clear=6.)
F6 = lambda t: 80 + 1.5 * t
def m6(t): y = F6(0) + 9 + 2.3 * t; return v(.6, y, 25.5 + .75 * t - .5 * .034 * t * t), v(.05, 1, .5 - .036 * t), v(0, 0, 1), -10 + 2.2 * t
surf(140, 160, lambda t: (v(-3.4, F6(0) - 23 + 2.0 * t, 24.5 + .30 * t), m6(t)[0] + v(-.6, 0, -.6), 50, 9 - .5 * t), F6, m6, 4, .8, near=5, moon=2.6)
# ---- 2  the bills
def swirl(h, r, th, z=None): x, y = r * math.cos(th), h + r * math.sin(th); return v(x, y, (sim.funnel(r) if z is None else z) + .35), v(-math.sin(th), math.cos(th), 0), v(-x / max(r, 1) * .5, -(y - h) / max(r, 1) * .5, 1), 0
def bills(which): 
    def f(p, t, fr):
        p.pits_on(); p.show(*[p.words[w] for w in which]); p.tint(RED)
        for w, h in zip(('RENT', 'FEES', 'LOAN'), sim.HOLES):
            if w in which: p.place(p.words[w], fr, (0, h + 8.2, 9.4 + .12 * math.sin(fr * .9)), back(min(1, .55 + t / 6)), rx=-.06)
    return f
red = lambda h: (lambda t: {'key': (v(0, h - 22, 20), v(0, h, 0), 9000, (1., .5, .35), 10), 'rim': (v(0, h + 6, 24), v(0, h, 0), 15000, (1., .16, .12), 8)})
def rush(h, x0, z0, d0, sp, roll, tz=7.): return lambda t: (v(x0 * (1 - t / 40), h - d0 + sp * t, z0 - .05 * t) + jig(t, .1), v(0, h + 6, tz), 76, roll * (1 - t / 24))
shot(160, 180, rush(210, 4.5, 6.4, 26, .5, 12), lambda t: sim.drain(t), lambda t: swirl(210, 7.6 - .1 * t, 3.6 + .16 * t), None, red(210), bills(('RENT',)), near=3.)
shot(180, 190, rush(238, -5, 5, 21, .7, -14), lambda t: sim.drain(t + 30), None, None, red(238), bills(('FEES',)), near=3.)
shot(190, 200, rush(266, 5, 7.6, 20, .7, 14), lambda t: sim.drain(t + 60), None, None, red(266), bills(('LOAN',)), near=3.)
shot(200, 240, lambda t: (v(0, 238 + .001, 46 - .42 * t), v(0, 238.4, 0), 70, 40 - 2.6 * t), lambda t: sim.drain(t + 80, 1.05 - ss(t / 36)), lambda t: swirl(238, mix(9, 4.6, ss(t / 38)), 1 + .13 * t + .0022 * t * t), None, red(238), lambda p, t, f: (p.pits_on(), p.tint(RED)), near=2)
# ---- 3  nothing left
none = lambda t: (np.zeros((sim.N, 3)) - (0, 0, 400), np.zeros((sim.N, 3)), sim.TW, np.zeros((sim.N, 3)), np.zeros(sim.N))
def m9(t):
    a = t - 5; h = max(0., 5.5 - .5 * .11 * max(0, t + 1) ** 2); hit = (2 * 5.5 / .11) ** .5 - 1; b = t - hit; z = h if b < 0 else .5 * abs(math.sin(b * .42)) * math.exp(-b * .2); return v(1.4, 224, z), v(-.32, -1, 0), v(.0, 0, 1), (7 * math.exp(-max(0, b) * .13) * math.sin(b * .5) if b > 0 else -5)
def coin9(p, t, f):
    p.show(p.coin); k = 1 - math.exp(-t / 15); x, y = -3.4 + 2.7 * k, 214 - 10.2 * k; fall = ss((t - 26) / 16); s = .42; lean = mix(.12, math.pi / 2, fall) - .25 * fall * math.exp(-max(0, t - 40) * .2) * abs(math.sin(t * 1.3)) * (t > 40); p.place(p.coin, f, (x, y, s * math.cos(lean) + .05), s, ry=0, rx=0, rz=0); M = p.Matrix; p.put(p.coin, f, M.Translation(p.Vector((x, y, max(.05, s * math.cos(lean)) + .01))) @ M.Rotation(.5 + .9 * k, 4, 'Z') @ M.Rotation(math.pi / 2 - lean, 4, 'X') @ M.Rotation(9 * k, 4, 'Z') @ M.Scale(s, 4))
cold = lambda t: {'key': (v(-6, 212, 16), v(0, 222, 1), 2600, (.6, .75, 1.), 5), 'rim': (v(4, 240, 16), v(0, 222, 0), 5000, (.5, .65, 1.), 6)}
shot(240, 290, lambda t: (v(-1.6, 199.4 + .025 * t, .75), v(.35, 214, 2.5), 60, 0), none, m9, None, cold, coin9, DEAD, look=dict(sat=.55, ex=.95, haze=(.05, .07, .12)))
def coin10(p, t, f): p.show(p.coin, p.phone, p.scr['logo'], p.plight); M = p.Matrix; b = abs(math.sin(t * 1.2)) * .02 * math.exp(-t * .1); p.put(p.coin, f, M.Translation(p.Vector((0, 204, .06 + b))) @ M.Rotation(.10, 4, 'X') @ M.Rotation(.14 - .003 * t, 4, 'Z') @ M.Scale(.42, 4)); p.place(p.phone, f, (0, 262, 11.2 - 24 * (1 - ss((t - 4) / 8))))
def glow(p, t): p.plight.data.energy = 14000 * float(ss((t - 5) / 6)); p.scr['logo'].data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.6 * float(ss((t - 5) / 5))
shot(290, 320, lambda t: (v(-.30 + .010 * t, 202.75 + .012 * t, 1.12), v(.02, 204.06, .08), 46, 4 - .15 * t), none, None, None, lambda t: {'key': (v(-3, 200, 6), v(0, 204, 0), 160, (.6, .75, 1.), 2)}, coin10, DEAD, dof=(1.75, .9), each=glow, look=dict(sat=.9))
# ---- 4  Kibeti
def phone11(p, t, f): p.show(p.phone, p.scr['logo'], p.plight); p.place(p.phone, f, (0, 262, 11.2), 1 + .10 * math.exp(-t / 3))
full = lambda p, t: glow(p, 99)
shot(320, 340, lambda t: (v(-2.6 + .02 * t, 212 + .9 * t, 1.5 + .02 * t), v(.3, 262, 10.2), 58, 5 - .25 * t), none, lambda t: (v(4.6, 243, 0), v(-.10, 1, 0), v(0, 0, 1), 0, 0), None, lambda t: {'rim': (v(0, 230, 30), v(0, 240, 0), 5000, (.2, 1., .5), 10)}, phone11, JADE, each=full, size=1.3)
TS = 30.; tau = lambda f: TS * (1 - math.exp(-max(0, f - 336) / 9.)) ; rate = lambda f: tau(f + .5) * 2 - tau(f) * 2
def burst(a): return lambda t: sim.burst(tau(a + t) + .02 * t, rate(a + t) + .02)
def green(p, t, f): p.pits_on(); p.tint(GRN, 3.)
gl = lambda t: {'key': (v(0, 205, 34), v(0, 238, 8), 26000, WARM, 12), 'rim': (v(0, 276, 30), v(0, 236, 8), 34000, (.12, 1., .42), 12)}
m13 = lambda a: (lambda t: (v(.6, 238, 1 + 10.5 * (1 - math.exp(-max(0, a + t - 338) / 8)) + .012 * t), v(-.35, 1, .42), v(.25, 0, 1), 16 + .1 * t))
shot(340, 360, lambda t: (v(-4 + .1 * t, 184 + .5 * t, 2.2 + .1 * t) + jig(t, .15), v(.4, 238, 13 + .1 * t), 74, -8 + .5 * t), burst(340), m13(340), None, gl, green, JADE, near=5., clear=4., every=True, size=1.15)
def c13(t): a = -2.5 + 4.1 * ss(t / 86) + .012 * t; r = 19 - 4 * math.sin(math.pi * t / 80); return v(.49 * r * math.sin(a), 238 - r * math.cos(a), 6 + 8.5 * ss(t / 70)), v(.5, 238, 12.2), 80, 14 * math.sin(t * .05 + .6)
shot(360, 440, c13, burst(360), m13(360), None, gl, green, JADE, near=2.0, clear=5., every=True, size=1.15)
T0 = [434., 454., 474., 491.]; TF = tau(440) + 1.6
def bld(a, clear=0.): return lambda t: sim.build(a + t, T0, TF, clear=clear)
def tag(names, at):
    def f(p, t, fr):
        for w in names:
            i = ('RENT', 'FEES', 'FOOD', 'SAVINGS').index(w); cx, cy, h, rg = sim.TOW[i]; k = back((fr - T0[i] - at) / 6); p.show(p.tags[w]); p.place(p.tags[w], fr, (cx * .72 if w != 'SAVINGS' else cx * .5, cy - rg * 2.1 - 1.6, h * .5 if w != 'SAVINGS' else 19), k, rz=.12 * np.sign(cx))
    return f
gd = lambda c: (lambda t: {'key': (v(-c[0] * .6, c[1] - 22, 26), v(c[0], c[1], 8), 34000, (1., .86, .62), 11), 'rim': (v(-c[0], c[1] + 12, 28), v(c[0], c[1], 8), 22000, (.10, 1., .40), 8)})
def tower(a, b, i, side, d, z0, z1, tz, w, fov=70):
    cx, cy, h, _ = sim.TOW[i]; n = b - a; shot(a, b, lambda t: (v((cx * .85 + side * (d * .34 - .08 * t)) if i < 3 else (.4 + .05 * t), cy - d * 1.22 + .22 * t, mix(z0, z1, ss(t / n))), v(cx * .85, cy, mix(tz * .6, tz, ss(t / n))), fov, side * (10 - .4 * t)), bld(a), None, None, gd((cx, cy)), tag((w,), 9), JADE, near=2.4, look=dict(dens=.0020, sat=1.2, ex=1.12))
tower(440, 460, 0, 1, 19, 2, 7, 9, 'RENT'); tower(460, 480, 1, -1, 20, 12, 5, 11, 'FEES'); tower(480, 500, 2, 1, 17, 3, 11, 7, 'FOOD'); tower(500, 540, 3, -1, 27, 2, 33, 24, 'SAVINGS', 74)
ALL = ('RENT', 'FEES', 'FOOD', 'SAVINGS')
def app15(p, t, f): p.show(p.phone, p.scr['app'], p.plight); p.place(p.phone, f, (0, 204, 10.4 - 24 * (1 - back(min(1, .35 + t / 9)))), 1.06, rz=.16 - .010 * t); tag(('SAVINGS',), 9)(p, t, f)
drive = lambda y0, sp, x=0.: (lambda t: (v(x, y0 + sp * t, .02), v(0, 1, 0), v(0, 0, 1), 0, (y0 + sp * t) / .8))
soft = lambda p, t: setattr(p.plight.data, 'energy', 15000)
shot(540, 570, lambda t: (v(-3.4 + .10 * t, 178.5 + .10 * t, 4.2 + .10 * t), v(.1, 204, 10.9), 57, -5 + .2 * t), bld(540, 214), None, None, lambda t: {'key': (v(6, 184, 34), v(0, 222, 10), 40000, (1., .8, .55), 11), 'rim': (v(0, 250, 40), v(0, 214, 10), 40000, (1., .5, .2), 12)}, app15, DAWN, near=8., each=soft, look=dict(haze=(.42, .16, .08), dens=.0020, sky=.12))
def end16(p, t, f): p.show(p.title); tag(ALL, 9)(p, t, f); p.place(p.title, f, (0, 196.5, 23.4 + .012 * t), .92 * back((t - 27) / 9), rx=.10)
def c16(t): k = ss(t / 46); return mix(v(-1.8, 197, 1.6), v(0, 181 - .06 * t, 18), k), mix(v(0, 250, 12), v(0, 230, 19.5), k), mix(72, 74, k), mix(-6, 0, k)
shot(570, 640, c16, bld(570, 232), drive(208, .55, .3), None, lambda t: {'key': (v(-6, 172, 44), v(0, 222, 12), 110000, (1., .82, .58), 12), 'rim': (v(0, 300, 46), v(0, 230, 14), 150000, (1., .50, .18), 16)}, end16, DAWN, near=5., look=dict(haze=(.60, .24, .09), dens=.0022, sat=1.2, sky=.12), size=1.35)
def c17(t): k = (t / 20) ** 2.2; return mix(v(0, 177, 18), v(4.2, 258, 47), k), mix(v(0, 230, 19.5), v(4.4, 262.5, 40), min(1, k * 1.4)), mix(74, 86, k), 60 * k
shot(640, 660, c17, bld(640, 232), None, None, SHOTS[-1].lights, lambda p, t, f: end16(p, 70 + t, f), DAWN, near=1.4, look=dict(haze=(.60, .24, .09), dens=.0022, sat=1.2, sky=.12))
s = SHOTS[0]; g = lambda fn: (lambda t: fn(t - 20)); surf(660, 680, lambda t: (v(-5.2 + .05 * t, F1(t) + 45 - .12 * t, 2.4) + jig(t), v(1.2, F1(t) + 9, 11.), 64, -6 + .1 * t), F1, rider(F1, 3.8, H=.78), -20, H=.78)
SHOTS.sort(key=lambda s: s.a); assert all(a.b == b.a for a, b in zip(SHOTS, SHOTS[1:])) and SHOTS[-1].b == NF
