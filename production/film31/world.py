"""31 Days: builds pack.bin (what exists) and shots.bin (what happens, frame by frame). usage: python3 world.py <workdir> [--spp n]"""
import sys, os, struct, numpy as np
from math import sin, cos, pi, radians, exp, sqrt, asin, tan, atan
from PIL import Image; import geo
from geo import UP, POS, DIR, N, PHONE, COIN, CENTER
W = sys.argv[1]; SPP = int(sys.argv[sys.argv.index('--spp') + 1]) if '--spp' in sys.argv else 10; FPS = 24
V = lambda *a: np.array(a, float); unit = lambda a: a / (np.linalg.norm(a) + 1e-12)
cl = lambda x, a=0., b=1.: max(a, min(b, x)); mix = lambda a, b, k: a + (b - a) * k
ss = lambda x: (lambda k: k * k * (3 - 2 * k))(cl(x)); s5 = lambda x: (lambda k: k ** 3 * (k * (6 * k - 15) + 10))(cl(x)); prog = lambda f, a, b: cl((f - a) / (b - a))
# ------------------------------------------------ meshes
MESH, MAPS, MATS, MI, TI, AI = [], [], [], {}, {}, {}
def mesh(name, p, n, uv, idx): MI[name] = len(MESH); MESH.append((np.c_[p, n, uv].astype('<f4'), np.asarray(idx, '<u4').ravel())); return MI[name]
def grid_idx(a, b, wrap=False):
    i = np.arange(a - 1)[:, None]; j = np.arange(b if wrap else b - 1)[None]; k = (j + 1) % b if wrap else j + 1
    return np.stack([i * b + j, (i + 1) * b + j, (i + 1) * b + k, i * b + j, (i + 1) * b + k, i * b + k], -1).reshape(-1, 3)
def fix(p, n, idx):
    """make every triangle wind the way its normals point"""
    idx = np.array(idx); t = p[idx]; g = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); bad = (g * n[idx].mean(1)).sum(1) < 0; idx[bad] = idx[bad][:, ::-1]; return idx
def rbox(sz, r, seg=5, y0=False, uvf=None):
    P, Nn, U, I, b = [], [], [], [], 0; h = np.array(sz) / 2; r = min(r, h.min() * .98); a = np.linspace(-pi / 4, pi / 4, 2 * 1 * seg + 1)
    for ax in range(3):
        for sg in (-1, 1):
            u, v = (ax + 1) % 3, (ax + 2) % 3; e = np.tan(np.linspace(0, pi / 4, seg + 1)); t = lambda H: np.r_[-(H - r) - r * e[::-1], (H - r) + r * e]; A, B = np.meshgrid(t(h[u]), t(h[v]), indexing='ij'); q = np.zeros(A.shape + (3,)); q[..., ax] = sg * h[ax]; q[..., u] = A; q[..., v] = B
            c = np.clip(q, -(h - r), h - r); d = q - c; d /= np.linalg.norm(d, axis=-1)[..., None]; p = c + r * d; k = p.reshape(-1, 3); m = d.reshape(-1, 3); P.append(k); Nn.append(m); U.append(uvf(ax, sg, k) if uvf else k[:, [u, v]]); I.append(grid_idx(len(A), A.shape[1]) + b); b += len(k)
    P, Nn, U, I = map(np.concatenate, (P, Nn, U, I)); I = fix(P, Nn, I); return P + (V(0, h[1], 0) if y0 else 0), Nn, U, I
def dom_uv(ax, sg, k):
    if ax == 2: return np.c_[.5 + sg * k[:, 0] / geo.W, .5 + k[:, 1] / geo.H]
    return np.c_[.035 + .05 * (k[:, (ax + 1) % 3] + .5), .05 + .9 * (k[:, 1] + .5) if ax == 0 else .05 + .1 * (k[:, 0] + .5)]
