"""PAYDAY: the 3D set.  A neon street in a Nairobi-like city, the matatu, the coin swarm, the three drains and the golden towers.  Imported by render.py."""
import bpy, bmesh, math, os, numpy as np; from mathutils import Matrix, Vector
T = os.environ['TEX']; FD = '/mnt/skills/examples/canvas-design/canvas-fonts/'; R = np.random.default_rng(21); D = bpy.data
def img(n, data=False):
    im = D.images.get(n + '.png') or D.images.load(f'{T}/{n}.png'); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return im
def mat(name, col=(.5, .5, .5), rough=.5, metal=0., emit=None, k=1., ctex=None, etex=None, rtex=None, htex=None, bump=.1, sample=True, coat=0., spec=.5):
    m = D.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = (*col, 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .04; I['Specular IOR Level'].default_value = spec
    def tx(t, data): q = n.new('ShaderNodeTexImage'); q.image = img(t, data); return q
    if ctex: l.new(tx(ctex, False).outputs[0], I['Base Color'])
    if rtex: l.new(tx(rtex, True).outputs[0], I['Roughness'])
    if etex: l.new(tx(etex, False).outputs[0], I['Emission Color']); I['Emission Strength'].default_value = k
    elif emit: I['Emission Color'].default_value = (*emit, 1); I['Emission Strength'].default_value = k
    if htex: q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = 1; q.inputs['Distance'].default_value = bump; l.new(tx(htex, True).outputs[0], q.inputs['Height']); l.new(q.outputs[0], I['Normal'])
    if not sample: m.cycles.emission_sampling = 'NONE'
    return m
class Quads:                                                                          # many flat quads in one mesh
    def __init__(s): s.v, s.uv, s.mi, s.ms = [], [], [], []
    def q(s, p, uv, m):
        if m not in s.ms: s.ms.append(m)
        s.v += p; s.uv += uv; s.mi.append(s.ms.index(m))
    def box(s, c, h, m, uv=None, bottom=False):
        x, y, z = c; a, b, d = h; P = lambda i, j, k: (x + i * a, y + j * b, z + k * d); f = uv or [(0, 0), (1, 0), (1, 1), (0, 1)]
        s.q([P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], f, m); s.q([P(1, 1, -1), P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1)], f, m); s.q([P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)], f, m); s.q([P(-1, 1, -1), P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1)], f, m); s.q([P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], f, m)
        if bottom: s.q([P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1), P(-1, -1, -1)], f, m)
    def make(s, name, coll=None):
        me = D.meshes.new(name); n = len(s.mi); me.from_pydata(s.v, [], np.arange(n * 4).reshape(-1, 4).tolist()); me.uv_layers.new().data.foreach_set('uv', np.array(s.uv, np.float32).ravel()); [me.materials.append(m) for m in s.ms]; me.polygons.foreach_set('material_index', np.array(s.mi, np.int32)); return add(name, me, coll)
