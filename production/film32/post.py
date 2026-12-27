"""PAYDAY: grade, lettering and grain on every frame, then the film.  usage: python3 post.py <exrdir> <sound.wav|-> <out.mp4> <width> [crf] [step]   (three grading workers feed one encoder in order)"""
import sys, os, math, subprocess, numpy as np, cv2; from multiprocessing import Pool; from PIL import Image, ImageDraw, ImageFont, ImageFilter
from grade import grade, load; from shots import SHOTS, NF
FD = '/mnt/skills/examples/canvas-design/canvas-fonts/'; ss = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))
# words, first and last frame, font, size, centre height, fill, glow, way in, letter spacing
TEXT = [('PAYDAY!', 3, 38, 'EricaOne-Regular', 208, .150, (255, 246, 190), (255, 150, 20), 'slam', 0), ('GONE BY', 256, 289, 'EricaOne-Regular', 150, .105, (255, 255, 255), (20, 30, 60), 'cut', 0), ('THE 5TH.', 266, 289, 'EricaOne-Regular', 190, .190, (255, 255, 255), (20, 30, 60), 'cut', 0),
        ('WAIT.', 364, 396, 'EricaOne-Regular', 260, .150, (255, 255, 255), (20, 220, 90), 'slam', 0), ('GIVE IT', 402, 438, 'EricaOne-Regular', 190, .120, (255, 255, 255), (20, 220, 90), 'slam', 0), ('A PLAN.', 412, 438, 'EricaOne-Regular', 230, .220, (190, 255, 200), (20, 220, 90), 'slam', 0),
        ('GIVE EVERY SHILLING A PLAN', 610, 654, 'Outfit-Bold', 54, .822, (255, 255, 255), (0, 0, 0), 'rise', .06), ('COMING SOON', 620, 654, 'Outfit-Bold', 36, .866, (150, 255, 180), (0, 0, 0), 'rise', .42)]
C = {}
def word(t, font, size, fill, glow, sp, q):
    k = (t, q)
    if k not in C:
        f = ImageFont.truetype(FD + font + '.ttf', int(size * q)); ws = [f.getlength(c) + sp * size * q for c in t]; w = int(sum(ws)) + int(200 * q); h = int(size * q * 2.2); m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m); x = 100 * q
        if sp == 0: d.text((w / 2, h / 2), t, font=f, fill=255, anchor='mm')
        else:
            for c, a in zip(t, ws): d.text((x, h / 2), c, font=f, fill=255, anchor='lm'); x += a
        big = m.filter(ImageFilter.GaussianBlur(size * q * .16)); r = max(1, int(size * q * .035)) * 2 + 1; ed = m.filter(ImageFilter.MaxFilter(r)) if size > 100 else m; C[k] = [np.asarray(v, np.float32) / 255 for v in (m, ed, big)]
    return C[k]
def letter(img, f):
    h, w = img.shape[:2]; q = w / 1080
    for t, a, b, font, size, y, fill, glow, way, sp in TEXT:
        if not a <= f <= b: continue
        m, ed, big = word(t, font, size, fill, glow, sp, q); u = f - a; k = 1.; al = 1.; ang = 0.; dy = 0.
        if way == 'slam': k = 1 + 1.1 * math.exp(-u * 1.1) + .0022 * u; ang = 5 * math.exp(-u * .7) * (1 if len(t) % 2 else -1) - 2; al = min(1, (u + 1) / 2)
        if way == 'rise': al = ss((u + 1) / 8); dy = (1 - ss(u / 10)) * 26 * q
        if way != 'cut': al *= ss((b - f + 1) / 3)
        else: k = 1 + .0012 * u
        jx = 9 * q * math.exp(-u * .35) * math.sin(u * 2.9) if way == 'slam' else 0; M = cv2.getRotationMatrix2D((m.shape[1] / 2, m.shape[0] / 2), ang, k); M[0, 2] += w / 2 - m.shape[1] / 2 + jx; M[1, 2] += y * h - m.shape[0] / 2 + dy; wp = lambda z: cv2.warpAffine(z, M, (w, h), flags=cv2.INTER_LINEAR)[..., None] * al
        g = np.array(glow, np.float32) / 255; bg = wp(big); img = img * (1 - np.clip(bg * 1.5, 0, .55)) + g * np.clip(bg, 0, 1) * (.55 if max(glow) > 100 else 0); img = img * (1 - wp(ed)) + g * .12 * wp(ed); mm = wp(m); img = img * (1 - mm) + np.array(fill, np.float32) / 255 * mm
    return img
def cook(a):
    cv2.setNumThreads(1); d, f, W = a; rgb, mist = load(f'{d}/{f:04d}.exr'); sh = next(s for s in SHOTS if s.a <= f < s.b); t = f - sh.a; o = dict(sh.look)
    if f >= 640: o['bloom'] = .55 + .9 * ss((f - 648) / 12) * (f < 660)
    img = grade(rgb, mist, **o)
    if img.shape[1] != W: img = cv2.resize(img, (W, W * 16 // 9), interpolation=cv2.INTER_LANCZOS4 if img.shape[1] < W else cv2.INTER_AREA)
    b = cv2.GaussianBlur(img, (0, 0), 1.1 * W / 1080); img = np.clip(img + .45 * (img - b), 0, 1)                      # a touch of bite
    hits = {160: 1., 180: .7, 190: .7, 200: .7, 320: 1., 340: .6, 450: .4, 470: .4, 490: .4, 508: .5, 540: .2, 600: .9}
    for h, g in hits.items():
        if 0 <= f - h < 4: img = np.clip(img * (1 + .55 * g * math.exp(-(f - h) * 1.1)), 0, 1)
        if 0 <= f - h < 9: u = f - h; s = 1 + .035 * g * math.exp(-u * .5); M = cv2.getRotationMatrix2D((W / 2, W * 8 / 9), .5 * g * math.exp(-u * .45) * math.sin(u * 2.4), s); M[:, 2] += np.array([math.sin(u * 2.7), math.cos(u * 3.1)]) * 9 * W / 1080 * g * math.exp(-u * .45); img = cv2.warpAffine(img, M, (W, W * 16 // 9), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    img = letter(img, f); r = np.random.default_rng(f); n = cv2.resize(r.standard_normal((W * 16 // 9 // 1, W)).astype(np.float32), (W, W * 16 // 9)); n = cv2.GaussianBlur(n, (0, 0), .6); L = img.mean(-1); img = img + (n * .020 * (1 - .6 * L))[..., None]; return (np.clip(img, 0, 1) * 255 + .5).astype(np.uint8).tobytes()
if __name__ == '__main__':
    d, snd, out, W = sys.argv[1:5]; W = int(W); crf = sys.argv[5] if len(sys.argv) > 5 else '17'; st = int(sys.argv[6]) if len(sys.argv) > 6 else 1; fs = [f for f in range(0, NF, st) if os.path.exists(f'{d}/{f:04d}.exr')]
    w = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{W*16//9}', '-r', str(24 / st), '-i', '-', *([] if snd == '-' else ['-i', snd]), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', *([] if snd == '-' else ['-c:a', 'aac', '-b:a', '256k']), '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    with Pool(3) as p: [w.stdin.write(b) for b in p.imap(cook, [(d, f, W) for f in fs], 2)]
    w.stdin.close(); w.wait(); print(len(fs), 'frames')