mesh('domino', *rbox((geo.W, geo.H, geo.D), .026, 5, True, dom_uv))
def coin(name, R, T, na, nr, relief, reeds):
    from scipy.ndimage import map_coordinates; hm = np.load(f'{W}/tex/coin_h.npy'); th = np.linspace(0, 2 * pi, na, endpoint=False); rin = R * .925; P, Nn, U, I, b = [], [], [], [], 0
    for sg in (1, -1):
        rr = np.r_[0, np.linspace(.002, 1, nr) * rin]; a, q = np.meshgrid(rr, th, indexing='ij'); x, y = a * np.cos(q), a * np.sin(q); u, v = .5 + x / R / 2, .5 + y / R / 2; z = map_coordinates(hm, [(1 - v) * 2047, u * 2047], order=1) * relief if relief else 0 * x; z = z + T / 2 - .0075 * R / .3
        if relief: dr = np.gradient(z, axis=0) / np.maximum(np.gradient(a, axis=0), 1e-9); dq = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * 2 * pi / na) / np.maximum(a, 1e-3); dq[0] = 0; dr[0] = 0; n = np.dstack([-(dr * np.cos(q) - dq * np.sin(q)), -(dr * np.sin(q) + dq * np.cos(q)), np.ones_like(z)]); n /= np.linalg.norm(n, axis=2)[..., None]
        else: n = np.dstack([0 * x, 0 * x, 1 + 0 * x])
        if sg < 0: x = -x; n = n * V(-1, 1, 1)
        P.append(np.dstack([x, y, z * sg]).reshape(-1, 3)); Nn.append((n * V(1, 1, sg)).reshape(-1, 3)); U.append(np.dstack([u, v]).reshape(-1, 2)); I.append(grid_idx(len(rr), na, True) + b); b += a.size
    e = .010 * R / .3; f = .006 * R / .3; prof = [(rin, T / 2 - .0075 * R / .3, -1, .2), (rin + f * .6, T / 2 - .001, -.7, .7), (rin + f * 1.6, T / 2, 0, 1), (R - e, T / 2, 0, 1), (R - e * .3, T / 2 - e * .3, .7, .7), (R, T / 2 - e, 1, 0)]; prof += [(r, -z, nr_, -nz) for r, z, nr_, nz in prof[::-1]]
    pr = np.array(prof); ra = np.repeat(pr[:, :1], na, 1); rd = np.zeros_like(ra)
    if reeds: rd[5:7] = -.0035 * R / .3 * (.5 + .5 * np.cos(reeds * th)) ** 2
    ra = ra + rd; P.append(np.dstack([ra * np.cos(th), ra * np.sin(th), np.repeat(pr[:, 1:2], na, 1)]).reshape(-1, 3)); tw = np.zeros_like(ra)
    if reeds: tw[5:7] = .55 * np.sin(reeds * th) * (.5 + .5 * np.cos(reeds * th))
    n = np.dstack([pr[:, 2:3] * np.cos(th) + tw * np.sin(th), pr[:, 2:3] * np.sin(th) - tw * np.cos(th), np.repeat(pr[:, 3:4], na, 1)]); n /= np.linalg.norm(n, axis=2)[..., None]; Nn.append(n.reshape(-1, 3)); U.append(np.dstack([.5 + .492 * np.cos(th) * np.ones((len(pr), 1)), .5 + .492 * np.sin(th) * np.ones((len(pr), 1))]).reshape(-1, 2)); I.append(grid_idx(len(pr), na, True) + b)
    P, Nn, U, I = map(np.concatenate, (P, Nn, U, I)); mesh(name, P, Nn, U, fix(P, Nn, I))