def add(name, data, coll=None): o = D.objects.new(name, data); (coll or bpy.context.scene.collection).objects.link(o); return o
def coll(n): c = D.collections.new(n); bpy.context.scene.collection.children.link(c); return c
def shade(o, ang=None): [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def text(t, font, size, extrude, bevel, m, name=None, c=None, spacing=1.):
    f = D.fonts.get(font) or D.fonts.load(FD + font + '.ttf'); cu = D.curves.new(name or t, 'FONT'); cu.body = t; cu.font = f; cu.size = size; cu.extrude = extrude; cu.bevel_depth = bevel; cu.bevel_resolution = 2; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = spacing; cu.materials.append(m); o = add(name or t, cu, c); o.rotation_euler = (math.pi / 2, 0, 0); return o
def tube(pts, r, m, name='tube', c=None, cyc=False):
    cu = D.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.points.foreach_set('co', np.c_[np.array(pts, float), np.ones(len(pts))].ravel()); s.use_cyclic_u = cyc; cu.materials.append(m); return add(name, cu, c)
def lamp(kind, loc, col, w, size=1., aim=None, c=None, ang=1., blend=.5, name='lamp', shadow=True):
    L = D.lights.new(name, kind); L.color = col; L.energy = w
    if kind == 'AREA': L.size = size
    elif kind == 'SPOT': L.spot_size = ang; L.spot_blend = blend; L.shadow_soft_size = size
    else: L.shadow_soft_size = size
    o = add(name, L, c); o.location = loc
    if aim is not None: o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False; return o
NEON = {'pink': (1., .05, .42), 'cyan': (.02, .65, 1.), 'violet': (.35, .06, 1.), 'amber': (1., .42, .04), 'red': (1., .03, .03), 'green': (.03, 1., .25), 'white': (1., .9, .8)}
def neon(c, k=12., sample=True): n = f'neon_{c}_{k}_{sample}'; return D.materials.get(n) or mat(n, (0, 0, 0), .4, emit=NEON[c], k=k, sample=sample)
# ---------------------------------------------------------------- the city
ROAD, WALL = 7.2, 10.6
def city(y0=-220, y1=430):
    C = coll('city'); Q = Quads(); F = [mat(f'f{i}', ctex=f'f{i}_c', etex=f'f{i}_e', rtex=f'f{i}_r', k=[2.4, 2.2, 2.6, 1.8, 2.4, 2.][i], sample=False) for i in range(6)]; shop = mat('shop', ctex='shop_c', etex='shop_e', k=3.4); roof = mat('roof', (.05, .05, .055), .8); conc = mat('conc', (.16, .15, .15), .7); dark = mat('dark', (.03, .03, .035), .45, .3); sg = [mat(f'sign{i}', (.02, .02, .02), .3, etex=f'sign{i}', k=5.5) for i in range(10)]; bb = [mat(f'bb{i}', (.02, .02, .02), .3, etex=f'bb{i}', k=5.) for i in range(4)]; cols = list(NEON)[:4]
    def tower(x, y, w, d, h, k, detail=True, near=None):
        fb, ff = 3.2, 3.4; ou, ov = R.integers(0, 8) / 8, R.integers(0, 16) / 16; m = F[k]
        for (ax, ay, nx, ny, L) in ((x - w / 2, y - d / 2, 1, 0, w), (x + w / 2, y - d / 2, 0, 1, d), (x + w / 2, y + d / 2, -1, 0, w), (x - w / 2, y + d / 2, 0, -1, d)):
            u1 = round(L / fb) / 8; v1 = round(h / ff) / 16; Q.q([(ax, ay, 0), (ax + nx * L, ay + ny * L, 0), (ax + nx * L, ay + ny * L, h), (ax, ay, h)], [(ou, ov), (ou + u1, ov), (ou + u1, ov + v1), (ou, ov + v1)], m)
        Q.q([(x - w / 2, y - d / 2, h), (x + w / 2, y - d / 2, h), (x + w / 2, y + d / 2, h), (x - w / 2, y + d / 2, h)], [(0, 0)] * 4, roof)
        if not detail: return
        for q in range(int(R.integers(1, 4))): a, b, e = R.uniform(1, 2.6), R.uniform(1, 2.6), R.uniform(.8, 2.4); Q.box((x + R.uniform(-.3, .3) * w, y + R.uniform(-.3, .3) * d, h + e), (a, b, e), conc)
        nf = int(h / ff)
        if k in (0, 2, 4): [Q.box((x, y, ff * i), (w / 2 + .35, d / 2 + .35, .13), conc) for i in range(2, nf + 1)]
        elif k == 1: [Q.box((x + s * w / 2, y - d / 2 + j * 3.2, h / 2 + 2.6), (.3, .12, h / 2 - 2.6), dark) for s in (-1, 1) for j in range(int(d / 3.2) + 1)]
        else: [Q.box((x, y, ff * i), (w / 2 + .18, d / 2 + .18, .22), dark) for i in range(3, nf + 1, 3)]
        Q.box((x, y, h + .5), (w / 2 + .3, d / 2 + .3, .5), conc)
        if near:                                                                      # street side: shops, awnings, blade signs, neon edges
            s = near; fx = x - s * w / 2; j = R.integers(0, 8); n = max(1, round(d / 6)); u = (j / 8, (j + n) / 8); P = [(fx - s * .12, y - s * -d / 2, 0), (fx - s * .12, y - s * d / 2, 0), (fx - s * .12, y - s * d / 2, 5.2), (fx - s * .12, y - s * -d / 2, 5.2)]; Q.q(P, [(u[0], 0), (u[1], 0), (u[1], 1), (u[0], 1)], shop); Q.box((fx - s * .7, y, 5.45), (.7, d / 2, .1), dark)
            if R.random() < .85: i = R.integers(0, 10); hh = R.uniform(3.2, 5.2); z = R.uniform(11, 17); yy = y + R.uniform(-.35, .35) * d; Q.box((fx - s * (hh / 4 + .25), yy, z), (hh / 4, .16, hh), sg[i])
            if R.random() < .4: i = R.integers(0, 10); Q.box((fx - s * 1.0, y + R.uniform(-.4, .4) * d, R.uniform(26, 34)), (.95, .15, 3.8), sg[i])
            if R.random() < .4: i = R.integers(0, 4); z = R.uniform(9, 13); a = 5.2; Q.q([(fx - s * .4, y + s * a, z - 2), (fx - s * .4, y - s * a, z - 2), (fx - s * .4, y - s * a, z + 2), (fx - s * .4, y + s * a, z + 2)], [(0, 0), (1, 0), (1, 1), (0, 1)], bb[i])
            if R.random() < .62: c = neon(cols[R.integers(4)], 7.); [Q.box((fx - s * .1, y + e * (d / 2 - .1), h / 2 + 3), (.09, .09, h / 2 - 3), c) for e in ((-1, 1) if R.random() < .5 else (1,))]; Q.box((fx - s * .15, y, h + .9), (.09, d / 2, .09), c)
    for s in (-1, 1):
        y = y0
        while y < y1: d = R.choice([12.8, 16., 19.2, 22.4]); w = R.uniform(14, 20); h = 3.4 * R.integers(8, 21) if R.random() < .75 else 3.4 * R.integers(22, 30); tower(s * (WALL + w / 2), y + d / 2, w, d - .25, h, int(R.integers(6)), near=s); y += d + (7. if R.random() < .14 else 0)
    for _ in range(170):                                                              # the skyline behind
        s = R.choice([-1, 1]); x = s * (R.uniform(42, 230)); y = R.uniform(y0 - 80, y1 + 230); w = R.uniform(14, 30); tower(x, y, w, w * R.uniform(.7, 1.3), 3.4 * R.integers(8, 34), int(R.integers(6)), detail=False)
    for _ in range(46): x = R.uniform(-60, 60); y = R.choice([R.uniform(y1 + 40, y1 + 260), R.uniform(y0 - 260, y0 - 40)]); w = R.uniform(14, 28); tower(x, y, w, w, 3.4 * R.integers(10, 38), int(R.integers(6)), detail=False)
    # the round tower with its saucer, at the end of the street
    kx, ky = -20, y1 + 24; nseg = 28; rib = mat('rib', (.30, .22, .17), .6)
    for i in range(nseg):
        a, b = 2 * math.pi * i / nseg, 2 * math.pi * (i + 1) / nseg; r = 12; Q.q([(kx + r * math.cos(a), ky + r * math.sin(a), 0), (kx + r * math.cos(b), ky + r * math.sin(b), 0), (kx + r * math.cos(b), ky + r * math.sin(b), 104), (kx + r * math.cos(a), ky + r * math.sin(a), 104)], [(i / 8, 0), ((i + 1) / 8, 0), ((i + 1) / 8, 1.9), (i / 8, 1.9)], F[0]); Q.box((kx + 12.2 * math.cos(a), ky + 12.2 * math.sin(a), 52), (.4, .4, 52), rib)
        for (ra, za), (rb, zb), m in (((12, 104), (19, 109), rib), ((19, 109), (19, 113), neon('amber', 5.)), ((19, 113), (6, 118), rib)): Q.q([(kx + ra * math.cos(a), ky + ra * math.sin(a), za), (kx + ra * math.cos(b), ky + ra * math.sin(b), za), (kx + rb * math.cos(b), ky + rb * math.sin(b), zb), (kx + rb * math.cos(a), ky + rb * math.sin(a), zb)], [(0, 0)] * 4, m)
    Q.box((kx, ky, 126), (.3, .3, 9), neon('red', 6.)); Q.make('buildings', C)
    G = Quads(); GM = Quads(); road = mat('road', ctex='road_c', rtex='road_r', htex='road_h', bump=.012, spec=.6); pav = mat('pav', (.10, .10, .105), .35)
    n = 28.
    y = y0 - 200
    while y < y1 + 200:
        g_ = GM if 195 < y < 279 else G; g_.q([(-ROAD, y, 0), (ROAD, y, 0), (ROAD, y + n, 0), (-ROAD, y + n, 0)], [(0, 0), (1, 0), (1, 1), (0, 1)], road); [g_.box((s * (ROAD + 1.9), y + n / 2, .02), (1.9, n / 2, .14), pav) for s in (-1, 1)]; y += n
    for a, b, c_, d in ((-400, y0 - 400, -11, y1 + 400), (11, y0 - 400, 400, y1 + 400), (-11, y0 - 400, 11, 196), (-11, 280, 11, y1 + 400)): G.q([(a, b, -.05), (c_, b, -.05), (c_, d, -.05), (a, d, -.05)], [(0, 0)] * 4, dark)
    G.make('ground', C); GM.make('gmid', C)
    S = Quads(); post = dark; L = neon('amber', 12.)
    for i, y in enumerate(np.arange(y0, y1, 26.)):
        for s in (-1, 1): S.box((s * 7.9, y, 4.2), (.07, .07, 4.2), post); S.box((s * 6.9, y, 8.4), (1.05, .05, .05), post); S.box((s * 6.1, y, 8.32), (.42, .12, .05), L, bottom=True)
        if i % 2 == 0: lamp('SPOT', (0, y, 9.), (1., .62, .3), 1500, .5, (0, y, 0), C, 2.2, .9)
    bul = [neon(c, 9., False) for c in ('amber', 'pink', 'cyan', 'amber')]
    for i, y in enumerate(np.arange(y0 + 9, y1, 21.)):                                 # strings of bulbs over the street, none where the big words stand
        if 172 < y < 290: continue
        z0, z1 = R.uniform(9, 14, 2); t = np.linspace(-1, 1, 15); z = (z0 + z1) / 2 + (z1 - z0) / 2 * t + 2.2 * t * t - 2.2; tube(np.c_[t * WALL, y + 0 * t, z], .03, dark, 'wire', C); [S.box((a * WALL, y, b - .18), (.09, .09, .13), bul[i % 4], bottom=True) for a, b in zip(t[1:-1], z[1:-1])]
    S.make('street', C); return C
# ---------------------------------------------------------------- the matatu.  nose towards +y, wheels on z = 0, middle at the origin
def matatu():
    C = coll('matatu'); L, W, z0, z1 = 7.4, 2.35, .42, 3.02; prof = [(0, z0), (0, 2.9), (.14, z1), (6.5, z1), (6.82, 2.92), (7.22, 1.62), (7.4, 1.5), (7.4, z0)]
    bm = bmesh.new(); a = [bm.verts.new((-W / 2, y - L / 2, z)) for y, z in prof]; b = [bm.verts.new((W / 2, y - L / 2, z)) for y, z in prof]; bm.faces.new(a); bm.faces.new(b[::-1]); n = len(prof); [bm.faces.new((a[(i + 1) % n], a[i], b[i], b[(i + 1) % n])) for i in range(n)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.11, segments=4, affect='EDGES', profile=.5)
    ms = [mat('m_side', ctex='mat_c', etex='mat_e', rtex='mat_r', k=2.6, coat=1.), mat('m_front', ctex='mf_c', etex='mf_e', rtex='mf_r', k=5., coat=1.), mat('m_back', ctex='mb_c', etex='mb_e', rtex='mb_r', k=4., coat=1.), mat('m_roof', (.35, .02, .3), .25, coat=1.), mat('m_under', (.02, .02, .02), .5)]
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        f.normal_update(); nx, ny, nz = f.normal; f.smooth = True; i = 0 if abs(nx) > .55 else 1 if ny > .25 else 2 if ny < -.6 else 3 if nz > 0 else 4; f.material_index = i
        for l in f.loops: x, y, z = l.vert.co; v = (z - z0) / (z1 - z0); l[uv].uv = ((y / L + .5) if nx > 0 else (.5 - y / L), v) if i == 0 else (.5 - x / W, v) if i == 1 else (.5 + x / W, v)
    me = D.meshes.new('matatu'); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in ms]; body = add('body', me, C); root = add('MATATU', None, C); body.parent = root; parts = []
    rub, rim, blk, chrome = mat('rubber', (.015, .015, .017), .6), neon('cyan', 9.), mat('blk', (.02, .02, .025), .3, .4), mat('chrome', (.8, .8, .82), .12, 1.)
    def cyl(r, h, loc, m, seg=40, nm='c'):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and abs(e.calc_face_angle(0)) > 1], offset=min(r, h) * .16, segments=2, affect='EDGES'); me = D.meshes.new(nm); bm.to_mesh(me); bm.free(); me.materials.append(m); o = shade(add(nm, me, C)); o.location = loc; o.rotation_euler = (0, math.pi / 2, 0); o.parent = root; return o
    wh = []
    for y in (-2.25, 2.3):
        for s in (-1, 1): cyl(.64, .1, (s * 1.135, y, .56), blk); hub = add('hub', None, C); hub.location = (s * 1.03, y, .5); hub.parent = root; ws = [cyl(.5, .34, (0, 0, 0), rub), cyl(.33, .36, (0, 0, 0), chrome, 8)]; ring = tube([(s * .19, .36 * math.cos(t), .36 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 24, endpoint=False)], .025, rim, 'ring', C, True); [setattr(o, 'parent', hub) for o in ws + [ring]]; wh.append(hub)
    def tb(p, r, m): o = tube(p, r, m, 'trim', C); o.parent = root
    for s in (-1, 1): tb([(s * 1.1, -3.5, .36), (s * 1.1, 3.5, .36)], .045, neon('pink', 26.)); tb([(s * 1.12, -3.5, 3.0), (s * 1.12, 2.8, 3.0)], .028, neon('cyan', 16.)); tb([(s * 1.17, 3.2, 2.3), (s * 1.55, 3.45, 2.35), (s * 1.55, 3.45, 1.9)], .03, blk)
    tb([(-1.1, 3.66, .4), (1.1, 3.66, .4)], .05, neon('cyan', 26.)); tb([(-1., 3.86, .7), (1., 3.86, .7)], .05, chrome); tb([(-.95, 3.86, 1.), (.95, 3.86, 1.)], .035, chrome); [tb([(x, 3.68, .5), (x, 3.88, .72), (x, 3.86, 1.05), (x, 3.7, 1.1)], .04, chrome) for x in (-.7, .7)]
    Q = Quads()
    for s in (-1, 1): Q.box((s * 1.6, 3.43, 2.05), (.13, .05, .24), blk, bottom=True); Q.box((s * .95, -.4, 3.2), (.03, 2.5, .03), chrome, bottom=True)
    for y in np.linspace(-2.8, 2.0, 7): Q.box((0, y, 3.2), (.95, .03, .02), chrome, bottom=True); [Q.box((s * .95, y, 3.1), (.025, .025, .1), chrome) for s in (-1, 1)]
    Q.box((0, -3.72, 3.12), (1.1, .3, .035), blk, bottom=True); Q.box((0, 2.9, 3.13), (.9, .1, .08), neon('white', 14.), bottom=True); o = Q.make('trims', C); o.parent = root
    for s in (-1, 1): h = lamp('SPOT', (s * .85, 3.8, 1.05), (1., .93, .8), 5000, .1, (s * .7, 20, .4), C, .9, .6, 'headlight'); h.parent = root
    u = lamp('AREA', (0, 0, .3), (1., .1, .6), 260, 2.2, (0, 0, -1), C, name='under'); u.parent = root; return root, wh
