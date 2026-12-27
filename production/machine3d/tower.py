"""The Shilling Machine: one endless shot, no words, sound effects only. A gold shilling falls through a giant toy marble run.
0 phone (it turns into a flat drawing on the screen) | 3 the TAX hippo takes a bite, the see-saw tips | 7 the Kibeti machine turns it into little
shillings | 10 they play a xylophone down to their homes (rent, food, matatu, light) | 16.5 loop the loop, slow-motion leap | 19.75 the savings jar |
20 a money tree grows and drops the next shilling, onto the next phone: frame 720 is frame 0, one period (DX, H) further down.
Everything lands on a half-second grid, so the effects make their own rhythm."""
from kit import *
import random
from mathutils import Quaternion
T, DX, H, G = 24., 11.1, 47., 24.                 # length of the loop, drift to the right and drop per loop, gravity
R, MR = .62, .44                                  # hero and little shilling radii
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'promo', 'assets', 'kibeti_logo.jpg')
CREAM, INK, GREEN, DEEP, CORAL, SUN, SKY, LILAC, MINT, TEAL, WOOD, PINK = '#FFF3DC', '#1B1F1C', '#1E9E52', '#0F5B35', '#FF5B45', '#FFB81C', '#3FA9F5', '#A98BEB', '#9FE3BE', '#12A594', '#D9935A', '#FF8FB1'
B, EV = Bake(), []                                # the animation baker, and the list of sounds
def ev(t, s, g=0, pan=0., **k): EV.append(dict(t=round(t, 3), s=s, g=g, pan=round(pan, 2), **k))

# ---------------------------------------------------------------- the shillings: a rolling coin with a face that always stays upright
def coin_mesh(K, r, m, parent, bite=False, d=.2):
    n = 96; pts = []
    for i in range(n):
        a = 2 * pi * i / n; q = r
        if bite:                                  # three tooth marks out of the upper left (local angle 135 degrees)
            for da, br, dist in ((-24, .20, 1.0), (0, .23, .93), (24, .20, 1.0)):
                b = math.radians(135 + da); cx, cy = r * dist * cos(b), r * dist * sin(b); br *= r / .62
                dot = cx * cos(a) + cy * sin(a); disc = dot * dot - (cx * cx + cy * cy - br * br)
                if disc > 0 and dot > 0: q = min(q, dot - sqrt(disc))
        pts.append((q * cos(a), q * sin(a)))
    c = K.extrude(pts, d, m[0], parent=parent, edge=.045)
    inner = [(x * .80, z * .80) for x, z in pts]
    K.extrude(inner, d + .03, m[1], parent=c, edge=.02)
    for i in range(16):
        a = 2 * pi * (i + .5) / 16
        if bite and abs((math.degrees(a) - 135 + 180) % 360 - 180) < 42: continue
        K.ball(r * .05, m[1], (r * .895 * cos(a), -d / 2, r * .895 * sin(a)), c, (1, .6, 1), sub=(12, 8))
    return c
GOLD = lambda: (mat('#FFB300', .24, .85), mat('#FFD04A', .3, .7))
class Coin:
    def __init__(s, K, r, m, bite=False):
        s.r = r; s.k = K; s.e = K.empty(); s.body = K.empty(parent=s.e); s.whole = coin_mesh(K, r, m, s.body); s.bit = coin_mesh(K, r, m, s.body, True) if bite else None
        f = s.face = K.empty((0, -.13, 0), s.e); q = r / .62; W, I = mat('#FFFFFF', .12, coat=1), mat('#17130F', .08, coat=1); s.eye = []; s.pup = []
        for x in (-.18, .18):
            e = K.empty((x * q, 0, .08 * q), f); K.ball(.155 * q, W, parent=e, sc=(1, .5, 1.15)); p = K.empty((0, -.055 * q, 0), e); K.ball(.088 * q, I, parent=p, sc=(1, .5, 1.1)); K.ball(.028 * q, mat('#FFFFFF', .2, emit=1.5), (.032 * q, -.045 * q, .04 * q), p, sub=(12, 8)); s.eye.append(e); s.pup.append(p)
        s.smile = K.tube([(.13 * q * sin(a), 0, -.13 * q - .10 * q * cos(a)) for a in [lerp(-1.25, 1.25, i / 12) for i in range(13)]], .026 * q, I, (0, 0, .02), f)
        s.oh = K.ball(.085 * q, mat('#6B1F16', .5), (0, 0, -.2 * q), f, (1, .35, 1.2))
        for x in (-.33, .33): K.ball(.07 * q, mat('#FF7B5C', .6), (x * q, .02, -.09 * q), f, (1, .3, .7), sub=(16, 10))
        B.add(s.e, s.body, f, *s.eye, *s.pup, s.smile, s.oh)
        s.all = [o for o in descend(s.e) if o.type != 'EMPTY']
        B.hideable(*s.all); s.bitten = set(descend(s.bit)) | {s.bit} if s.bit else set(); s.full = set(descend(s.whole)) | {s.whole}
    def pose(s, x, z, phi, y=0., sq=0., look=(0, 0), wide=0., blink=0., oh=0., tilt=0., vis=True, bitten=False, sleep=0., yaw=0., scale=1.):
        s.e.location = (x, y, z); s.e.scale = ((1 + sq * .6) * scale, scale, (1 - sq) * scale); s.e.rotation_euler = (0, 0, yaw); s.body.rotation_euler = (0, phi, 0); s.face.rotation_euler = (0, tilt, 0)
        for e in s.eye: e.scale = (1 + .22 * wide, 1, max(.07, (1 + .32 * wide) * (1 - blink) * (1 - .9 * sleep)))
        for p in s.pup: p.location = (clamp(look[0], -1, 1) * .06 * s.r / .62, -.055 * s.r / .62, clamp(look[1], -1, 1) * .07 * s.r / .62); p.scale = (1 - .25 * wide,) * 3
        s.smile.scale = (1 - .999 * oh,) * 3 if oh < 1 else (.001,) * 3; s.oh.scale = (max(.001, oh),) * 3
        for o in s.all: o.hide_render = (not vis) or (o in s.bitten and not bitten) or (o in s.full and bitten)
def smooth_prof(p, k=6):
    q = [p[0]] + p + [p[-1]]; o = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]): o += [tuple(.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u ** 3) for n in (0, 1)) for u in [i / k for i in range(k)]]
    return o + [p[-1]]
def descend(o):
    r = []
    for c in o.children: r += [c] + descend(c)
    return r

# ---------------------------------------------------------------- where the hero is at any moment
def hop(p, q, t, t0, d, g=G):
    u = t - t0; v = (q[1] - p[1]) / d + g * d / 2; return p[0] + (q[0] - p[0]) * u / d, p[1] + v * u - g * u * u / 2
PX = -.6                                          # the phone's slot
SEE, SL = (.4, -12.0), 2.85                       # the see-saw: pivot and half-length
def see_a(t): return math.radians(lerp(9, -11, io(t, 5.55, .42)) + 5 * ring(t, 3.0, 4, 7) * (t < 5) - 5 * ring(t, 5.97, 3.5, 6) + 7 * ring(t, 6.85, 3, 5))
def on_see(x, t, r=R): a = see_a(t); return SEE[1] + (x - SEE[0]) * tan(a) + (r + .11) / cos(a)
BX = [1.5 * q for q in (-.4, .4, 1.4, .4, -.6, -1.6, -.6, .4, 1.4, .4, -.6, -1.6)]; BARS = [(x + .4, -20.4 - 1.15 * j) for j, x in enumerate(BX)]
HOMES = [(3.75, -23.75), (-3.05, -27.2), (3.8, -30.65), (-3.0, -34.0)]        # house, basket, matatu, bulb: where a little shilling lands
SPOUT = (-1.55, -19.05)
def bz(j, r): return BARS[j][1] + .13 + r
# the loop-the-loop, as the path of the coin's centre
LC, LR = (3.25, -36.75), 1.38
def rail_path():
    p = [(-.35, -34.45), (-.22, -35.2), (.1, -36.1), (.75, -37.15), (1.7, -37.88), (2.6, -38.11), (3.25, -38.13)]; out = []
    for i in range(len(p) - 1):                   # a Catmull-Rom run-up
        a, b_, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for k in range(16):
            u = k / 16; out.append(tuple(.5 * (2 * b_[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b_[n] + 4 * c[n] - d[n]) * u * u + (3 * b_[n] - a[n] - 3 * c[n] + d[n]) * u ** 3) for n in (0, 1)))
    out += [(LC[0] + LR * sin(2 * pi * k / 72), LC[1] - LR * cos(2 * pi * k / 72)) for k in range(73)]
    x0, z0 = out[-1]; out += [(x0 + 2.75 * k / 24, z0 + .75 * (k / 24) ** 2.2) for k in range(1, 25)]; return out
