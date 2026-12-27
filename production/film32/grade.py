"""PAYDAY: turns the raw render into film: haze with depth, bloom, streaks, tone, colour.  frame(path, look) -> uint8 rgb"""
import numpy as np, cv2, OpenEXR
cv2.setNumThreads(1)
def load(p):
    ch = {}
    for part in OpenEXR.File(p, separate_channels=True).parts:
        for n, c in part.channels.items(): ch[n] = c.pixels
    g = lambda s: next(v for k, v in ch.items() if k.endswith(s)); rgb = np.stack([g('Combined.' + c) for c in 'RGB'], -1).astype(np.float32); m = [v for k, v in ch.items() if 'Mist' in k][0].astype(np.float32); return np.nan_to_num(rgb), (m[..., 0] if m.ndim == 3 else m)
BASE = dict(ex=1., haze=(.11, .035, .12), dens=.0036, floor=.0, bloom=.55, streak=.22, sat=1.12, lift=(.004, .002, .010), vig=.34, ca=1.2, sky=.92)
def agx(x):                                                                           # soft shoulder that keeps neon and gold saturated
    x = np.maximum(x, 0); L = x.max(-1, keepdims=True); s = L * (1 + L / 16) / (1 + L * .92); y = x * (s / np.maximum(L, 1e-6)); w = np.clip((L - 2.5) / 22, 0, .75); return y * (1 - w) + s * w
def grade(rgb, mist, **k):
    o = {**BASE, **k}; h, w = rgb.shape[:2]; q = w / 1080; z = mist * 600; f = (1 - np.exp(-z * o['dens']))[..., None] * .92; f = np.where(mist[..., None] > .985, f / .92 * o['sky'], f); x = rgb * (1 - f * .8) + np.array(o['haze'], np.float32) * f; x = x * o['ex']
    s = cv2.resize(np.minimum(x, 30), (w // 2, h // 2), interpolation=cv2.INTER_AREA); b = np.maximum(s - .75, 0); acc = 0; c = b
    for i, r in enumerate((3, 8, 20, 48)): rr = r * q; ds = max(1, int(rr // 4)); t = cv2.resize(b, (max(2, s.shape[1] // ds), max(2, s.shape[0] // ds)), interpolation=cv2.INTER_AREA); t = cv2.GaussianBlur(t, (0, 0), rr / ds); acc = acc + cv2.resize(t, (s.shape[1], s.shape[0]), interpolation=cv2.INTER_LINEAR) * (.42, .30, .20, .14)[i]
    hot = np.maximum(s - 5, 0); t = cv2.resize(hot, (s.shape[1] // 4, s.shape[0] // 2), interpolation=cv2.INTER_AREA); t = cv2.GaussianBlur(t, (0, 0), sigmaX=34 * q, sigmaY=.6); st = cv2.resize(t, (s.shape[1], s.shape[0])) * np.array((.5, .8, 1.5), np.float32)
    x = x + cv2.resize(acc * o['bloom'] + st * o['streak'], (w, h), interpolation=cv2.INTER_LINEAR); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = ((xx / w - .5) ** 2 + (yy / h - .5) ** 2 * 1.1); x = x * (1 - o['vig'] * d * 2)[..., None]
    y = agx(x); L = y @ np.array((.2126, .7152, .0722), np.float32); y = L[..., None] + (y - L[..., None]) * o['sat']; y = np.clip(y + np.array(o['lift'], np.float32), 0, 1); y = np.where(y <= .0031308, y * 12.92, 1.055 * y ** (1 / 2.4) - .055); y = y + .06 * (y - .5) * (1 - np.abs(2 * y - 1)) * 2
    if o['ca']: k_ = o['ca'] * q; sh = lambda c, s_: cv2.warpAffine(c, np.float32([[1 + s_ * k_ / w * 2, 0, -s_ * k_], [0, 1 + s_ * k_ / w * 2, -s_ * k_ * h / w]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); y = np.dstack([sh(y[..., 0], 1), y[..., 1], sh(y[..., 2], -1)])
    return np.clip(y, 0, 1)
if __name__ == '__main__':
    import sys, glob; fs = sys.argv[2:]; ims = []
    from shots import SHOTS
    for p in fs: k = int(p[-8:-4]); ims.append((grade(*load(p), **next(s.look for s in SHOTS if s.a <= k < s.b)) * 255 + .5).astype(np.uint8))
    n = len(ims); c = min(n, 6); h, w = ims[0].shape[:2]; can = np.zeros(((n + c - 1) // c * h, c * w, 3), np.uint8); [can.__setitem__((slice(i // c * h, i // c * h + h), slice(i % c * w, i % c * w + w)), im) for i, im in enumerate(ims)]; k = min(1, 2000 / can.shape[1]); cv2.imwrite(sys.argv[1], cv2.resize(can, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)[..., ::-1], [1, 90])