# ---------------------------------------------------------------- the coin and the swarm
def gold(name='gold', rough=.17, htex=True, emit=0.):
    m = mat(name, (1., .66, .2), rough, 1., htex='coin_h' if htex else None, bump=.075, emit=(1., .4, .05) if emit else None, k=emit, sample=False); n, l = m.node_tree.nodes, m.node_tree.links; o = n.new('ShaderNodeObjectInfo'); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (1., .56, .13, 1); r.color_ramp.elements[1].color = (1., .82, .36, 1); l.new(o.outputs['Random'], r.inputs[0]); l.new(r.outputs[0], n['Principled BSDF'].inputs['Base Color']); return m
def coin_mesh(m, seg=30, name='coin', t=.085):
    prof = [(0, t * .62), (.86, t * .62), (.88, t), (.965, t), (1., t * .72)]; V, U, F_ = [(0, 0, t * .62), (0, 0, -t * .62)], [(.5, .5)] * 2, []; ring = []
    for sg_ in (1, -1):
        for r, z in prof[1:]: ring.append(len(V)); V += [(r * math.cos(a), r * math.sin(a), sg_ * z) for a in np.arange(seg) * 2 * math.pi / seg]; U += [(.5 + r * .5 * math.cos(a), .5 + sg_ * r * .5 * math.sin(a)) for a in np.arange(seg) * 2 * math.pi / seg]
    for i in range(seg):
        j = (i + 1) % seg; F_ += [(0, ring[0] + i, ring[0] + j), (1, ring[4] + j, ring[4] + i)]; F_ += [(ring[k] + i, ring[k + 1] + i, ring[k + 1] + j, ring[k] + j) for k in range(3)] + [(ring[k] + j, ring[k + 1] + j, ring[k + 1] + i, ring[k] + i) for k in range(4, 7)]; F_ += [(ring[3] + i, ring[7] + i, ring[7] + j, ring[3] + j)]
    me = D.meshes.new(name); me.from_pydata(V, [], F_); u = me.uv_layers.new(); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); u.data.foreach_set('uv', np.array(U, np.float32)[vi].ravel()); me.materials.append(m); me.validate(); o = add(name, me); shade(o); me.set_sharp_from_angle(angle=.6); o.hide_render = True; return o