RAIL = rail_path(); NRUN = 96
def rail_times(t0, d):
    def total(g):
        t = 0; ts = [0]
        for a, b_ in zip(RAIL, RAIL[1:]): v = sqrt(max(.3, 1.6 ** 2 + 2 * g * (RAIL[0][1] - (a[1] + b_[1]) / 2))); t += math.dist(a, b_) / v; ts.append(t)
        return ts
    lo, hi = 1, 400
    for _ in range(50): m = (lo + hi) / 2; lo, hi = (m, hi) if total(m)[-1] > d else (lo, m)
    return [t0 + x for x in total(lo)]
RT = rail_times(16.5, 1.75); RS = [0]
for a_, b_ in zip(RAIL, RAIL[1:]): RS.append(RS[-1] + math.dist(a_, b_))
JAR = (8.4, -44.55); NAP = (7.75, -42.05)         # the jar's base, and where the hero comes to rest
def slow(t): u = P(t, 18.25, 1.5); return .8 * (u - .62 * sin(2 * pi * u) / (2 * pi) * -1) if 0 else .8 * (u + .60 * sin(2 * pi * u) / (2 * pi))   # time runs slow in mid-air
DROP = (PX + DX, -1.3 - H + 12 * .92 ** 2)         # the fruit, exactly above the next phone's slot
MOUTH = (-1.72, SEE[1] + (-1.72 - SEE[0]) * tan(math.radians(9)) + (R + .11) / cos(math.radians(9)))
def hero(t):
    """x, z, roll angle and the rest of the hero's pose"""
    k = dict(look=(0, -.3)); phi = 0.
    k['blink'] = max(bump(t, 3.4, .16), bump(t, 11.6, .14), bump(t, 13.9, .14), bump(t, 20.3, .16))
    if t < .5: x, z = PX, -1.3 - .5 * G * 0 + (12 * .92 ** 2 - 12 * (t + .42) ** 2); k.update(look=(0, -1), wide=.7, oh=.8, sq=-.10)
    elif t < 2.4: return dict(x=PX, z=-4, phi=0, vis=False)
    elif t < 3.0: x = .9; z0 = on_see(x, 3.0); z = z0 + 12 * .36 - 12 * (t - 2.4) ** 2; k.update(look=(0, -1), wide=.5, oh=.5, sq=-.06, vis=t > 2.5)
    elif t < 5.55:
        u = P(t, 3.05, .95); x = lerp(.9, MOUTH[0], u * u) + .16 * bump(t, 4.0, .22); z = on_see(x, t) + .18 * bump(t, 5.0, .3); scared = io(t, 4.2, .25)
        k.update(look=lerp2((-.6, -.2), (-1, .75), scared), wide=scared * (1 - .5 * io(t, 5.2, .3)), oh=scared, sq=.22 * ring(t, 3.0, 5, 9) + .03 * scared * sin(t * 70) * (t < 5), tilt=.35 * bump(t, 5.05, .45), bitten=t >= 5.0)
        if t > 5.25: k.update(look=(-1, 1), wide=.5)
    elif t < 6.95:
        u = P(t, 5.62, 1.33); f = u * u * (3 - 2 * u) * .55 + u * u * .45; x = lerp(MOUTH[0], SEE[0] + SL - .05, f); z = on_see(x, t); k.update(look=(.9, -.3), wide=.2, bitten=True, oh=.5 * (1 - io(t, 5.9, .3)))
    elif t < 7.45: p0 = (SEE[0] + SL - .05, on_see(SEE[0] + SL - .05, 6.95)); x, z = hop(p0, (4.35, -15.1), t, 6.95, .5, 30); k.update(look=(.3, -1), wide=.6, oh=.8, bitten=True)
    elif t < 10.0: return dict(x=4.35, z=-16, phi=0, vis=False)
    elif t < 16.5:
        pts = [SPOUT] + [(BARS[j][0], bz(j, R)) for j in range(12)] + [RAIL[0]]; j = min(12, int((t - 10) / .5)); x, z = hop(pts[j], pts[j + 1], t, 10 + j * .5, .5)
        phi = lerp(0, 1, 0) + sum((pts[i + 1][0] - pts[i][0]) for i in range(j)) / R * .9 + (pts[j + 1][0] - pts[j][0]) / R * .9 * ((t - 10) * 2 - j)
        u = (t - 10) * 2 - j; k.update(look=(.7 * (1 if pts[j + 1][0] > pts[j][0] else -1), -.4), sq=.20 * exp(-u * 9) * cos(u * 16) * (j > 0) - .05 * sin(pi * u), oh=.0)
        k['wave'] = 1; return dict(x=x, z=z, phi=phi, **{a: b for a, b in k.items() if a != 'wave'})
    elif t < 18.25:
        i = next(n for n in range(len(RT) - 1) if RT[n + 1] >= t); u = (t - RT[i]) / (RT[i + 1] - RT[i]); x, z = (lerp(RAIL[i][n], RAIL[i + 1][n], u) for n in (0, 1)); phi = lerp(RS[i], RS[i + 1], u) / R
        k.update(look=(.8, .3), wide=.55, oh=io(t, 16.9, .2), tilt=0)
    elif t < 19.75: s = slow(t); x, z = hop(RAIL[-1], (8.05, -41.75), s, 0, .8, 24); phi = RS[-1] / R + s * 5; k.update(look=(.5, lerp(.8, -1, P(t, 18.8, .6))), wide=.8 * bump(t, 18.1, 1.9), oh=.0 if t < 19.2 else .6, sq=-.06)
    else:
        u = P(t, 19.75, .35); x = lerp(8.05, NAP[0], ss(u)); z = lerp(-41.75, NAP[1], u * u) + .22 * bump(t, 19.78, .3); phi = RS[-1] / R + 4 + -.6 * u; k.update(look=(.6, 1), wide=.3 * bump(t, 20.4, 2.4), sq=.18 * ring(t, 20.08, 4, 7), tilt=.12, sleep=0)
        return dict(x=x, z=z, phi=phi, y=.35, **k)
    if t < 16.5: phi = (x - MOUTH[0]) / R
    if 5.55 <= t < 6.95: n = (math.degrees(phi) - 225 + 180) % 360 - 180; z -= .16 * exp(-(n / 24) ** 2); k['tilt'] = .3 * exp(-(n / 30) ** 2)
    return dict(x=x, z=z, phi=phi, **k)