coin('hero', geo.COIN_R, geo.COIN_T, 900, 300, .0075, 150); coin('coin', geo.TOP_R, geo.TOP_T, 240, 90, .0045, 80)
g = np.linspace(-24, 24, 25); A, B = np.meshgrid(g, g, indexing='ij'); P = np.dstack([A, 0 * A, B]).reshape(-1, 3); Nn = np.tile(UP, (len(P), 1)); mesh('table', P, Nn, np.c_[P[:, 0] / 9 + .13, P[:, 2] / 9 + .41], fix(P, Nn, grid_idx(25, 25)))
def slab(name, w, h, d, r, e, cap_uv=False, only_cap=False):
    """a phone-shaped slab standing on its short side, bottom at y=0, front towards +z"""
    n = 14; pts = np.array([(cx * (w / 2 - r) + r * cos(a0 + pi / 2 * i / n), cy * (h / 2 - r) + r * sin(a0 + pi / 2 * i / n)) for cx, cy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for i in range(n + 1)]); m = len(pts); nn = np.array([(cos(a0 + pi / 2 * i / n), sin(a0 + pi / 2 * i / n)) for a0 in (0, pi / 2, pi, 1.5 * pi) for i in range(n + 1)])
    P, Nn, U, I, b = [], [], [], [], 0
    for sg in ((1,) if only_cap else (1, -1)):
        q = pts - nn * e; P.append(np.r_[[[0, 0, sg * d / 2]], np.c_[q, np.full(m, sg * d / 2)]]); Nn.append(np.tile([0, 0, sg], (m + 1, 1))); I.append(np.array([(0, 1 + i, 1 + (i + 1) % m) for i in range(m)]) + b); b += m + 1
    if not only_cap:
        ang = np.linspace(0, pi / 2, 6); pr = [(-e + e * sin(t), d / 2 - e + e * cos(t), sin(t), cos(t)) for t in ang] + [(-e + e * sin(t), -d / 2 + e - e * cos(t), sin(t), -cos(t)) for t in ang[::-1]]
        P.append(np.concatenate([np.c_[pts + nn * o, np.full(m, z)] for o, z, _, _ in pr])); Nn.append(np.concatenate([np.c_[nn * a, np.full(m, c)] for _, _, a, c in pr])); I.append(grid_idx(len(pr), m, True) + b)
    P, Nn, I = map(np.concatenate, (P, Nn, I)); mesh(name, P + V(0, h / 2, 0), Nn, np.c_[.5 + P[:, 0] / w, .5 + P[:, 1] / h], fix(P, Nn, I))
slab('phone', geo.PH_W, geo.PH_H, geo.PH_D, .19, .035); slab('screen', geo.PH_W - .07, geo.PH_H - .07, .001, .16, 0, only_cap=True); slab('cam', .5, .5, .05, .14, .018)
a = np.linspace(0, pi, 9); b = np.linspace(0, 2 * pi, 16, endpoint=False); A, B = np.meshgrid(a, b, indexing='ij'); P = np.dstack([np.sin(A) * np.cos(B), np.cos(A), np.sin(A) * np.sin(B)]).reshape(-1, 3); mesh('ball', P, P, P[:, :2], fix(P, P, grid_idx(9, 16, True)))
for k, v in np.load(f'{W}/text.npz').items(): v = v.astype(float); mesh('t_' + k, v[:, :3], v[:, 3:6], v[:, 6:8], np.arange(len(v)).reshape(-1, 3))
# ------------------------------------------------ maps and materials
def tex(name):
    if name is None: return 0
    if name not in TI:
        if os.path.exists(f'{W}/tex/{name}.npy') and name != 'city': a = np.load(f'{W}/tex/{name}.npy'); MAPS.append((a.shape[1], a.shape[0], 1, a.tobytes()))
        else: a = np.asarray(Image.open(f'{W}/tex/{name}.png').convert('RGBA')); MAPS.append((a.shape[1], a.shape[0], 0, a.tobytes()))
        TI[name] = len(MAPS)
    return TI[name]