class Swarm:
    """n coins; every frame gets place, speed, turn, spin and size, and the renderer moves them on inside the open shutter for true motion blur"""
    A = dict(vel='FLOAT_VECTOR', av='FLOAT_VECTOR', rot='QUATERNION', size='FLOAT', ref='FLOAT')
    def __init__(s, name, n, coin):
        s.n = n; me = D.meshes.new(name); me.vertices.add(n); s.me = me; [me.attributes.new(k, t, 'POINT') for k, t in s.A.items()]; s.o = add(name, me); g = D.node_groups.new(name, 'GeometryNodeTree'); g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N, L = g.nodes, g.links; new = N.new
        gi, go = new('NodeGroupInput'), new('NodeGroupOutput')
        def attr(k, t): q = new('GeometryNodeInputNamedAttribute'); q.data_type = t; q.inputs[0].default_value = k; return q.outputs[0]
        def math_(op, a, b): q = new('ShaderNodeMath'); q.operation = op; L.new(a, q.inputs[0]); L.new(b, q.inputs[1]); return q.outputs[0]
        dt = math_('SUBTRACT', new('GeometryNodeInputSceneTime').outputs['Frame'], attr('ref', 'FLOAT')); vel, av = attr('vel', 'FLOAT_VECTOR'), attr('av', 'FLOAT_VECTOR'); sc = new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; L.new(vel, sc.inputs[0]); L.new(dt, sc.inputs['Scale']); sp = new('GeometryNodeSetPosition'); L.new(gi.outputs[0], sp.inputs['Geometry']); L.new(sc.outputs[0], sp.inputs['Offset'])
        ln = new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(av, ln.inputs[0]); aa = new('FunctionNodeAxisAngleToRotation'); L.new(av, aa.inputs[0]); L.new(math_('MULTIPLY', ln.outputs['Value'], dt), aa.inputs[1]); rr = new('FunctionNodeRotateRotation'); rr.rotation_space = 'GLOBAL'; L.new(attr('rot', 'QUATERNION'), rr.inputs[0]); L.new(aa.outputs[0], rr.inputs[1])
        ip = new('GeometryNodeInstanceOnPoints'); mp = new('GeometryNodeMeshToPoints'); L.new(sp.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], ip.inputs['Points']); oi = new('GeometryNodeObjectInfo'); oi.inputs['Object'].default_value = coin; oi.inputs['As Instance'].default_value = True; L.new(oi.outputs['Geometry'], ip.inputs['Instance']); L.new(rr.outputs[0], ip.inputs['Rotation']); L.new(attr('size', 'FLOAT'), ip.inputs['Scale']); L.new(ip.outputs[0], go.inputs[0]); md = s.o.modifiers.new('g', 'NODES'); md.node_group = g
    def set(s, f, p, v, q, av, size):
        m = s.me; m.vertices.foreach_set('co', np.asarray(p, np.float32).ravel()); a = m.attributes; a['vel'].data.foreach_set('vector', np.asarray(v, np.float32).ravel()); a['av'].data.foreach_set('vector', np.asarray(av, np.float32).ravel()); a['rot'].data.foreach_set('value', np.asarray(q, np.float32).ravel()); a['size'].data.foreach_set('value', np.asarray(size, np.float32)); a['ref'].data.foreach_set('value', np.full(s.n, f, np.float32)); m.update()
