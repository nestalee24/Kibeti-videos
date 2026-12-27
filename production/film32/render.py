"""PAYDAY: stages every shot and renders it.  usage: TEX=dir python3 render.py <outdir> <scale%> <samples> <frame|a:b>[,...] [step]   (frames already on disk are skipped)"""
import sys, os, math, time, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from mathutils import Matrix, Vector, Quaternion
import sim; from world import *; import world as W; from shots import SHOTS, NF
OUT, SC, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); os.makedirs(OUT, exist_ok=True); step = int(sys.argv[5]) if len(sys.argv) > 5 else 1; want = []
for p in sys.argv[4].split(','): a, _, b = p.partition(':'); want += list(range(int(a), int(b), step)) if b else [int(a)]
want = [f for f in want if not os.path.exists(f'{OUT}/{f:04d}.exr')]
[D.objects.remove(o) for o in list(D.objects)]; S = bpy.context.scene; S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = False; c.max_bounces = 3; c.diffuse_bounces = 1; c.glossy_bounces = 2; c.transmission_bounces = 0; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 40; c.blur_glossy = .8; c.caustics_reflective = False; c.caustics_refractive = False; c.use_light_tree = False; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'FAST'; c.use_auto_tile = False; c.pixel_filter_type = 'BLACKMAN_HARRIS'
r = S.render; r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, SC; r.fps = 24; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.motion_blur_position = 'START'; r.use_persistent_data = True; r.threads_mode = 'AUTO'; S.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
try: r.image_settings.media_type = 'MULTI_LAYER_IMAGE'
except Exception: pass
r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'DWAA'; r.image_settings.quality = 80; bpy.context.view_layer.use_pass_mist = True; bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
t0 = time.time(); CITY = city(); MAT, WH = matatu(); G_ = gold(emit=.07); COIN = coin_mesh(G_); SW = Swarm('swarm', sim.N, COIN); SKY = sky(); S.world.mist_settings.start = 0; S.world.mist_settings.depth = 600; S.world.mist_settings.falloff = 'LINEAR'
nx, ns = 36, 120; me = D.meshes.new('sheet'); fc = [(b + i * nx + j, b + i * nx + j + 1, b + (i + 1) * nx + j + 1, b + (i + 1) * nx + j) for b in (0, nx * ns) for i in range(ns - 1) for j in range(nx - 1)]; me.from_pydata(np.zeros((nx * ns * 2, 3)).tolist(), [], fc); me.materials.append(mat('hot', (1., .5, .12), .35, 1., emit=(1., .30, .03), k=.55, sample=False)); SHEET = add('sheet', me); shade(SHEET)
cam = add('cam', D.cameras.new('cam')); S.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.clip_end = 1500; cam.data.clip_start = .05; cam.rotation_mode = MAT.rotation_mode = 'QUATERNION'
KEY = lamp('AREA', (0, 0, 0), (1., .72, .42), 1, 16, (0, 0, -1), name='key'); RIM = lamp('AREA', (0, 0, 0), (.3, .5, 1.), 1, 16, (0, 0, -1), name='rim'); LI = {'key': KEY, 'rim': RIM}; [setattr(o, 'rotation_mode', 'QUATERNION') for o in LI.values()]
import props
LASTQ = {}
P = props.build(globals()); [setattr(m.cycles, 'emission_sampling', 'NONE') for m in D.materials]; MOON = moon(); SUN = sun()
def put(o, f, m, extra=None): l, q, s = m.decompose(); o.location = l; q = q if not getattr(o, '_q', None) else q; prev = LASTQ.get(o.name); q = -q if prev is not None and prev.dot(q) < 0 else q; LASTQ[o.name] = q.copy(); o.rotation_quaternion = q; o.scale = s; o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f); o.keyframe_insert('scale', frame=f)
LASTQ = {}; P.put, P.Matrix, P.Vector = put, Matrix, Vector
def look(e, a, roll=0.): e, a = Vector(e), Vector(a); return Matrix.Translation(e) @ (a - e).to_track_quat('-Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(math.radians(roll), 4, 'Z')
def frame_mat(p, fw, up, roll=0.): fw = Vector(fw).normalized(); rt = fw.cross(Vector(up)).normalized(); up = rt.cross(fw); m = Matrix((rt, fw, up)).transposed().to_4x4(); return Matrix.Translation(Vector(p)) @ m @ Matrix.Rotation(math.radians(roll), 4, 'Y')
def stage(sh, f0, f1):
    LASTQ.clear()
    for o in [cam, MAT, KEY, RIM] + WH + P.moving: o.animation_data_clear()
    cam.data.animation_data_clear(); P.reset(); MOON.hide_render = sh.sky[0][0] > 1; SUN.hide_render = not MOON.hide_render; MOON.scale = (sh.moon,) * 3; sky_set(SKY, *sh.sky)
    for f in range(f0, f1 + 1):
        t = f - sh.a; e, a, fov, roll = sh.cam(t)[:4]; put(cam, f, look(e, a, roll)); cam.data.angle_y = math.radians(fov); cam.data.keyframe_insert('lens', frame=f); m = sh.mat(t) if sh.mat else None
        if m: put(MAT, f, frame_mat(*m[:4]) @ Matrix.Scale(sh.size, 4)); [(setattr(h, 'rotation_euler', (-(m[4] if len(m) > 4 else f * 1.7), 0, 0)), h.keyframe_insert('rotation_euler', frame=f)) for h in WH]
        for n, L in LI.items():
            v = sh.lights(t).get(n) if sh.lights else None
            if v: put(L, f, look(v[0], v[1])); L.data.energy = v[2]; L.data.keyframe_insert('energy', frame=f); L.data.color = v[3]; L.data.size = v[4]
            L.hide_render = not v
        if sh.props: sh.props(P, t, f)
    hide = not sh.mat; [setattr(o, 'hide_render', hide) for o in D.collections['matatu'].objects]; cam.data.dof.use_dof = bool(sh.dof)
    if sh.dof: cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = sh.dof
[setattr(o, 'rotation_mode', 'QUATERNION') for o in P.moving]
print('built', round(time.time() - t0, 1), 's', flush=True)
for sh in SHOTS:
    fs = [f for f in want if sh.a <= f < sh.b]
    if not fs: continue
    stage(sh, fs[0], fs[-1] + 1)
    for f in fs:
        t1 = time.time(); t = f - sh.a; st = list(sh.coins(t)); e0 = sh.cam(t)[0]; e1 = sh.cam(t + .5)[0]; dd = np.minimum(np.linalg.norm(st[0] - e0, axis=1), np.linalg.norm(st[0] + .5 * st[1] - e1, axis=1)); st[4] = np.where(dd < sh.near * sim.NEARK, 0, st[4])
        if sh.clear and sh.mat:
            if not hasattr(sh, 'mask'):                                               # keep the view of the matatu open: decided once per shot, so nothing pops
                sh.mask = np.ones(sim.N, bool)
                for tt in np.linspace(0, sh.b - sh.a - 1, 12 if sh.every else 1) if sh.every else ():
                    pp = sh.coins(tt)[0]; ee = sh.cam(tt)[0]; ax = np.array(sh.mat(tt)[0]) + (0, 0, 2) - ee; L_ = np.linalg.norm(ax); ax /= L_; w_ = pp - ee; al = w_ @ ax; pr = np.linalg.norm(w_ - al[:, None] * ax, axis=1); sh.mask &= ~((al > -1) & (al < L_ + 1) & (pr < sh.clear * (.45 + .55 * al / L_)))
                sh.mask |= np.random.default_rng(1).random(sim.N) < (.05 if sh.every else 0)
            if not sh.every: ax = np.array(sh.mat(t)[0]) + (0, 0, 2.2) - e0; L_ = np.linalg.norm(ax); ax = ax / L_; w_ = st[0] - e0; al = w_ @ ax; pr = np.linalg.norm(w_ - al[:, None] * ax, axis=1); st[4] = np.where((np.arange(sim.N) >= sim.nA + sim.nB) & (al < L_ + 1) & (pr < sh.clear * (.45 + .55 * al / L_)), 0, st[4])
            st[4] = st[4] * sh.mask
        SW.set(f, *st); SHEET.hide_render = sh.sheet is None
        if sh.sheet: q = sh.sheet(t); v = SHEET.data.vertices; v.foreach_set('co', q.astype(np.float32).ravel()); SHEET.data.update()
        S.frame_set(f); (sh.each(P, t) if sh.each else None); r.filepath = f'{OUT}/tmp{os.getpid()}.exr'; bpy.ops.render.render(write_still=True); os.replace(r.filepath, f'{OUT}/{f:04d}.exr'); print(f, round(time.time() - t1, 1), 's', flush=True)
