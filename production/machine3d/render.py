"""python render.py stills <outDir> <w> <samples> t...   |   python render.py frames <outDir> <w> <samples> f0 f1 [step]   |   python render.py cues <out.json>   (FONT=path to a .ttf)"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
import tower; from tower import B, EV, T, FPS
mode, out = sys.argv[1:3]; t0 = time.time(); pose = tower.build(); sc = bpy.context.scene
if mode == 'cues': json.dump(dict(dur=T, cues=sorted(EV, key=lambda e: e['t'])), open(out, 'w'), indent=0); print(len(EV), 'cues'); sys.exit()
W, S = int(sys.argv[3]), int(sys.argv[4]); os.makedirs(out, exist_ok=True)
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = W; r.resolution_y = W * 16 // 9; r.fps = FPS; r.use_persistent_data = True; c = sc.cycles; c.samples = S; c.sampling_pattern = 'BLUE_NOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'FAST'
c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 6; c.transparent_max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
sc.view_settings.view_transform = os.environ.get('VIEW', 'Khronos PBR Neutral'); sc.view_settings.exposure = float(os.environ.get('EXP', 0)); r.image_settings.file_format = 'JPEG' if mode == 'stills' else 'PNG'; r.image_settings.quality = 90
def shoot(f, path): sc.frame_set(f); r.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', f, round(time.time() - t, 1), flush=True)
if mode == 'stills':
    r.use_motion_blur = False; print('built', round(time.time() - t0, 1), flush=True)
    for t in map(float, sys.argv[5:]): pose(t); r.filepath = f'{out}/{t:05.2f}.jpg'; k = time.time(); bpy.ops.render.render(write_still=True); print('STILL', t, round(time.time() - k, 1), flush=True)
else:
    f0, f1 = int(sys.argv[5]), int(sys.argv[6]); st = int(sys.argv[7]) if len(sys.argv) > 7 else 1; r.use_motion_blur = True; r.motion_blur_shutter = .5; B.run(pose, max(0, f0 - 1) if f0 else 0, f1 + 1, T * FPS); print('baked', round(time.time() - t0, 1), flush=True)
    for f in range(f0, f1, st):
        p = f'{out}/{f:04d}.png'
        if not os.path.exists(p): shoot(f, p[:-4] + '.tmp.png'); os.rename(p[:-4] + '.tmp.png', p)
