"""31 Days: joins the rendered pieces, lays the few lines of lettering over them and adds the sound.
usage: python3 finish.py <workdir> <picture.mp4|seg> <sound.wav> <out.mp4> [crf]"""
import sys, os, glob, subprocess, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter
W_, PIC, SND, OUT = sys.argv[1:5]; CRF = sys.argv[5] if len(sys.argv) > 5 else '17'; W, H, FPS, N = 1080, 1920, 24, 1344
FD = os.environ.get('FONTS', '/mnt/skills/examples/canvas-design/canvas-fonts'); find = lambda k: next(p for p in glob.glob(FD + '/**/*.ttf', recursive=True) if k.lower() in os.path.basename(p).lower())
font = lambda k, size, wght: ImageFont.truetype(find(k + ('-Bold' if wght > 550 else '-Regular')), size)
ss = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))
# text, first frame, last frame, font, size, weight, height on screen, letter spacing (start, end) in ems, colour
LINES = [('KIBETI PRESENTS', 2, 36, 'Outfit', 44, 500, .490, (.34, .46), (255, 246, 228)),
         ('One salary.', 262, 312, 'Outfit', 68, 500, .792, (.0, .015), (255, 250, 240)),
         ('And every month', 736, 780, 'Outfit', 68, 500, .792, (.0, .015), (255, 250, 240)), ('ends the same way.', 780, 826, 'Outfit', 68, 500, .792, (.0, .015), (255, 250, 240)),
         ('Unless', 900, 924, 'Outfit', 68, 500, .628, (.0, .015), (255, 250, 240)), ('you change the ending.', 926, 990, 'Outfit', 68, 500, .628, (.0, .015), (255, 250, 240)),
         ('GIVE EVERY SHILLING', 1244, 1343, 'Outfit', 50, 600, .600, (.10, .125), (255, 240, 212)), ('A PLAN', 1250, 1343, 'Outfit', 50, 600, .640, (.10, .125), (255, 240, 212)),
         ('COMING SOON', 1288, 1343, 'Outfit', 34, 500, .706, (.42, .50), (232, 190, 110))]
def draw(txt, f, size, sp, col, y):
    ws = [f.getlength(c) for c in txt]; tot = sum(ws) + sp * size * (len(txt) - 1); m = Image.new('L', (W * 2, 260), 0); d = ImageDraw.Draw(m); x = (W - tot / 2 / 1) if False else (W * 2 - tot) / 2
    for c, w in zip(txt, ws): d.text((x, 130), c, font=f, fill=255, anchor='lm'); x += w + sp * size
    return np.asarray(m.resize((W, 130), Image.LANCZOS), np.float32) / 255
FT = {(k, s, w): font(k, s * 2, w) for _, _, _, k, s, w, _, _, _ in LINES}
def overlay(img, f):
    if f < 50: img = (img * ss((f - 22) / 28)).astype(np.uint8)          # the card stands on black, then the coin comes up out of it
    for txt, a, b, k, s, w, y, (t0, t1), col in LINES:
        if not a <= f <= b: continue
        al = ss((f - a + 1) / 9) * (1 if b >= 1343 else ss((b - f + 1) / 7)) * (1 - ss((f - 1326) / 16)); m = draw(txt, FT[(k, s, w)], s * 2, t0 + (t1 - t0) * (f - a) / (b - a), col, y); y0 = int(y * H) - 65
        big = np.zeros((290, W), np.float32); big[80:210] = m; sh = np.asarray(Image.fromarray((big * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(22)), np.float32) / 255; sh = np.clip(sh * 1.9, 0, .62) * al
        r = img[y0 - 80:y0 + 210].astype(np.float32); r *= 1 - sh[..., None]; mm = (big * al)[..., None]; img[y0 - 80:y0 + 210] = np.clip(r * (1 - mm) + np.array(col, np.float32) * mm, 0, 255).astype(np.uint8)
    return img
if __name__ == '__main__':
    if PIC == 'seg':
        lst = W_ + '/seg/list.txt'; open(lst, 'w').write(''.join(f"file '{p}'\n" for p in sorted(glob.glob(W_ + '/seg/[0-9]*.mp4')))); inp = ['-f', 'concat', '-safe', '0', '-i', lst]
    else: inp = ['-i', PIC]
    r = subprocess.Popen(['ffmpeg', '-v', 'error', *inp, '-vf', f'fps={FPS},scale={W}:{H}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    w = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', SND, '-vf', 'noise=c0s=3:c0f=t+u,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-t', str(N / FPS), '-movflags', '+faststart', OUT], stdin=subprocess.PIPE); n = 0
    while (b := r.stdout.read(W * H * 3)): img = np.frombuffer(b, np.uint8).reshape(H, W, 3).copy(); w.stdin.write(overlay(img, n).tobytes()); n += 1
    w.stdin.close(); w.wait(); print(n, 'frames')