def mat(name, al=(1, 1, 1), ro=1., me=0., coat=0., cro=.08, ior=1.5, a=None, n=None, r=None, e=None, em=(0, 0, 0), ns=1., uv=1., mm=None, vis=1.): AI[name] = len(MATS); MATS.append([*al, ro, me, coat, cro, ior, tex(a), tex(n), tex(r), tex(e), *em, ns, uv, tex(mm), vis] + [0.] * 13)
GREEN = V(.03, 1., .24)
for i in range(N + 1): d = f'dom{i:02d}'; mat(d, coat=.55, cro=.10, a=d, n=d + 'n', r=d + 'r', e=d + 'e', em=GREEN * 1., mm='dom00m' if i == 0 else None, me=1. if i == 0 else 0.); mat(d + '_', coat=.55, cro=.10, a=d, n=d + 'n', r=d + 'r', mm='dom00m' if i == 0 else None, me=1. if i == 0 else 0.)
mat('gold', me=1., a='coin', r='coinr', ns=.6); mat('silver', al=(.78, .86, 1.25), me=1., a='coin', r='coinr'); mat('table', coat=.35, cro=.12, a='wood', r='woodr', n='woodn')
mat('frame', al=(.42, .43, .45), ro=.22, me=1.); mat('back', al=(.012, .016, .015), ro=.32, coat=1., cro=.05); mat('lens', al=(.01, .01, .014), ro=.06, coat=1., cro=.02)
mat('off', al=(.004, .004, .005), ro=.10, coat=1., cro=.03); mat('logo', al=(.004, .004, .005), ro=.10, coat=.7, cro=.03, e='scr_logo', em=(1, 1, 1)); mat('app', al=(.004, .004, .005), ro=.10, coat=.7, cro=.03, e='scr_app', em=(1, 1, 1))
mat('dust', al=(.8, .75, .65), ro=.9); mat('metal', al=(.80, .81, .84), ro=.24, me=1.); mat('goldtext', al=(1., .70, .29), ro=.22, me=1.)
# ------------------------------------------------ things that move
z = np.load(f'{W}/coins.npz'); CP = z['p'].astype(float); HZ = float(z['hz'])
def q2m(q): w, x, y, z_ = q / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z_ * z_), 2 * (x * y + z_ * w), 2 * (x * z_ - y * w)], [2 * (x * y - z_ * w), 1 - 2 * (x * x + z_ * z_), 2 * (y * z_ + x * w)], [2 * (x * z_ + y * w), 2 * (y * z_ - x * w), 1 - 2 * (x * x + y * y)]])
def coin_pose(i, tau):
    x = cl(tau * HZ, 0, len(CP) - 1.001); k = int(x); u = x - k; a, b = CP[k, i], CP[min(k + 1, len(CP) - 1), i]; q = a[3:] * (1 - u) + b[3:] * u * np.sign(a[3:] @ b[3:] + 1e-9); return np.vstack([q2m(q), a[:3] * (1 - u) + b[:3] * u])
def rot(axis, a): x, y, z_ = unit(axis); c, s = cos(a), sin(a); K = np.array([[0, -z_, y], [z_, 0, -x], [-y, x, 0]]); return (np.eye(3) + s * K + (1 - c) * K @ K).T
def frame(x, y, z_, o, sc=1.): return np.vstack([np.array(x) * sc, np.array(y) * sc, np.array(z_) * sc, o])
def last_coin(yaw=.62, wob=0., lift=0.):
    zc = V(cos(yaw), 0, sin(yaw)); x = np.cross(UP, zc); R = rot(x, wob); return frame(x, UP @ R, zc @ R, COIN + UP * lift + (UP @ R - UP) * geo.COIN_R)
def phone(y=0., tilt=0.):
    X = V(1, 0, 0); xw = V(0, 0, -1); R = rot(V(0, 0, 1), tilt); return frame(xw, UP @ R, X @ R, PHONE + UP * y)
