"""31 Days: the coins on top of the dominoes, thrown about by real rigid-body physics (Blender's Bullet), and the solid title letters.
usage: blender-python bake.py <workdir>   -> coins.npz (poses at 240 a second), text.npz (meshes)"""
import bpy, sys, numpy as np, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import geo
from mathutils import Matrix, Quaternion
OUT = sys.argv[1]; HZ = 240; TAIL = 2.4; NF = int((geo.T_END + TAIL) * HZ); PRE = 24
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = HZ; sc.frame_start = 1; sc.frame_end = NF + PRE; sc.gravity = (0, -13., 0)
bpy.ops.rigidbody.world_add(); w = sc.rigidbody_world; w.substeps_per_frame = 6; w.solver_iterations = 30; w.point_cache.frame_start = 1; w.point_cache.frame_end = NF + PRE
col = bpy.data.collections.new('rb'); sc.collection.children.link(col); w.collection = col
def body(o, kind, shape, fr, rest, mass=1, kin=False, margin=.002):
    col.objects.link(o); bpy.context.view_layer.objects.active = o; r = o.rigid_body; r.type = kind; r.collision_shape = shape; r.friction = fr; r.restitution = rest; r.use_margin = True; r.collision_margin = margin; r.kinematic = kin
    if kind == 'ACTIVE' and not kin: r.mass = mass; r.linear_damping = .04; r.angular_damping = .06; r.use_deactivation = True; r.deactivate_linear_velocity = .05; r.deactivate_angular_velocity = .15
def box(sz, at=(0, 0, 0)):
    v = [(at[0] + sx * sz[0] / 2, at[1] + sy * sz[1] / 2, at[2] + sz_ * sz[2] / 2) for sx in (-1, 1) for sy in (-1, 1) for sz_ in (-1, 1)]; me = bpy.data.meshes.new('b'); me.from_pydata(v, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); me.update(); return bpy.data.objects.new('b', me)
def cyl(r, t, n=40):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); v = [(r * np.cos(x), r * np.sin(x), z) for z in (-t / 2, t / 2) for x in a]; f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]; me = bpy.data.meshes.new('c'); me.from_pydata(v, [], f); me.update(); return bpy.data.objects.new('c', me)
tb = box((60, 1, 60)); tb.location = (0, -.5, 0); body(tb, 'PASSIVE', 'BOX', .5, .35)
doms = []
for i in range(geo.N):
    o = box((geo.W, geo.H, geo.D)); o.rotation_mode = 'QUATERNION'; body(o, 'PASSIVE', 'BOX', .35, .2, kin=True); doms.append(o)
    ks = []
    for f in range(NF + PRE):
        P = geo.domino_pose(i, geo.lean(max(0, f - PRE) / HZ)[i]); m = Matrix([list(P[0]), list(P[1]), list(P[2])]).transposed(); q = m.to_quaternion(); c = P[3] + P[1] * geo.H / 2; ks.append((*c, *q))
    ks = np.array(ks); q = ks[:, 3:]; s = np.sign((q[1:] * q[:-1]).sum(1)); s[s == 0] = 1; q[1:] *= np.cumprod(s)[:, None]; o.animation_data_create(); ac = bpy.data.actions.new('a'); o.animation_data.action = ac
    for c in range(7):
        fc = ac.fcurve_ensure_for_datablock(o, 'location' if c < 3 else 'rotation_quaternion', index=c if c < 3 else c - 3); n = len(ks); fc.keyframe_points.add(n); co = np.empty(2 * n); co[::2] = np.arange(1, n + 1); co[1::2] = ks[:, c]; fc.keyframe_points.foreach_set('co', co); fc.keyframe_points.foreach_set('interpolation', [1] * n); fc.update()
rng = np.random.default_rng(5); coins = []
for i in range(geo.N):
    o = cyl(geo.TOP_R, geo.TOP_T); o.rotation_mode = 'QUATERNION'; o.matrix_world = Matrix.Translation(geo.POS[i] + [0, geo.H + geo.TOP_T / 2 + .001, 0]) @ Quaternion((0, 1, 0), rng.uniform(0, 6.3)).to_matrix().to_4x4() @ Quaternion((1, 0, 0), -np.pi / 2).to_matrix().to_4x4()
    body(o, 'ACTIVE', 'CYLINDER' if False else 'CONVEX_HULL', .32, .42, mass=.15); coins.append(o)