def lerp2(a, b, k): return tuple(lerp(p, q, k) for p, q in zip(a, b))
def lights(m): return (m.node_tree, 'nodes["Principled BSDF"].inputs["Emission Strength"].default_value', m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value')
def glow(m): v = lights(m); B.vals.append(v); return v[2]

def cat(K, loc, c, parent=None, peek='up'):
    """a small cat hides in every scene and follows the shilling with its eyes"""
    e = K.empty(loc, parent); h = K.empty(parent=e); m = mat(c, .55); K.ball(.5, m, parent=h, sc=(1.12, .85, .95))
    for s in (-1, 1):
        K.lathe([(0, .3), (.03, .29), (.2, 0), (.17, -.06)], m, (s * .33, 0, .42), h, (0, s * .32, 0), 24); K.lathe([(0, .2), (.11, 0)], mat(PINK, .6), (s * .325, -.1, .43), h, (.1, s * .32, 0), 16)
    eyes = []
    for s in (-1, 1): q = K.empty((s * .2, -.38, .08), h); K.ball(.125, mat('#E9F7A8', .15, emit=.25), parent=q, sc=(1, .5, 1.1), sub=(20, 12)); p = K.empty((0, -.05, 0), q); K.ball(.07, mat('#120F0D', .1), parent=p, sc=(.7, .5, 1.25), sub=(16, 10)); eyes.append((q, p))
    K.ball(.05, mat(PINK, .4), (0, -.44, -.07), h, (1.2, .7, .8), sub=(16, 10))
    for s in (-1, 1):
        for a in (-.12, .1): K.tube([(s * .16, -.4, -.12), (s * .55, -.38, -.12 + a)], .009, mat('#FFFFFF', .4), parent=h)
        K.ball(.15, m, (s * .42, -.42, -.48), e, (1, 1.1, .8), sub=(20, 12))
    B.add(e, h, *[x for q in eyes for x in q]); base = loc
    def pose(t, target, up=1., blink=0.):
        dx, dz = target[0] - base[0], target[1] - base[2]; d = max(1, math.hypot(dx, dz)); lx, lz = dx / d, dz / d
        e.location = (base[0], base[1], base[2] - 1.25 * (1 - up)); h.rotation_euler = (-lz * .22, lx * .16, lx * .32)
        for q, p in eyes: q.scale = (1, 1, max(.08, 1 - blink)); p.location = (lx * .05, -.05, lz * .05)
    return pose

# ---------------------------------------------------------------- the stations
def phone(K):
    c = K.empty((PX, .0, -5.1)); K.slab(4.7, 7.7, .78, .72, mat(DEEP, .3), parent=c, edge=.13); K.slab(4.72, 7.72, .3, .73, mat(SUN, .25, .6), parent=c, edge=.05)
    scr = mat('#FFF7E6', .3, emit=.55, name='screen'); K.slab(4.2, 7.1, .1, .5, scr, (0, -.40, 0), c, edge=.03); fy = -.47
    K.slab(1.15, .26, .06, .12, mat(INK, .3), (0, fy - .02, 3.22), c, edge=.02)
    K.lathe([(.78, 0), (1.12, .42), (1.18, .42), (1.18, .34), (.86, -.08), (.78, -.08)], mat(SUN, .3), (0, 0, 3.86), c); K.cyl(.8, .1, mat(INK, .5), (0, 0, 3.88), c)      # the slot
    logo = K.empty((0, fy - .02, 2.3), c); K.picture(LOGO, 1.15, 1.15, (0, -.05, 0), logo, .3, .3); K.slab(1.24, 1.24, .08, .33, mat('#FFFFFF', .3), (0, 0, 0), logo, edge=.02); B.add(c, logo)
    cards = []; hits = [(1.0, -.95, .85), (1.5, .95, -.75), (2.0, -.75, -2.25)]
    for i, ((t0, x, z), col) in enumerate(zip(hits, (CORAL, SKY, LILAC))):
        e = K.empty((x, fy, z), c); s = 1 if x > 0 else -1; b = K.empty(parent=e); mc = mat(col, .35, emit=.12, name=f'card{i}{K.root.name}'); K.slab(2.05, .62, .16, .2, mc, parent=b, edge=.04)
        K.cyl(.2, .1, mat('#FFFFFF', .3), (-.72, -.09, 0), b, (pi / 2, 0, 0)); K.slab(1.05, .12, .06, .06, mat('#FFFFFF', .3), (.2, -.1, .1), b, edge=.01); K.slab(.7, .1, .06, .05, mat('#FFFFFF', .4), (.03, -.1, -.12), b, edge=.01)
        B.add(e, b); cards.append((e, b, t0, s, glow(mc)))
    flat = K.empty((0, fy - .12, 0), c); B.add(flat); gy, gl = mat('#FFC21A', .5, emit=.7), mat('#E08A00', .6, emit=.2)
    K.cyl(.44, .05, gl, parent=flat, rot=(pi / 2, 0, 0)); K.cyl(.36, .07, gy, parent=flat, rot=(pi / 2, 0, 0)); fe = []
    for x in (-.13, .13): q = K.slab(.1, .22, .03, .049, mat(INK, .6), (x, -.05, .05), flat, edge=.005); fe.append(q)
    K.tube([(.13 * sin(a), -.05, -.1 - .06 * cos(a)) for a in [lerp(-1.2, 1.2, i / 8) for i in range(9)]], .02, mat(INK, .6), parent=flat); B.add(*fe)
    fo = [o for o in descend(flat)]; B.hideable(*fo); spk = []
    for i in range(18): q = K.slab(.13, .13, .04, .02, mat((SUN, CORAL, GREEN)[i % 3], .5, emit=.5), (0, fy - .05, 0), c, edge=.004); B.add(q); spk.append(q)
    hatch = K.cyl(.72, .14, mat(SUN, .3), (1.5, 0, -3.9), c); sc = glow(scr); kitty = cat(K, (1.55, .55, 4.35), '#2B2A33', c)
    P0 = [(0, 3.1), (-.75, 1.62), (.8, .02), (-.5, -1.48), (1.5, -3.75)]; TT = [.55, 1.0, 1.5, 2.0, 2.45]
    def pose(t):
        c.location = (PX, 0, -5.1 - .10 * ring(t, .5, 5, 7) * 2); c.rotation_euler = (0, .012 * ring(t, .5, 4, 5), 0); sc.default_value = .55 + .7 * bump(t, .5, .5) + .10 * bump(t, 2.4, .4)
        logo.scale = (1 + .25 * ring(t, .6, 3, 5),) * 3
        for e, b, t0, s, gm in cards: b.rotation_euler = (0, -s * -.18 + .25 * s * ring(t, t0, 4, 6), 0); b.location = (0, 0, -.13 * ring(t, t0, 5, 7)); gm.default_value = .12 + 1.4 * exp(-6 * (t - t0)) * (t >= t0)
        on = TT[0] <= t < TT[-1]
        for o in fo: o.hide_render = not on
        if on:
            i = max(n for n in range(4) if TT[n] <= t); u = (t - TT[i]) / (TT[i + 1] - TT[i]); x, z = hop(P0[i], P0[i + 1], t, TT[i], TT[i + 1] - TT[i], 26)
            flat.location = (x, fy - .14, z); q = .28 * exp(-u * 8) * (i > 0); flat.scale = (1 + q * .6, 1, 1 - q); flat.rotation_euler = (0, .25 * sin(t * 6), 0)
            for f in fe: f.scale = (1, 1, 1 - .9 * bump(t, 1.72, .14))
        for i, q in enumerate(spk):
            h = cards[i // 6]; a = i * 1.047 + i // 6; u = t - h[2]; ok = 0 < u < .55; d = 1.25 * (1 - exp(-6 * u)) if ok else 0; q.scale = ((1 - u / .55) * 1.1 + .001 if ok else .001,) * 3
            q.location = (P0[i // 6 + 1][0] + d * cos(a), fy - .1, P0[i // 6 + 1][1] - .35 + d * sin(a) * .8 - (2.2 * u * u if ok else 0)); q.rotation_euler = (0, a + u * 5 if ok else 0, 0)
        kitty(t, (0, 6) if t < .3 else (-1, -3) if t < 2.5 else (3, -9), 1 - .75 * bump(t, .47, .55), bump(t, 1.2, .15))
    for i, t0 in enumerate((1.0, 1.5, 2.0)): ev(t0, 'blip', 0, (-.3, .3, -.2)[i], n=i)
    ev(.5, 'phone_in'); ev(.55, 'glitch', -6); ev(2.45, 'pop_out', 0, .3); return pose

def hippo(K):
    m, dk, tooth = mat('#8E7CC3', .45), mat('#5C4A8F', .5), mat('#FFF9EA', .2); e = K.empty((-3.75, .35, -10.65)); B.add(e); K.ball(1.75, m, (-1.1, .5, .15), e, (1.05, 1, 1.05))
    up = K.empty((-.75, 0, -.05), e); lo = K.empty((-.75, 0, -.2), e); K.ball(1., m, (1.15, 0, .42), up, (1.32, 1.12, .72)); K.ball(1., m, (.98, 0, -.42), lo, (1.2, 1.02, .52)); K.ball(.86, mat('#D9536F', .5), (.9, 0, .1), up, (1.2, 1, .36)); K.ball(.84, mat('#D9536F', .5), (.85, 0, -.2), lo, (1.15, 1, .42))
    K.ball(.8, mat('#7A2338', .6), (-.05, 0, -.05), e, (1, .95, .8)); K.ball(.55, mat('#FF8A9A', .4), (1.0, -.1, -.08), lo, (1.35, 1, .35))
    for y in (-.62, .62): K.box((.3, .26, .42), .1, tooth, (1.95, y, -.02), up); K.box((.3, .28, .5), .1, tooth, (1.75, y, .12), lo)
    for y in (-.5, .5): K.ball(.21, dk, (2.12, y, .88), up, (1, 1, .8)); K.ball(.1, mat(INK, .6), (2.26, y - .03, .93), up)
    eyes = []
    for y in (-.72, .62): b = K.ball(.44, m, (.05, y, 1.02), up); q = K.empty((.12, y - .22, 1.16), up); K.ball(.3, mat('#FFFFFF', .12, coat=1), parent=q, sc=(1, .8, 1)); p = K.empty((.1, -.2, -.02), q); K.ball(.15, mat('#17130F', .08), parent=p, sc=(1, .6, 1.1)); lid = K.ball(.335, dk, (0, .02, 0), q, (1, .85, 1)); eyes.append((q, p, lid)); B.add(q, p, lid)
    ears = [K.ball(.32, m, (-1.0, y, 1.75), e, (.55, .8, 1.15)) for y in (-.75, .95)]; B.add(up, lo, *ears)
    sign = K.empty((-3.35, -.55, -13.75)); K.slab(2.3, 1.02, .2, .22, mat(WOOD, .5), parent=sign, edge=.05); K.slab(2.06, .8, .22, .16, mat(CREAM, .5), parent=sign, edge=.03); K.text('TAX', .8, mat(CORAL, .4), (0, -.15, .0), sign, .05); B.add(sign)
    for x in (-.8, .8): K.tube([(x, .1, .45), (x * .5 - .95, .9, 2.6)], .04, mat(WOOD, .6), parent=sign)
    see = K.empty((SEE[0], 0, SEE[1])); B.add(see); K.box((2 * SL + .5, 1.15, .22), .1, mat(SUN, .35), parent=see); K.box((2 * SL + .1, .3, .26), .06, mat(CREAM, .4), parent=see)
    K.cyl(.24, .5, mat(CORAL, .35), (-SL + .06, 0, .3), see, (pi / 2, 0, 0)); K.cyl(.42, 1.5, mat(CORAL, .3), (SEE[0], .1, SEE[1] - .2), rot=(pi / 2, 0, 0)); K.lathe([(1.0, 0), (.95, .1), (.3, 1.5), (0, 1.5)], mat(TEAL, .4), (SEE[0], .35, SEE[1] - 1.75))
    bits = [K.ball(random.Random(i).uniform(.05, .11), GOLD()[i % 2], (0, 0, -11), sc=(1, .7, .8), sub=(8, 6)) for i in range(12)]; B.add(*bits); B.hideable(*bits)
    bub = [K.ball(.3, mat('#E9FBFF', .05, glass=.9), (0, 0, -10), sub=(28, 16)) for _ in range(4)]; B.add(*bub); B.hideable(*bub); kitty = cat(K, (3.75, 1.4, -9.9), '#F28C28')
    def pose(t):
        op = io(t, 4.3, .45) * (1 - (P(t, 4.93, .07))); sniff = bump(t, 3.7, .5); lunge = 1.02 * back(P(t, 4.83, .17), 1.2) * (1 - io(t, 5.12, .4)) - .28 * bump(t, 4.35, .6)
        chew = sum(bump(t, 5.3 + .25 * i, .22) for i in range(4)); gulp = bump(t, 6.3, .3); burp = bump(t, 6.72, .42)
        up.rotation_euler = (0, -.62 * op - .06 * sniff - .20 * burp - .05 * chew, 0); lo.rotation_euler = (0, .52 * op + .17 * chew + .30 * burp, 0)
        e.location = (-3.75 + lunge, .35, -10.65 - .10 * op + .05 * sin(t * 2.6) - .1 * gulp); e.rotation_euler = (0, .05 * op - .06 * burp, 0); q = .05 * ring(t, 5.0, 6, 7) + .07 * gulp; e.scale = (1 + q, 1 + q, 1 - q)
        for (q, p, lid) in eyes: happy = max(io(t, 5.2, .15) * (1 - io(t, 6.35, .1)), bump(t, 3.2, .16)); lid.location = (-.03, .03, .13 - .13 * happy + .1 * io(t, 4.3, .3) * (1 - happy)); lid.scale = (1.02, 1.02, .6 + .42 * happy); p.location = (.1 + .02 * op, -.2, -.02 - .07 * io(t, 3.2, .4))
        for i, r in enumerate(ears): r.rotation_euler = (0, .35 * ring(t, 3.35 + .1 * i, 4, 5) + .5 * ring(t, 5.0, 5, 5), 0)
        see.rotation_euler = (0, -see_a(t), 0); sign.rotation_euler = (0, .02 * sin(t * 1.7) + .16 * ring(t, 5.0, 2.2, 2.5), 0)
        for i, b in enumerate(bits):
            r = random.Random(i + 7); u = t - 5.0; b.hide_render = not 0 <= u < 1.5; vx, vz = r.uniform(-1.6, 3.4), r.uniform(1.5, 6); b.location = (MOUTH[0] - .35 + vx * u, -.3 - r.uniform(0, 1.6) * u, MOUTH[1] + .4 + vz * u - 11 * u * u) if u > 0 else (MOUTH[0], 0, MOUTH[1]); b.rotation_euler = (u * 9, u * 7, 0)
        for i, b in enumerate(bub): u = t - 6.76 - i * .09; b.hide_render = not 0 < u < .75; s_ = back(P(u, 0, .3)) * (1.2, .8, .6, .95)[i]; b.location = (-1.35 + u * (1.6 + i * .5), -.4 - .2 * i, -10.5 + u * (1.8 + .7 * (i % 3))); b.scale = (s_ + .01,) * 3
        h = hero(clamp(t, 2.6, 7.3)); kitty(t, (h['x'], h['z']), io(t, 3.5, .5) * (1 - .6 * bump(t, 4.95, .7)), bump(t, 4.0, .15))
    ev(3.0, 'thunk', 0, .2); ev(3.05, 'roll', -4, 0, d=.95, a=.5, b=1.); ev(4.0, 'bump', -3, -.3); ev(4.18, 'eep', -4, -.3); ev(4.3, 'creak', -5, -.5, d=.5); ev(4.72, 'gasp', -8, -.3); ev(5.0, 'chomp', 4, -.4)
    for i in range(4): ev(5.38 + .25 * i, 'chew', -2, -.6, n=i)
    ev(5.58, 'slide', -7, 0, d=.4); ev(5.97, 'thunk', -2, .3); ev(5.95, 'roll', -3, .2, d=1.0, a=.5, b=1.2); ev(6.3, 'gulp', -4, -.6); ev(6.74, 'burp', 0, -.6); ev(6.95, 'whistle', -9, .5, d=.5); return pose

def gear(K, r, n, m, parent, loc, d=.3):
    pts = []
    for i in range(n * 4): a = 2 * pi * (i // 4 + (0, .14, .46, .60)[i % 4]) / n; q = r + (.10 if i % 4 in (1, 2) else -.10); pts.append((q * cos(a), q * sin(a)))
    g = K.extrude(pts, d, m, loc, parent, edge=.03); K.cyl(r * .42, d + .12, mat(CREAM, .4), parent=g, rot=(pi / 2, 0, 0)); K.cyl(r * .16, d + .22, mat(INK, .4), parent=g, rot=(pi / 2, 0, 0))
    for i in range(5): a = 2 * pi * i / 5; K.cyl(r * .12, d + .03, mat(DEEP, .5), (r * .66 * cos(a), 0, r * .66 * sin(a)), g, (pi / 2, 0, 0), .01)
    B.add(g); return g
def machine(K):
    c = K.empty((2.1, .25, -17.55)); B.add(c); m = mat(GREEN, .32); K.box((4.7, 1.9, 3.5), .5, m, parent=c, seg=8); K.box((4.9, 2.1, .72), .2, mat(DEEP, .35), (0, 0, -1.5), c); K.box((4.84, 2.04, .26), .12, mat(CREAM, .35), (0, 0, 1.12), c)
    fun = K.empty((2.25, -.25, 1.65), c); B.add(fun); K.lathe([(.5, -.35), (.52, .1), (1.3, .95), (1.38, .95), (1.38, .85), (.62, 0), (.6, -.35)], mat(SUN, .25, .35), parent=fun)
    face = K.empty((-.55, -.98, .1), c); B.add(face); K.cyl(1.12, .16, mat(CREAM, .3), parent=face, rot=(pi / 2, 0, 0)); K.picture(LOGO, 1.42, 1.42, (0, -.13, 0), face, .36, .25); K.slab(1.52, 1.52, .1, .4, mat('#FFFFFF', .3), (0, -.07, 0), face, edge=.03)
    g1 = gear(K, .62, 10, mat(CORAL, .35), c, (1.38, -1.05, -.12)); g2 = gear(K, .40, 7, mat(SUN, .35), c, (1.62, -1.16, -1.12)); bulbs = []
    for i, col in enumerate((CORAL, SUN, SKY, PINK)): mb = mat(col, .2, emit=.05, name=f'lamp{i}'); K.ball(.17, mb, (-1.95 + .62 * i, -.62, 1.62), c, sub=(24, 14)); bulbs.append(glow(mb))
    K.cyl(.27, 1., mat(DEEP, .4), (-1.55, .35, 2.1), c); K.torus(.27, .07, mat(SUN, .3), (-1.55, .35, 2.6), c); puffs = [K.ball(.3, mat('#FFFFFF', .9), (0, 0, -20), sub=(24, 14)) for _ in range(7)]; B.add(*puffs); B.hideable(*puffs)
    sp = K.empty((-2.3, -.25, -1.0), c); B.add(sp); K.tube([(.3, 0, 0), (-.35, 0, 0), (-.75, 0, -.12), (-.98, 0, -.35)], .47, mat(DEEP, .35), parent=sp); rm = K.torus(.5, .12, mat(SUN, .25, .3), (-1.02, 0, -.40), sp, (0, .75, 0))
    K.text('KIBETI', .66, mat(CREAM, .35), (-.75, -1.08, -1.5), c, .05); kitty = cat(K, (3.3, 1.2, -15.2), '#F6F1E7')
    def pose(t):
        run = io(t, 7.4, .3) * (1 - io(t, 10.1, .35)); shake = run * sin(2 * pi * 4 * t); pops = sum(ring(t, x, 6, 9) for x in (8.75, 9., 9.25, 9.5, 10.)); q = .05 * ring(t, 7.45, 4, 6) + .028 * shake
        c.scale = (1 - q * .6, 1, 1 + q); c.rotation_euler = (0, .012 * run * sin(2 * pi * 2 * t), 0); fun.scale = (1 + .2 * ring(t, 7.45, 5, 7),) * 2 + (1 - .25 * ring(t, 7.45, 5, 7),)
        a = 0.; tt = clamp(t, 7.3, 10.6); a = 5.2 * (tt - 7.3) - .35 * sin(2 * pi * 4 * tt) / 4; g1.rotation_euler = (0, a, 0); g2.rotation_euler = (0, -a * 10 / 7 + .2, 0); face.scale = (1 + .05 * run * sin(2 * pi * 2 * t) + .06 * pops,) * 3
        for i, b in enumerate(bulbs): b.default_value = .06 + 3.2 * run * (int(t * 8) % 4 == i) + 2 * exp(-5 * max(0, t - 10)) * (t > 10)
        sp.scale = (1 + .3 * pops,) * 3; sp.rotation_euler = (0, .1 * pops, 0)
        for i, p in enumerate(puffs): u = t - 7.5 - .375 * i; p.hide_render = not 0 < u < 1.2; s_ = (.4 + 1.1 * P(u, 0, .5)) * (1 - P(u, .6, .6)) + .01; p.location = (.55 + .12 * sin(i * 2 + u * 2) * min(1, max(u, 0) * 3) - 2.1 * max(u, 0) ** 1.3, .5, -14.9 + 1.5 * P(u, 0, 1.2)); p.scale = (s_,) * 3
        h = hero(clamp(t, 6, 7.4)); kitty(t, (h['x'], h['z']) if t < 8.8 else (-2, -20), io(t, 6.3, .4), bump(t, 8., .15))
    ev(7.45, 'gulp_in', 0, .5)
    for i in range(12): ev(7.5 + .125 * i, 'tick' if i % 2 else 'tock', -6 if i % 4 else -2, .2, n=i % 4)
    ev(7.45, 'motor', -8, .2, d=1.6)
    for i in range(4): ev(8.75 + .25 * i, 'pop', 0, -.3, n=i)
    ev(10., 'pop_big', 1, -.3); ev(10.02, 'sparkle', -6, -.3); return pose

def homes(K):
    # the xylophone
    bars = []; cols = (CORAL, '#FF8A34', SUN, '#7BCB4B', GREEN, TEAL, SKY, '#4F74F0', LILAC, '#D472D8', PINK, CORAL); W = mat(WOOD, .5)
    for j, (x, z) in enumerate(BARS):
        e = K.empty((x, 0, z)); mb = mat(cols[j], .22, emit=.03, coat=.8, name=f'bar{j}'); K.box((1.24 - .015 * j, .95, .24), .1, mb, parent=e)
        for y in (-.3, .3): K.ball(.07, mat(CREAM, .3, .6), (-.43, y, .12), e, (1, 1, .5), sub=(12, 8)); K.ball(.07, mat(CREAM, .3, .6), (.43, y, .12), e, (1, 1, .5), sub=(12, 8))
        K.cyl(.1, 2.4, W, (x, 1.5, z - .1), rot=(pi / 2, 0, 0)); B.add(e); bars.append((e, glow(mb), z))
    C4 = [mat(c, .22, .35) for c in (CORAL, GREEN, SUN, SKY)]; tints = [((mat(a, .22, .45), mat(b, .28, .3))) for a, b in (('#FF4B3A', '#FF8B7A'), ('#17A356', '#6FD79A'), ('#FF8A00', '#FFC04D'), ('#1E8CF0', '#7CC4FF'))]
    minis = [Coin(K, MR, tints[i]) for i in range(4)]; plan = []
    for i in range(4):
        n = 3 * (i + 1); t0 = 8.75 + .25 * i; pts = [SPOUT] + [(BARS[j][0], bz(j, MR)) for j in range(n)] + [HOMES[i]]; plan.append((t0, pts))
        for j in range(n): ev(t0 + .5 * (j + 1), 'note', -5, BARS[j][0] / 5, n=j)
    for j in range(12): ev(10.5 + .5 * j, 'note', -1, BARS[j][0] / 5, n=j, hero=1)
    # rent: a house whose roof flips open
    h = K.empty((3.75, .1, -25.35)); K.box((2.3, 1.9, 1.9), .12, mat(CREAM, .5), parent=h); K.box((2.7, 2.2, .2), .08, mat(TEAL, .4), (0, 0, -1.02), h); wm = mat('#FFC94D', .4, emit=.05, name='win')
    for x in (-.62, .62): K.slab(.56, .62, .1, .1, mat(WOOD, .5), (x, -.96, .28), h, edge=.02); K.slab(.42, .48, .1, .07, wm, (x, -1.0, .28), h, edge=.01)
    K.slab(.58, .95, .12, .25, mat(CORAL, .4), (0, -.96, -.45), h, edge=.02); K.ball(.05, mat(SUN, .2, .8), (.17, -1.05, -.45), h, sub=(10, 8)); rf = K.empty((1.32, 0, .93), h)
    K.extrude([(-2.78, 0), (.14, 0), (.1, .16), (-1.32, 1.35), (-2.74, .16)], 2.3, mat(CORAL, .4), parent=rf, edge=.07); K.box((.4, .4, .9), .06, mat(WOOD, .5), (-.62, .3, 1.05), rf); B.add(h, rf); wg = glow(wm); sm = [K.ball(.2, mat('#FFFFFF', .9), (0, 0, -24), sub=(20, 12)) for _ in range(5)]; B.add(*sm); B.hideable(*sm)
    # food: a kiondo basket
    b = K.empty((-3.05, .1, -28.9)); B.add(b); K.lathe([(0, -.95), (.85, -.95), (1.0, -.85), (1.28, .8), (1.2, .85), (1.1, .8), (.86, -.7), (0, -.7)], mat('#E8B66B', .75, coat=0), parent=b)
    for i, col in enumerate((CORAL, INK, GREEN, INK, CORAL)): z = -.62 + .32 * i; K.torus(.93 + .172 * (z + .95) + .1, .075, mat(col, .7, coat=0), (0, 0, z), b)
    K.torus(1.24, .1, mat('#B97A3A', .7, coat=0), (0, 0, .84), b); K.tube([(1.2 * cos(a), .25, .8 + 1.15 * sin(a)) for a in [pi * i / 20 for i in range(21)]], .07, mat('#8A4B22', .6), parent=b); veg = []
    def vg(x, y, z): e = K.empty((x, y, z), b); B.add(e); veg.append((e, (x, y, z))); return e
    v = vg(-.62, -.3, .85); K.ball(.42, mat('#F0372B', .2, coat=1), parent=v, sc=(1.05, 1.05, .88)); K.lathe([(.0, .1), (.2, .02), (.06, -.02), (0, 0)], mat('#2F8F3A', .5), (0, 0, .36), v, n=5)
    v = vg(.62, -.25, .95); K.lathe([(0, -.9), (.08, -.8), (.27, .2), (.2, .32), (0, .34)], mat('#FF7A1A', .4), parent=v, rot=(0, .3, 0))
    for i in range(4): K.ball(.16, mat('#38A047', .5), (.12 + .1 * cos(i * 1.6), .1 * sin(i * 1.6), .55), v, (.5, .5, 1.7), (0, .25 * cos(i * 1.6), 0), (12, 8))
    v = vg(.05, .45, .95)
    for i in range(7): a = i * .9; K.ball(.34, mat(('#1F7A3A', '#2F9A4A')[i % 2], .55), (.3 * cos(a), .16 * sin(a), .15 + .1 * (i % 3)), v, (.75, .45, 1.25), (0, .4 * cos(a), 0), (16, 10))
    v = vg(-.05, -.62, .8); K.tube([(.5 * sin(a), 0, .42 - .5 * cos(a)) for a in [lerp(-.9, 1.0, i / 12) for i in range(13)]], .14, mat('#FFD92E', .4), parent=v, rad=[.35, .7, .9, 1, 1, 1, 1, 1, 1, 1, .9, .6, .3])
    # transport: a matatu
    mt = K.empty((3.8, .1, -32.55)); B.add(mt); bd = K.empty(parent=mt); B.add(bd); K.box((3.1, 1.6, 1.6), .3, mat('#FFFFFF', .22, coat=1), (0, 0, .1), bd, seg=8); K.box((3.14, 1.64, .34), .08, mat(SUN, .3), (0, 0, -.22), bd); K.box((3.15, 1.65, .13), .05, mat(CORAL, .3), (0, 0, -.46), bd)
    for i in range(3): K.slab(.66, .58, .1, .13, mat('#17324A', .08, coat=1), (-1.0 + .78 * i, -.79, .42), bd, edge=.02)
    K.slab(.45, .58, .1, .13, mat('#17324A', .08, coat=1), (1.24, -.79, .42), bd, edge=.02); K.box((.12, 1.2, .52), .05, mat('#17324A', .08), (1.52, 0, .42), bd); lm = mat('#FFF1B0', .2, emit=.1, name='head'); K.ball(.15, lm, (1.53, -.5, -.3), bd, sub=(16, 10)); lg = glow(lm)
    K.box((1.7, 1.1, .16), .06, mat(TEAL, .4), (-.3, 0, .98), bd); lid = K.box((.95, .9, .1), .04, mat(CORAL, .3), (0, 0, 1.08), bd); B.add(lid); wh = []
    for x in (-.95, .95): w = K.empty((x, -.72, -.72), mt); K.cyl(.38, .3, mat(INK, .6), parent=w, rot=(pi / 2, 0, 0)); K.cyl(.2, .34, mat(SUN, .25, .5), parent=w, rot=(pi / 2, 0, 0)); K.box((.3, .36, .07), .02, mat(CREAM, .4), parent=w); B.add(w); wh.append(w)
    K.box((4.4, 2.0, .24), .1, mat('#5B6470', .6), (3.9, .1, -33.78))
    for x in (2.6, 5.2): K.tube([(x, .9, -33.85), (x, 2.8, -34.7)], .1, mat(WOOD, .5)); K.tube([(x, .2, -33.85), (x, 2.8, -33.9)], .1, mat(WOOD, .5))
    for i in range(4): K.box((.5, .1, .02), .008, mat(CREAM, .5), (2.4 + i * .95, -.5, -33.655))
    # light: a bulb that takes a token
    bl = K.empty((-3.0, .1, -35.9)); B.add(bl); bg = mat('#FFE070', .04, emit=.0, glass=1., name='glass'); bg.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.1; bg.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (*srgb('#FFDD00'), 1); K.lathe(smooth_prof([(.42, -.6), (.5, -.35), (.95, .25), (1.08, .75), (.95, 1.25), (.6, 1.55), (.5, 1.6)]), bg, parent=bl, n=96, sharp=80); K.torus(.52, .07, mat(SUN, .25, .6), (0, 0, 1.6), bl)
    fm = mat('#FFB53A', .4, emit=.1, name='fil'); K.tube([(-.25, 0, -.4), (-.32, 0, .4), (-.16, 0, .75), (0, 0, .45), (.16, 0, .75), (.32, 0, .4), (.25, 0, -.4)], .045, fm, parent=bl); fg, bgw = glow(fm), glow(bg)
    rays = []
    for i in range(7): a = lerp(-1.9, 1.9, i / 6); e = K.empty((-3.0 + 1.5 * sin(a), -.1, -35.3 + 1.5 * cos(a)), rot=(0, a, 0)); K.box((.12, .12, .5), .058, mat('#FFC21A', .4, emit=.55), (0, 0, .3), e); B.add(e); rays.append(e)
    for i in range(4): K.torus(.46, .085, mat('#B8C2C8', .25, .9), (0, 0, -.72 - .16 * i), bl)
    K.cyl(.42, .7, mat('#8D989F', .3, .9), (0, 0, -.98), bl); K.box((1.8, 1.4, .35), .14, mat(LILAC, .35), (-3.0, .1, -37.35)); lamp = bpy.data.lights.new('bulb', 'POINT'); lamp.color = (1, .72, .35); lamp.shadow_soft_size = .7; lo = bpy.data.objects.new('bulb', lamp); bpy.context.scene.collection.objects.link(lo); lo.parent = K.root; lo.location = (-3.0, -1.6, -35.0); B.vals.append((lamp, 'energy', lamp, 'energy'))
    kitty = cat(K, (-2.55, 1.35, -23.2), '#8D8D97'); k2 = cat(K, (4.35, 1.3, -28.55), '#F28C28')
    LAND = [10.75, 12.5, 14.25, 16.]
    def pose(t):
        for j, (e, gm, z) in enumerate(bars):
            hits = [x for x in [9.25 + .25 * i + .5 * j for i in range(4) if j < 3 * (i + 1)] + [10.5 + .5 * j]]; e.location.z = z - sum(.10 * ring(t, x, 5, 9) for x in hits); e.rotation_euler = (0, .05 * sum(ring(t, x, 6, 8) for x in hits), 0); gm.default_value = .03 + sum(1.1 * exp(-7 * (t - x)) for x in hits if t >= x)
        for i, (co, (t0, pts)) in enumerate(zip(minis, plan)):
            n = len(pts) - 1; j = min(n - 1, int(max(0, t - t0) / .5)); vis = t0 <= t < LAND[i] + .02 or (i == 1 and t >= LAND[1])
            if t < LAND[i]: x, z = hop(pts[j], pts[j + 1], max(t, t0), t0 + .5 * j, .5); u = (max(t, t0) - t0) / .5 - j
            else: x, z = HOMES[i]; u = 1
            s = 1 if pts[j + 1][0] > pts[j][0] else -1; last = j == n - 1; kw = dict(look=(s * .8, -.4), sq=.22 * exp(-u * 9) * cos(u * 16) * (j > 0), oh=.8 * last * (t < LAND[i]), wide=.4 * last, blink=bump(t, t0 + 1.2, .14))
            if i == 1 and t >= LAND[1]: z = HOMES[1][1] - .45 * io(t, LAND[1], .12) + .25 * bump(t, LAND[1] + .1, .3) - .15; kw = dict(look=(.5, .8), sq=.15 * ring(t, LAND[1] + .1, 4, 7), blink=bump(t, 13.4, .16))
            co.pose(x, z, (x - pts[0][0]) / MR * .8, vis=vis, **kw)
        L = LAND[0]; o = io(t, L - .55, .25) * (1 - P(t, L + .06, .1) ** 2); rf.rotation_euler = (0, 1.75 * o + .10 * ring(t, L + .16, 7, 9), 0); q = .06 * ring(t, L + .02, 5, 7) + .05 * ring(t, L + .16, 6, 8); h.scale = (1 + q, 1, 1 - q); wg.default_value = .05 + 3.2 * io(t, L + .3, .08) - 1.4 * bump(t, L + .4, .1)
        for i, p in enumerate(sm): u = t - L - .4 - .28 * i; p.hide_render = not 0 < u < 1.3; s_ = (.35 + 1.0 * P(u, 0, .5)) * (1 - P(u, .7, .6)) + .01; p.location = (4.45 + .2 * sin(3 * u + i), .4, -22.95 + 1.7 * u); p.scale = (s_,) * 3
        L = LAND[1]; q = .09 * ring(t, L + .1, 4.5, 6); b.scale = (1 + q, 1 + q, 1 - q)
        for i, (e, l) in enumerate(veg): u = clamp(t - L - .1 - .03 * i, 0, .62); e.location = (l[0], l[1], l[2] + (6.4 + .6 * (i % 2)) * u * (1 - u / .62) * .72); e.rotation_euler = (0, 2 * pi * (u / .62) * (1 if i % 2 else -1), 0)
        L = LAND[2]; o = io(t, L - .45, .2) * (1 - P(t, L + .08, .1)); lid.rotation_euler = (0, 0, 0); lid.location = (-.9 * o - .28 * 0, 0, 1.08 + .12 * o); q = .08 * ring(t, L + .03, 4.5, 6) + .07 * (ring(t, L + .25, 6, 9) + ring(t, L + .5, 6, 9)); bd.scale = (1 + q * .5, 1, 1 - q); bd.location = (0, 0, .03 * sin(t * 40) * io(t, L + .2, .1)); g = max(0, t - L - .75); dx = 7.5 * g * g - .25 * bump(t, L + .5, .35); mt.location = (3.8 + dx, .1, -32.55); mt.rotation_euler = (0, -.10 * bump(t, L + .72, .5), 0); lg.default_value = .1 + 5 * (bump(t, L + .22, .2) + bump(t, L + .47, .25))
        for w in wh: w.rotation_euler = (0, dx / .38, 0)
        L = LAND[3]; on = io(t, L + .16, .05) * (1 - .8 * bump(t, L + .24, .08)); fg.default_value = .1 + 26 * on; bgw.default_value = .5 * on; lamp.energy = 420 * on; [setattr(e, 'scale', (max(.001, k_),) * 3) for i, e in enumerate(rays) for k_ in [back(P(t, L + .16 + .02 * i, .22), 3) * (1 + .12 * sin(t * 9 + i * 2))]]; q = .07 * ring(t, L, 5, 6); bl.scale = (1 + q, 1 + q, 1 - q)
        w = hero(clamp(t, 10, 16)); kitty(t, (w['x'], w['z']), io(t, 9.6, .4) * (1 - io(t, 13.6, .4)), bump(t, 11.3, .15)); k2(t, (w['x'], w['z']), io(t, 12.2, .4), bump(t, 13.2, .15))
    ev(10.20, 'creak', -9, .6, d=.25); ev(10.75, 'thud_in', 0, .6); ev(10.87, 'door', 0, .6); ev(11.05, 'dingdong', -4, .6); ev(12.50, 'basket', 0, -.6); ev(13.17, 'veg', -5, -.6); ev(14.25, 'thud_in', 0, .6); ev(14.47, 'horn', -1, .6); ev(15.00, 'engine', -3, .7, d=1.0); ev(16.00, 'plug', 0, -.6); ev(16.16, 'zap', -3, -.6); ev(16.21, 'bulb', -2, -.6); return pose

def loop(K):
    n = len(RAIL); N = []
    for i in range(n): a, b = RAIL[max(0, i - 1)], RAIL[min(n - 1, i + 1)]; dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz) or 1; N.append((dz / l, -dx / l))
    off = lambda i: (0 if i <= NRUN else .0); yy = lambda i: lerp(-.30, .30, 0) + 0
    for s in (-1, 1): K.tube([(RAIL[i][0] + N[i][0] * (R + .09), s * .2, RAIL[i][1] + N[i][1] * (R + .09)) for i in range(n)], .085, mat(CORAL if s < 0 else SUN, .22, .3), smooth=True)
    for i in list(range(4, n - 2, 9)): x, z = RAIL[i][0] + N[i][0] * (R + .12), RAIL[i][1] + N[i][1] * (R + .12); K.tube([(x, -.24, z), (x + N[i][0] * .06, 0, z + N[i][1] * .06), (x, .24, z)], .05, mat(CREAM, .35))
    for x, z in ((LC[0], LC[1] + 2.1), (LC[0] + 2.1, LC[1]), (LC[0] - 2.1, LC[1]), (.2, -37.3), (5.6, -38.45)): K.tube([(x, .2, z), (x, 2.8, z)], .1, mat(WOOD, .5))
    st = [K.extrude([((.34 if i % 2 else .15) * sin(pi * i / 5), (.34 if i % 2 else .15) * cos(pi * i / 5)) for i in range(10)], .12, mat(SUN, .3, .4), (LC[0], 1.0, LC[1])) for _ in range(5)]; B.add(*st)
    def pose(t):
        for i, s in enumerate(st): a = 2 * pi * i / 5 + t * .5; k = back(P(t, 17.35 + .06 * i, .35)); s.location = (LC[0] + .95 * k * sin(a), 1.2, LC[1] + .95 * k * cos(a)); s.scale = (max(.001, k),) * 3; s.rotation_euler = (0, t * 1.2 + i, 0)
    ev(16.5, 'rail', 2, 0, d=1.75); ev(17.3, 'loop', 1, .4, d=.6); ev(18.25, 'launch', 0, .5); ev(18.3, 'slowmo', -2, .6, d=1.2); ev(19.0, 'heart', -4, .5); ev(19.35, 'heart', -4, .5); return pose

def savings(K):
    x, z = JAR; K.box((3.6, 2.4, .32), .12, mat(WOOD, .45), (x - .05, .2, z - .18)); K.box((3.4, .16, .62), .07, mat(GREEN, .35), (x - .05, -.98, z - .62)); K.text('SAVINGS', .44, mat(CREAM, .4), (x - .05, -1.09, z - .62), d=.03)
    j = K.empty((x, .1, z)); B.add(j); g = mat('#F2FFFB', .02, glass=1., name='jar'); g.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.12
    K.lathe([(0, 0)] + smooth_prof([(1.3, .0), (1.47, .1), (1.52, .4), (1.52, 2.4), (1.42, 2.75), (1.27, 3.0), (1.25, 3.2), (1.31, 3.28), (1.24, 3.33), (1.17, 3.25), (1.18, 3.0), (1.33, 2.7), (1.43, 2.35), (1.43, .4), (1.38, .2), (1.2, .12)]) + [(0, .12)], g, parent=j, n=96, sharp=80); K.torus(1.29, .09, mat(GREEN, .3), (0, 0, 3.05), j)
    rnd = random.Random(4); gd = GOLD(); heap = K.empty(parent=j); B.add(heap); base = coin_mesh(K, .46, gd, heap, d=.13); base.location = (0, 0, .25); base.rotation_euler = (pi / 2, 0, 0)
    def dup(o, par): q = o.copy(); bpy.context.scene.collection.objects.link(q); q.parent = par; [dup(c, q) for c in o.children]; return q
    for lay in range(11):
        for i in range(7): a = i * 2 * pi / 6 + lay * .7; r = .86 if i < 6 else 0; q = dup(base, heap); q.location = (r * cos(a) + rnd.uniform(-.07, .07), r * sin(a) + rnd.uniform(-.07, .07), .27 + lay * .165 + rnd.uniform(-.03, .03)); q.rotation_euler = (pi / 2 + rnd.uniform(-.38, .38), rnd.uniform(0, 6), rnd.uniform(0, 6))
    tr = K.empty((.28, .15, 2.0), j); B.add(tr); n = 26; tk = [(.42 * sin(2.1 * u) - .1 * u, .12 * sin(3 * u), 6.3 * u) for u in [i / n for i in range(n + 1)]]; bark = mat('#9A5B2C', .6); K.tube(tk, .2, bark, parent=tr, rad=[1.15 - .75 * i / n for i in range(n + 1)]); br = []
    LV = [(a, b, c + 1.35, d) for a, b, c, d in [(-1.55, .1, 4.35, .92), (1.5, .2, 4.45, .95), (0, .5, 5.75, 1.15), (-.85, -.15, 5.25, .95), (.95, -.1, 5.4, .95), (.05, -.45, 4.75, .95), (-1.9, .35, 5.05, .7), (1.75, .3, 5.3, .72)]]; leaf = []
    for i, (a, b, c, r) in enumerate(LV):
        e = K.empty((a, b, c), tr); mm = mat(('#2FB45A', '#1E9E52', '#4CC76E')[i % 3], .55, coat=.1); K.ball(r, mm, parent=e, sub=(32, 20)); B.add(e); leaf.append(e); rr = random.Random(i)
        for q in range(7): f, h = rr.uniform(0, 2 * pi), rr.uniform(-.5, .9); K.ball(r * rr.uniform(.36, .5), mm, (r * .74 * cos(f) * cos(h), r * .74 * sin(f) * cos(h), r * .74 * sin(h)), e, sub=(20, 12))
    for a, b, c in ((-1.4, .1, 5.5), (1.4, .2, 5.6)): e = K.empty((.22, .05, 4.2), tr); K.tube([(0, 0, 0), ((a - .22) * .5, b * .5, .35), (a - .22, b, c - 4.2)], .1, bark, parent=e, rad=[1, .8, .5]); B.add(e); br.append(e)
    FR = [(a, b, c + 1.35) for a, b, c in [(-1.9, -.65, 4.15), (-.95, -1.05, 4.9), (.15, -1.35, 5.35), (.9, -1.05, 4.6), (-.25, -1.2, 4.2), (1.4, -.8, 5.5)]]; fr = []
    for i, p in enumerate(FR): e = K.empty(p, tr); q = dup(base, e); q.location = (0, 0, 0); q.rotation_euler = (0, i, 0); B.add(e); fr.append(e)
    new = Coin(K, R, gd); stalk = K.empty((DROP[0], .0, DROP[1] + R)); K.tube([(-.5, .4, 1.0), (-.2, .2, .8), (-.03, 0, .45), (0, 0, 0)], .07, bark, parent=stalk); K.ball(.2, mat('#4CC76E', .5), (.18, 0, .32), stalk, (1.4, .4, .6), (0, -.5, 0), (16, 10)); B.add(stalk); kitty = cat(K, (6.35, 1.2, z + .62), '#2B2A33'); boing = [K.ball(.05, gd[1], sub=(8, 6)) for _ in range(14)]; B.add(*boing); B.hideable(*boing)
    def pose(t):
        q = .05 * ring(t, 19.8, 5, 6) + .03 * ring(t, 20.5, 4, 5); j.scale = (1 + q, 1 + q, 1 - q); heap.location = (0, 0, .05 * bump(t, 19.8, .25)); gk = back(P(t, 20.25, 1.15), 1.1); tr.scale = (max(.001, gk ** .7 if gk > 0 else 0),) * 2 + (max(.001, gk),); tr.rotation_euler = (0, .03 * sin(2 * pi * (t - 20) / 4) * P(t, 20.5, 1) * (1 - io(t, 23, .9)) + .05 * ring(t, 23.58, 2.4, 2.2), 0)
        for i, e in enumerate(leaf): e.scale = (max(.001, back(P(t, 20.95 + .09 * i, .5), 2.4)),) * 3; k = ss(P(t, 20.95 + .09 * i, .4)); e.location = (lerp(.1, LV[i][0], k), LV[i][1], lerp(5.2, LV[i][2], k))
        for i, e in enumerate(br): e.scale = (max(.001, io(t, 20.8 + .1 * i, .5)),) * 3
        for i, e in enumerate(fr): e.scale = (max(.001, back(P(t, 21.75 + .25 * i, .32), 3)),) * 3; e.rotation_euler = (0, .35 * ring(t, 21.8 + .25 * i, 2.4, 3) + .12 * ring(t, 23.58, 3, 2), .5 * ring(t, 21.8 + .25 * i, 2, 3))
        stalk.scale = (max(.001, back(P(t, 22.2, .4))),) * 3; stalk.rotation_euler = (0, .25 * ring(t, 23.58, 3.5, 4), 0); u = t + .42 - T; s_ = back(P(t, 22.75, .4), 2.6); drop = 12 * u * u if u > 0 else 0
        wob = .16 * sin(2 * pi * 4 * t) * bump(t, 23.2, .42); new.pose(DROP[0] + wob * .4, DROP[1] - drop, 0, vis=22.75 < t < T - 1e-6, scale=max(.01, s_), look=(0, -1 if t > 23.3 else .2), wide=.7 * io(t, 23.3, .15), oh=.8 * io(t, 23.4, .15), sq=-.10 * io(t, 23.7, .3), sleep=1 - io(t, 23.05, .12), tilt=wob, blink=bump(t, 23.22, .12))
        for i, p in enumerate(boing): r = random.Random(i); u = t - 19.76; p.hide_render = not 0 < u < .8; p.location = (8.2 + r.uniform(-1.2, 1.2) * u * 1.6, -.2 - u * r.uniform(0, 1.5), -41.2 + r.uniform(2.5, 6) * u - 10 * u * u)
        w = hero(clamp(t, 16, 21)); kitty(t, (w['x'], w['z']) if t < 20.4 else (10, -38), 1 - .5 * bump(t, 19.72, .6), max(bump(t, 21.4, .15), bump(t, 18.9, .15)))
    ev(19.75, 'jar', 1, .1); ev(20.25, 'grow', -2, .1, d=1.2)
    for i in range(8): ev(20.98 + .09 * i, 'leaf', -9, .1, n=i)
    for i in range(6): ev(21.8 + .25 * i, 'fruit', -2, -.2 + .08 * i, n=i)
    ev(22.8, 'fruit_big', 0, .4) if 0 else None; ev(23.08, 'blink', -6, .4); ev(23.25, 'shiver', -7, .4, d=.35); ev(23.58, 'snap', 0, .4); ev(23.62, 'whistle', -4, .3, d=.85); return pose

# ---------------------------------------------------------------- wall, light, camera
def wall():
    me = bpy.data.meshes.new('wall'); me.from_pydata([(-60, 2.9, 80), (90, 2.9, 80), (90, 2.9, -140), (-60, 2.9, -140)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('wall', me); bpy.context.scene.collection.objects.link(o)
    m = bpy.data.materials.new('wall'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Position'], sep.inputs[0])
    d = nt.nodes.new('ShaderNodeMath'); d.operation = 'MULTIPLY'; d.inputs[1].default_value = -1 / H; nt.links.new(sep.outputs['Z'], d.inputs[0]); f = nt.nodes.new('ShaderNodeMath'); f.operation = 'FRACT'; nt.links.new(d.outputs[0], f.inputs[0]); r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(f.outputs[0], r.inputs[0])
    st = [(0, '#8FD8C4'), (.13, '#8FD8C4'), (.21, '#FFC7A6'), (.30, '#FFC2A0'), (.38, '#FFE08A'), (.46, '#FFE08A'), (.60, '#9ED6FA'), (.70, '#A9CDFB'), (.80, '#D3C0FA'), (.88, '#FFC9DA'), (1, '#8FD8C4')]; cr = r.color_ramp; cr.interpolation = 'EASE'
    while len(cr.elements) < len(st): cr.elements.new(.5)
    for e, (p, c) in zip(cr.elements, st): e.position = p; e.color = (*srgb(c), 1)
    K = Kit('reliefs')
    nt.links.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85; me.materials.append(m); rd = random.Random(12)
    for i in range(15):                            # soft clouds in the wall's own colour, one set per period
        x, z, q = (-6 + 4 * (i % 4) + rd.uniform(-1, 1), -H * (i + .5) / 15, rd.uniform(.8, 1.35))
        for k in (-1, 0, 1, 2):
            for dx, dz, r_ in ((-1.35, -.1, .75), (-.4, .35, 1.05), (.75, .15, .9), (1.6, -.2, .6)): K.cyl(r_ * q, .5, m, (x + (dx + DX * -(z / H)) * 1 + k * DX + (q - 1) * dx, 2.8 - .04 * dx, z + dz * q - k * H), rot=(pi / 2, 0, 0), e=.16)
CAM = [(0, -.45, -.3, .96), (.5, -.5, -3.0, .92), (1.2, -.5, -4.7, .86), (2.0, -.4, -6.4, .86), (2.8, -.3, -8.9, .86), (3.6, -.85, -10.8, .84), (4.7, -1.45, -11.1, .77), (5.25, -1.4, -11.2, .77), (6.1, .2, -11.8, .86), (6.9, 1.5, -13.6, .92),
       (7.6, 2.0, -16.1, .86), (8.6, 1.2, -17.9, .86), (9.5, .7, -19.6, .88), (10.6, .9, -22.0, .90), (12.5, -.4, -26.3, .90), (14.3, 1.05, -30.4, .90), (15.9, -.2, -33.7, .90), (16.6, .7, -35.4, .92), (17.3, 2.7, -36.7, .84), (18.2, 4.6, -37.3, .80), (18.8, 6.7, -37.6, .64),
       (19.3, 7.7, -39.0, .68), (19.9, 8.2, -41.8, .80), (20.8, 8.5, -40.7, .90), (21.8, 8.6, -39.9, .92), (22.9, 9.1, -39.4, .90), (23.5, 9.9, -40.0, .92)]
def camera(t):
    """a smooth, endless path (periodic cubic through the keys)"""
    n = len(CAM); u = t % T; w = t // T
    def key(i): k = i // n; c = CAM[i % n]; return (c[0] + k * T, c[1] + k * DX, c[2] - k * H, c[3])
    i = max(j for j in range(n) if CAM[j][0] <= u + 1e-9); a, b, c, d = key(i - 1), key(i), key(i + 1), key(i + 2); h = c[0] - b[0]; k = (u - b[0]) / h; out = []
    for q in (1, 2, 3):
        def slope(p0, p1, p2): s0, s1 = (p1[q] - p0[q]) / (p1[0] - p0[0]), (p2[q] - p1[q]) / (p2[0] - p1[0]); h0, h1 = p1[0] - p0[0], p2[0] - p1[0]; return (s0 * h1 + s1 * h0) / (h0 + h1)
        m0, m1 = slope(a, b, c) * h, slope(b, c, d) * h; out.append((2 * k ** 3 - 3 * k * k + 1) * b[q] + (k ** 3 - 2 * k * k + k) * m0 + (3 * k * k - 2 * k ** 3) * c[q] + (k ** 3 - k * k) * m1)
    return out[0] + w * DX, out[1] - w * H, out[2]
def build():
    global EV
    sc = bpy.context.scene; poses = []; roots = []
    for k, name in enumerate(('A', 'B')):          # B repeats the ends of the loop above (first half) or below (second half) the main tower
        K = Kit(name); ps = [f(K) for f in ((phone, hippo, machine, homes, loop, savings) if k == 0 else (phone, hippo, loop, savings))]
        if k == 0: hc = Coin(K, R, GOLD(), True); ps.append(lambda t, hc=hc: hc.pose(**hero(t))); sounds = list(EV)
        else: hc2 = Coin(K, R, GOLD()); ps.append(lambda t, hc=hc2: hc.pose(**(hero(t) if t > 19 else dict(x=0, z=-30, phi=0, vis=False))))
        poses.append(ps); roots.append(K.root)
    EV[:] = sounds; B.add(roots[1]); B.const.add(roots[1]); rig = bpy.data.objects.new('rig', None); sc.collection.objects.link(rig); wall()
    def area(loc, size, e, col, tgt=(0, 0, 0)):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.parent = rig; o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-9, -13, 12), 7, 3000, (1, .95, .87)); area((11, -9, 2), 8, 650, (.85, .93, 1)); area((3, -4, 14), 5, 700, (1, .9, .8))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.93, .96, 1, 1); bg.inputs[1].default_value = .62
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); cam.parent = rig; sc.camera = cam; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.lens = 42; cd.dof.use_dof = True; cd.dof.aperture_fstop = .9 if 0 else 1.4; B.add(rig, cam); B.vals.append((cd, 'dof.focus_distance', cd.dof, 'focus_distance'))
    D = 29.
    def pose(t):
        t = t % T if t >= T else t; tb = t + T if t < T / 2 else t - T; s = -1 if t < T / 2 else 1; roots[1].location = (s * DX, 0, -s * H)
        for p in poses[0]: p(t)
        for p in poses[1]: p(tb)
        x, z, d = camera(t); rig.location = (x, 0, z); shake = .10 * ring(t, 5.0, 9, 8) + .05 * ring(t, 19.78, 8, 8) + .04 * ring(t, 7.45, 9, 8); sway = sin(2 * pi * t / 12); roll = -.16 * bump(t, 16.75, 1.5) * ss(P(t, 16.75, .4)) + .10 * bump(t, 18.2, 1.5)
        cam.location = (1.6 * sway + shake, -D * d, 1.5 + .5 * sin(2 * pi * t / 8) + shake * .6); cam.rotation_euler = ((Vector((0, 0, -.1)) - cam.location).to_track_quat('-Z', 'Y') @ Quaternion((0, 0, 1), roll)).to_euler(); cd.dof.focus_distance = D * d
    return pose
