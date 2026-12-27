"""Toy-maker's kit for the Shilling Machine: materials, rounded forms, curves, easing and an animation baker (Blender 5.3, bpy)."""
import bpy, bmesh, math, os
from mathutils import Vector
from math import pi, sin, cos, tan, atan2, sqrt, exp
FPS = 30
def clamp(x, a=0., b=1.): return max(a, min(b, x))
def lerp(a, b, k): return a + (b - a) * k
def P(t, t0, d): return clamp((t - t0) / d) if d else float(t >= t0)
def ss(k): return k * k * (3 - 2 * k)
def io(t, t0, d): return ss(P(t, t0, d))
def back(k, s=1.9): k -= 1; return 1 + k * k * ((s + 1) * k + s) if k > -1 else 0.
def ring(t, t0, f=5., d=6.): u = t - t0; return exp(-d * u) * sin(2 * pi * f * u) if u > 0 else 0.
def bump(t, t0, w): u = (t - t0) / w; return sin(pi * u) if 0 < u < 1 else 0.

def srgb(h): h = h.lstrip('#'); return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
_M = {}
def mat(hexc, rough=.38, metal=0., emit=0., glass=0., coat=.25, name=None):
    key = (hexc, rough, metal, emit, glass, name)
    if key in _M: return _M[key]
    m = bpy.data.materials.new(name or hexc); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = (*srgb(hexc), 1)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Transmission Weight'].default_value = glass; b.inputs['Coat Weight'].default_value = 0 if glass or metal else coat; b.inputs['Coat Roughness'].default_value = .15
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    _M[key] = m; return m