# the blow that topples a domino also kicks its coin into the air: carried by hand for five ticks, then let go
def fly(o, i):
    p0 = o.matrix_world.translation.copy(); q0 = o.matrix_world.to_quaternion(); T = geo.DIR[i]; side = np.cross(geo.UP, T); f0 = PRE + int((geo.T0[i] + (.28 if i == 0 else 0)) * HZ) + 1; out = -1 if side @ (geo.POS[i] - geo.CENTER) < 0 else 1
    v = T * rng.uniform(.5, 1.7) + geo.UP * rng.uniform(2.9, 4.4) + side * (rng.uniform(.5, 1.5) * out if i > 22 or rng.random() < .55 else rng.uniform(-1.3, 1.3)); ax = Quaternion(tuple(side * rng.uniform(.6, 1) + T * rng.uniform(-.7, .7) + geo.UP * rng.uniform(-.3, .3)), 1.).axis; om = rng.uniform(9, 17); r = o.rigid_body; r.kinematic = True
    for k in range(8): t = max(0, k - 1) / HZ; o.location = tuple(np.array(p0) + v * t); o.rotation_quaternion = Quaternion(ax, om * t) @ q0; o.keyframe_insert('location', frame=f0 + k); o.keyframe_insert('rotation_quaternion', frame=f0 + k)
    r.keyframe_insert('kinematic', frame=1); r.kinematic = False; r.keyframe_insert('kinematic', frame=f0 + 6)
for i, o in enumerate(coins):
    if i < 30: fly(o, i)
cs = cyl(geo.COIN_R, geo.COIN_T); cs.rotation_mode = 'QUATERNION'; cs.location = geo.COIN; body(cs, 'PASSIVE', 'CONVEX_HULL', .4, .4)
out = np.zeros((NF, geo.N, 7), np.float32)
for f in range(1, NF + PRE + 1):
    sc.frame_set(f)
    if f > PRE:
        dg = bpy.context.evaluated_depsgraph_get()
        for j, o in enumerate(coins): m = o.evaluated_get(dg).matrix_world; q = m.to_quaternion(); out[f - PRE - 1, j] = (*m.translation, *q)
np.savez_compressed(OUT + '/coins.npz', p=out, hz=HZ); d = np.linalg.norm(out[-1, :, :3] - out[0, :, :3], axis=1); print('coins moved', d.round(2)); print('lowest', out[..., 1].min(), 'rest heights', out[-1, :, 1].round(2)); fp = out[-1, :, :3]; near = [(i, tuple(p.round(2))) for i, p in enumerate(fp) if (abs(p[0] - geo.PHONE[0]) < .32 and abs(p[2]) < .95) or np.hypot(p[0] - geo.COIN[0], p[2]) < .55]; print('in the way', near, 'highest', out[..., 1].max(0).round(2)); print('still turning', np.abs(out[-1] - out[-24]).max().round(3))
# ---- letters
FT = '/mnt/skills/examples/canvas-design/canvas-fonts/'; TX = {}
def word(key, txt, font, size=1., depth=.09, bev=.012, track=1.04):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.font = bpy.data.fonts.load(FT + font); cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth; cu.bevel_depth = bev; cu.bevel_resolution = 2; cu.resolution_u = 10; cu.space_character = track
    o = bpy.data.objects.new('t', cu); sc.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.shade_smooth(); me.set_sharp_from_angle(angle=.6); me.calc_loop_triangles()
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); tl = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', tl); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi)
    mid = (co.max(0) + co.min(0)) / 2; mid[2] = 0; TX[key] = np.c_[co[vi[tl]] - mid, no[tl], co[vi[tl]][:, :2]].astype(np.float32); print(key, TX[key].shape, (co.max(0) - co.min(0)).round(2))
B = 'BigShoulders-Bold.ttf'
for k, t in {'31': '31', 'days': 'DAYS', 'one': 'ONE', 'salary': 'SALARY', 'kibeti': 'KIBETI', 'every': 'EVERY', 'month': 'MONTH'}.items(): word(k, t, B)
np.savez_compressed(OUT + '/text.npz', **TX)