# ---------------------------------------------------------------- sky
def sky():
    w = D.worlds.new('sky'); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; b = n['Background']; tc = n.new('ShaderNodeTexCoord'); sx = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); l.new(tc.outputs['Generated'], sx.inputs[0]); l.new(sx.outputs[2], r.inputs[0]); lp = n.new('ShaderNodeLightPath'); sb = n.new('ShaderNodeMapRange'); sb.interpolation_type = 'SMOOTHSTEP'; sb.inputs['From Min'].default_value = .35; sb.inputs['From Max'].default_value = .9; sb.inputs['To Max'].default_value = 1.; l.new(sx.outputs[2], sb.inputs[0]); inv = n.new('ShaderNodeMath'); inv.operation = 'MULTIPLY'; l.new(lp.outputs['Is Glossy Ray'], inv.inputs[0]); l.new(sb.outputs[0], inv.inputs[1]); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; l.new(inv.outputs[0], mx.inputs[0]); l.new(r.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (1.05, .92, .78, 1); l.new(mx.outputs[2], b.inputs[0]); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.6; nz.inputs['Detail'].default_value = 5; mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 3.2); l.new(tc.outputs['Generated'], mp.inputs[0]); l.new(mp.outputs[0], nz.inputs['Vector']); mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .38; mr.inputs['From Max'].default_value = .72; mr.inputs['To Min'].default_value = .10; mr.inputs['To Max'].default_value = -.13; l.new(nz.outputs[0], mr.inputs[0]); ad = n.new('ShaderNodeMath'); l.new(sx.outputs[2], ad.inputs[0]); l.new(mr.outputs[0], ad.inputs[1]); l.new(ad.outputs[0], r.inputs[0]); r.color_ramp.elements.new(.12); r.color_ramp.elements.new(.4); w.cycles.sampling_method = 'NONE'; return r.color_ramp.elements, b