def off(M, d): M = M.copy(); M[3] = M[3] + d @ M[:3]; return M
rng = np.random.default_rng(8); MOTE = rng.uniform(-1, 1, (56, 3)) * V(3.2, 1.3, 3.2) + V(0, 1.4, 0) + CENTER; MOTR = rng.uniform(.0018, .005, 56); MOTP = rng.uniform(0, 6.3, (56, 3))
def motes(t, D, c=None):
    for p, r, q in zip(MOTE, MOTR, MOTP): D('ball', 'dust', frame([1, 0, 0], [0, 1, 0], [0, 0, 1], p + .12 * np.sin(q + t * V(.31, .22, .27)) + (0 if c is None else c), r))
# ------------------------------------------------ the shots
def hand(t, a=.006, s=0.): return a * V(sin(1.1 * t + s) + .5 * sin(2.7 * t + 1 + s), .8 * sin(1.4 * t + 2 + s) + .4 * sin(3.1 * t + s), sin(.9 * t + 4 + s))
WARM, COOL = V(1., .66, .36), V(.42, .66, 1.)
def lights(key=1., rim=1., top=1., green=0., k_at=(-3.6, 5.4, 3.2), aim=None, r_at=(3.4, 3.0, -5.6)):
    a = CENTER if aim is None else aim; L = []
    if key: L.append((1, V(*k_at), a, WARM * 9 * key, .7, .7, 17, 34, 1.))
    if rim: L.append((0, V(*r_at), a + UP * .4, COOL * 60 * rim, 2.6, 1.2, 1., 0, 0))
    if top: L.append((0, CENTER + V(0, 5.5, 0), CENTER, V(.9, .85, 1.) * 14 * top, 3.2, .5, 1., 0, 0))
    if green: L.append((0, PHONE + V(.09, 1.45, 0), PHONE + V(2, 1.2, 0), GREEN * green, 1.2, 2.5, 0., 0, 0))
    return L
SHOTS = []; AUTO = {}; CUR = ['']; TAU = {}; NOW = [0]
def shot(f0, f1, name):
    def reg(fn): SHOTS.append((f0, f1, name, fn)); return fn
    return reg
def base(D, tau, last=None, glow=None, hide=(), coins=True, saved=False, table=True, chide=()):
    TAU.setdefault(NOW[0], float(tau)); hide = tuple(hide) + AUTO.get(CUR[0], ()); chide = tuple(chide) + AUTO.get(CUR[0], ())
    if table: D('table', 'table', frame([1, 0, 0], [0, 1, 0], [0, 0, 1], V(0, 0, 0)))
    th = geo.lean(tau, last)
    for i in range(N):
        if i in hide: continue
        gl = glow[i] if glow is not None else 0.; D('domino', ('dom31' if saved and i == 30 else f'dom{i:02d}') + ('' if gl > .004 else '_'), geo.domino_pose(i, th[i]), gl)
        if coins and i < 30 and i not in chide: D('coin', 'gold' if i % 3 else 'silver', coin_pose(i, tau))
def put_phone(D, scr, glow, y=0., tilt=0.):
    M = phone(y, tilt); D('phone', 'frame', M); D('screen', scr, off(M, V(0, .035, geo.PH_D / 2 + .0015)), glow); B = M.copy(); B[0] *= -1; B[2] *= -1; D('screen', 'back', off(B, V(0, .035, geo.PH_D / 2 + .0015))); D('cam', 'frame', off(B, V(.30, geo.PH_H - .68, geo.PH_D / 2 + .02)))
    for dx, dy in ((.17, .56), (.17, .34), (.42, .45)): D('hero', 'lens', off(B, V(dx + .005, geo.PH_H - .68 + dy - .2, geo.PH_D / 2 + .035)) * np.array([[.32], [.32], [.4], [1.]]))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots.py')).read())
