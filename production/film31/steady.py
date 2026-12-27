"""Takes the crawl out of fine metal and wood grain: each frame is averaged with its two neighbours on either side, moved along the picture's own motion.
Where a neighbour does not match (fast motion, a cut, a hidden edge) it is left out, so nothing smears.  usage: python3 steady.py in.mp4 out.mp4 [first frame] [count]"""
import sys, subprocess, numpy as np, cv2
cv2.setNumThreads(1); W, H = 1080, 1920; R = 2; SIG = 13.
def read(p, a=0, n=0):
    c = ['ffmpeg', '-v', 'error', *(['-ss', str(a / 24)] if a else []), '-i', p, *(['-frames:v', str(n)] if n else []), '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-']; r = subprocess.Popen(c, stdout=subprocess.PIPE)
    while len(b := r.stdout.read(W * H * 3)) == W * H * 3: yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
G = np.mgrid[0:H, 0:W].astype(np.float32); DIS = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
small = lambda x: cv2.resize(cv2.GaussianBlur(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), (0, 0), 2.4), (W // 2, H // 2), interpolation=cv2.INTER_AREA)
def steady(buf, i):
    me = buf[i][0]; ms = buf[i][1]; mf = me.astype(np.float32); acc = mf.copy(); ws = np.ones((H, W, 1), np.float32)
    for j in range(max(0, i - R), min(len(buf), i + R + 1)):
        if j == i: continue
        f = DIS.calc(ms, buf[j][1], None); f = cv2.resize(cv2.GaussianBlur(f, (0, 0), 3), (W, H)) * 2; w = cv2.remap(buf[j][0], G[1] + f[..., 0], G[0] + f[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
        d = cv2.GaussianBlur(w - mf, (0, 0), 3.5); e = np.sqrt((d ** 2).sum(2)); k = np.exp(-(e / SIG * 2.4) ** 2)[..., None]; k *= np.exp(-(np.hypot(f[..., 0], f[..., 1]) / 26) ** 2)[..., None]; acc += w * k; ws += k
    return np.clip(acc / ws + .5, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    a, n = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 0)
    w = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', sys.argv[2]], stdin=subprocess.PIPE)
    buf = []; k = 0; done = 0
    for x in read(sys.argv[1], a, n):
        buf.append((x, small(x)))
        while k + R < len(buf): w.stdin.write(steady(buf, k).tobytes()); done += 1; k += 1; (buf.pop(0), k := k - 1) if k > R else None
    while k < len(buf): w.stdin.write(steady(buf, k).tobytes()); done += 1; k += 1
    w.stdin.close(); w.wait(); print(sys.argv[1], done, 'frames')