def sky_set(s, c0, c1, c2, c3, k): [setattr(e, 'color', (*c, 1)) for e, c in zip(s[0], (c0, c1, c2, c3))]; s[1].inputs[1].default_value = k

def moon():
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=62); me = D.meshes.new('moon'); bm.to_mesh(me); bm.free(); me.materials.append(mat('moon', (0, 0, 0), 1, emit=(1., .80, .62), k=5., sample=False)); q = me.materials[0].node_tree; z = q.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = .045; z.inputs['Detail'].default_value = 6; tc = q.nodes.new('ShaderNodeTexCoord'); q.links.new(tc.outputs['Object'], z.inputs['Vector']); mr = q.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .35; mr.inputs['From Max'].default_value = .62; mr.inputs['To Min'].default_value = 2.; mr.inputs['To Max'].default_value = 6.5; q.links.new(z.outputs[0], mr.inputs[0]); q.links.new(mr.outputs[0], q.nodes['Principled BSDF'].inputs['Emission Strength']); o = add('moon', me); o.location = (40, 1150, 330); o.rotation_euler = (math.radians(74), 0, math.radians(-3)); return o

def sun(): m = moon(); m.name = 'sun'; m.data.materials.clear(); m.data.materials.append(mat('sun', (0, 0, 0), 1, emit=(1., .45, .12), k=11., sample=False)); m.location = (10, 1150, 250); m.scale = (2.6,) * 3; return m