class Kit:
    """Everything is made under one root empty, so a whole station can be repeated one period further down."""
    def __init__(s, name): s.root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(s.root)
    def empty(s, loc=(0, 0, 0), parent=None, rot=(0, 0, 0)):
        o = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.parent = parent or s.root; return o
    def obj(s, me, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), smooth=True):
        o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); o.parent = parent or s.root; o.location = loc; o.rotation_euler = rot
        if m: me.materials.append(m)
        if smooth and hasattr(me, 'polygons'): me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        return o
    def bm(s, fn):
        b = bmesh.new(); fn(b); me = bpy.data.meshes.new('m'); b.to_mesh(me); b.free(); return me
    def box(s, size, r, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), seg=5):
        def f(b):
            bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=size, verts=b.verts)
            bmesh.ops.bevel(b, geom=b.edges[:], offset=min(r, min(size) * .499), segments=seg, profile=.5, affect='EDGES')
        me = s.bm(f); o = s.obj(me, m, loc, parent, rot); sharpen(me); return o
    def slab(s, w, h, d, r, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), edge=.05):
        """a rounded rectangle facing the camera (w across, h up), d thick, with corner radius r and a soft edge"""
        n = 10; pts = [(cx * (w / 2 - r) + r * cos(a0 + pi / 2 * i / n), cz * (h / 2 - r) + r * sin(a0 + pi / 2 * i / n)) for cx, cz, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for i in range(n + 1)]
        return s.extrude(pts, d, m, loc, parent, rot, edge)
    def extrude(s, pts, d, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), edge=.05):
        def f(b):
            vs = [b.verts.new((x, -d / 2, z)) for x, z in pts]; fc = b.faces.new(vs); r = bmesh.ops.extrude_face_region(b, geom=[fc])
            nv = [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.translate(b, vec=(0, d, 0), verts=nv); bmesh.ops.recalc_face_normals(b, faces=b.faces)
            if edge:
                es = [e for e in b.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6]; bmesh.ops.bevel(b, geom=es, offset=edge, segments=4, profile=.5, affect='EDGES')
        me = s.bm(f); o = s.obj(me, m, loc, parent, rot); sharpen(me); return o
    def lathe(s, prof, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), n=64, axis='z', sharp=None):
        """spin a profile of (radius, height) round an axis"""
        def f(b):
            rows = []
            for r, h in prof:
                rows.append([b.verts.new((r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), h)) for i in range(n)] if r > 1e-5 else [b.verts.new((0, 0, h))])
            for A, B in zip(rows, rows[1:]):
                for i in range(n):
                    q = [A[i % len(A)], A[(i + 1) % len(A)], B[(i + 1) % len(B)], B[i % len(B)]]; q = [v for k, v in enumerate(q) if v not in q[:k]]
                    if len(q) > 2: b.faces.new(q)
            bmesh.ops.recalc_face_normals(b, faces=b.faces)
            if axis == 'y': bmesh.ops.rotate(b, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(pi / 2, 3, 'X'), verts=b.verts)
        me = s.bm(f); o = s.obj(me, m, loc, parent, rot); sharpen(me, sharp or 35); return o
    def cyl(s, r, h, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), e=.04, axis='z', n=64):
        a = [(max(0, r - e + e * sin(pi / 2 * i / 4)), -h / 2 + e - e * cos(pi / 2 * i / 4)) for i in range(5)]
        return s.lathe([(0, -h / 2)] + a + [(x, -z) for x, z in reversed(a)] + [(0, h / 2)], m, loc, parent, rot, n, axis)
    def ball(s, r, m, loc=(0, 0, 0), parent=None, sc=(1, 1, 1), rot=(0, 0, 0), sub=(40, 24)):
        me = s.bm(lambda b: (bmesh.ops.create_uvsphere(b, u_segments=sub[0], v_segments=sub[1], radius=r), bmesh.ops.scale(b, vec=sc, verts=b.verts))); return s.obj(me, m, loc, parent, rot)
    def tube(s, pts, r, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), cyclic=False, rad=None, smooth=True):
        cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for i, p in enumerate(pts): sp.points[i].co = (*p, 1); sp.points[i].radius = rad[i] if rad else 1
        sp.use_cyclic_u = cyclic; sp.use_smooth = True
        return s.obj(cu, m, loc, parent, rot)
    def torus(s, R, r, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), axis='z', n=72):
        return s.lathe([(R + r * cos(2 * pi * i / 14), r * sin(2 * pi * i / 14)) for i in range(15)], m, loc, parent, rot, n, axis, 80)
    def text(s, txt, size, m, loc=(0, 0, 0), parent=None, d=.05, rot=(pi / 2, 0, 0)):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.extrude = d; cu.bevel_depth = d * .3; cu.bevel_resolution = 2; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
        cu.font = bpy.data.fonts.load(os.environ['FONT'], check_existing=True); return s.obj(cu, m, loc, parent, rot)
    def picture(s, path, w, h, loc, parent=None, r=.3, emit=.0):
        """an owned image (the Kibeti logo) on a rounded tile"""
        n = 8; pts = [(cx * (w / 2 - r) + r * cos(a + pi / 2 * i / n), cz * (h / 2 - r) + r * sin(a + pi / 2 * i / n)) for cx, cz, a in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for i in range(n + 1)]
        me = bpy.data.meshes.new('p'); me.from_pydata([(x, 0, z) for x, z in pts], [], [list(range(len(pts)))]); uv = me.uv_layers.new()
        for l in me.loops: x, z = pts[l.vertex_index]; uv.data[l.index].uv = (x / w + .5, z / h + .5)
        m = bpy.data.materials.new('pic'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(path, check_existing=True)
        nt.links.new(im.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .3
        if emit: nt.links.new(im.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
        return s.obj(me, m, loc, parent, smooth=False)

def sharpen(me, deg=38):
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(deg))

class Bake:
    """call pose(t) for every frame, record what changed on the animated objects, and write it as curves (so the renderer can blur motion)"""
    def __init__(s): s.o = []; s.hide = []; s.const = set(); s.vals = []
    def add(s, *obs): s.o += [o for o in obs if o not in s.o]; return obs[0]
    def hideable(s, *obs): s.hide += [o for o in obs if o not in s.hide]
    def run(s, pose, f0, f1, loop=None):
        import numpy as np
        fr = list(range(f0, f1 + 1)); A = np.zeros((len(s.o), 9, len(fr))); H = np.zeros((len(s.hide), len(fr))); V = np.zeros((len(s.vals), len(fr)))
        for k, f in enumerate(fr):
            pose(f / FPS)
            for i, o in enumerate(s.o): A[i, :, k] = (*o.location, *o.rotation_euler, *o.scale)
            for i, o in enumerate(s.hide): H[i, k] = o.hide_render
            for i, (idb, path, ob, at) in enumerate(s.vals): V[i, k] = getattr(ob, at)
        # at the loop's two ends everything jumps back one period: carry the motion straight on instead, or the blur would mix the last picture with the first
        cst = [i for i, o in enumerate(s.o) if o in s.const]
        def on(M, a, b): n = 2 * M[..., a] - M[..., b]; return n
        for k, f in enumerate(fr):
            if loop and f >= loop and k >= 2: A[:, :, k] = on(A, k - 1, k - 2); A[cst, :, k] = A[cst, :, k - 1]; H[:, k] = H[:, k - 1]; V[:, k] = on(V, k - 1, k - 2)
        if loop and f0 == 0:
            a = on(A, 0, 1); a[cst] = A[cst, :, 0]
            fr.insert(0, -1); A = np.concatenate([a[:, :, None], A], 2); H = np.concatenate([H[:, :1], H], 1); V = np.concatenate([on(V, 0, 1)[:, None], V], 1)
        if loop: pose(min(f1, loop - 1) / FPS)          # things that never move in this range get no curve: leave them where they belong before the jump
        def curve(idb, path, ix, y, const=False):
            if not idb.animation_data: idb.animation_data_create()
            ad = idb.animation_data
            if not ad.action: ad.action = bpy.data.actions.new('a')
            fc = ad.action.fcurve_ensure_for_datablock(idb, path, index=ix) if ix is not None else ad.action.fcurve_ensure_for_datablock(idb, path)
            keep = [0] + [j for j in range(1, len(fr) - 1) if not (y[j] == y[j - 1] == y[j + 1])] + [len(fr) - 1]
            fc.keyframe_points.add(len(keep)); co = np.empty(2 * len(keep)); co[0::2] = [fr[j] for j in keep]; co[1::2] = [y[j] for j in keep]
            fc.keyframe_points.foreach_set('co', co); fc.keyframe_points.foreach_set('interpolation', [0 if const else 1] * len(keep)); fc.update()
        for i, o in enumerate(s.o):
            for c in range(9):
                y = A[i, c]
                if y.max() - y.min() > 1e-6: curve(o, ('location', 'rotation_euler', 'scale')[c // 3], c % 3, y, o in s.const)
        for i, o in enumerate(s.hide):
            if H[i].max() != H[i].min(): curve(o, 'hide_render', None, H[i], True)
        for i, (idb, path, ob, at) in enumerate(s.vals):
            if V[i].max() - V[i].min() > 1e-6: curve(idb, path, None, V[i])