# ------------------------------------------------ writing
def clear_lens():
    # any domino that ever stands within .7 of the lens is taken off the table for that whole shot, with its coin
    for f0, f1, name, fn in SHOTS:
        if name in ('chase', 'shilling'): continue
        bad = set()
        for f in range(0, f1 - f0, 4):
            its = []; r = fn(f, f / FPS, lambda *a: its.append(a)); e = r['eye']
            for i in range(N):
                q = POS[i] - np.asarray(e); q[1] = max(0, q[1] + 1.0) if q[1] + 1.0 < 0 else 0
                if (name != 'track' or i > 20) and e[1] < 1.35 and np.hypot(q[0], q[2]) < (1.15 if name == 'track' else .72): bad.add(i)
        if bad: AUTO[name] = tuple(bad); print('lens cleared:', name, sorted(bad))
def build(f):
    f0, f1, name, fn = next(s for s in SHOTS if s[0] <= f < s[1]); res = []; NOW[0] = f; CUR[0] = name
    for df in (0., .5):
        its = []; D = lambda me, ma, M, glow=0.: its.append((MI[me], AI[ma], float(glow), np.asarray(M, float)))
        res.append((fn(f - f0 + df, (f - f0 + df) / FPS, D), its))
    (A, I0), (B, I1) = res; assert len(I0) == len(I1), name; I1 = [(m, a0, g, X) for (m, _, g, X), (_, a0, _, _) in zip(I1, I0)]; out = []
    for S_ in (A, B): eye, tgt = map(np.asarray, (S_['eye'], S_['at'])); fw = unit(tgt - eye); fd = float((np.asarray(S_.get('focus', tgt)) - eye) @ fw); out += [*eye, *tgt, S_['fov'], fd, S_.get('lens', .02), S_.get('roll', 0.)]
    L = A['lights']; fog = A.get('fog', .012); w = [struct.pack('<20f', *out), struct.pack('<I6f3f3ffIIIff', A.get('spp', SPP), A.get('exp', 1.22 if f < 896 else 1.1), A.get('env', 1.), radians(A.get('rot', 0.)), fog, .55, 14., 0, 0, 0, 0, 0, 0, f / FPS, len(L), len(I0), A.get('stock', 0), A.get('bloom', 1.), A.get('vig', .22))]
    for k, c, aim, flux, wd, hg, p, q, r in L: w.append(struct.pack('<I14ff', k, *c, *aim, *flux, wd, hg, p, q, r, 0.))
    for (m, a, gl, X), (_, _, _, Y) in zip(I0, I1): w.append(struct.pack('<IIff12f12f', m, a, gl, float(np.abs(X - Y).max() > 1e-6), *X.ravel(), *Y.ravel()))
    return b''.join(w)
if __name__ == '__main__':
    if '--shots' not in sys.argv or not os.path.exists(f'{W}/pack.bin'):
        with open(f'{W}/pack.bin', 'wb') as o:
            o.write(struct.pack('<III', len(MESH), len(MAPS) + 1, len(MATS)))
            for v, i in MESH: o.write(struct.pack('<II', len(v), len(i))); o.write(v.tobytes()); o.write(i.tobytes())
            for w, h, k, b in MAPS: o.write(struct.pack('<IIII', w, h, k, len(b))); o.write(b)
            b = open(f'{W}/tex/city.hdr', 'rb').read(); o.write(struct.pack('<IIII', 1, 1, 2, len(b))); o.write(b)
            for m in MATS: o.write(np.array(m, '<f4').tobytes())
    end = SHOTS[-1][1]; assert all(a[1] == b[0] for a, b in zip(SHOTS, SHOTS[1:])); clear_lens(); fr = [build(f) for f in range(end)]; at = 1 + end; offs = []
    for b in fr: offs.append(at); at += len(b) // 4
    with open(f'{W}/shots.bin.tmp', 'wb') as o: o.write(struct.pack('<I', end)); o.write(np.array(offs, '<u4').tobytes()); [o.write(b) for b in fr]
    os.replace(f'{W}/shots.bin.tmp', f'{W}/shots.bin'); import json; json.dump(dict(shots=[s[:3] for s in SHOTS], tau=TAU), open(f'{W}/time.json', 'w')); print(end, 'frames', round(end / FPS, 2), 's;', len(MESH), 'meshes', len(MAPS), 'maps')
