"""31 Days: every surface, painted in numbers (engraved ivory, struck coin, walnut, night city, phone screens). usage: python3 tex.py <workdir>"""
import sys, os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as edt
OUT = sys.argv[1] + '/tex'; os.makedirs(OUT, exist_ok=True); FT = '/mnt/skills/examples/canvas-design/canvas-fonts/'
HERE = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(31)
F = lambda n, s: ImageFont.truetype(FT + n, s)
def noise(h, w, sy, sx, seed=0): r = np.random.default_rng(seed); x = G(r.standard_normal((h, w)), (sy, sx), mode='wrap'); return x / x.std()
def rgba(name, a): a = np.asarray(a); Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype(np.uint8) if a.dtype != np.uint8 else a).save(f'{OUT}/{name}.png')
def normal(name, hgt):
    """height in texels -> 16-bit tangent normal map (u right, v up)"""
    gy, gx = np.gradient(hgt); n = np.dstack([-gx, gy, np.ones_like(hgt)]); n /= np.linalg.norm(n, axis=2)[..., None]; np.save(f'{OUT}/{name}.npy', ((np.dstack([n, np.ones_like(hgt)]) * .5 + .5) * 65535 + .5).astype('<u2'))
DAYS = ['PAYDAY', 'RENT', 'SHOPPING', 'FARE', 'POWER', 'WATER', 'WI-FI', 'LUNCH', 'SCHOOL FEES', 'AIRTIME', 'FAMILY', 'FUEL', 'FARE', 'GAS', 'BIRTHDAY', 'LOAN', 'CLINIC', 'LUNCH', 'AIRTIME', 'WEDDING', 'FARE', 'REPAIRS', 'SHOES', 'LUNCH', 'DATA', 'FARE', 'LOAN', 'AIRTIME', 'LUNCH', 'FARE', 'BROKE', 'SAVED']
def domino(i):
    w, h = 768, 1536; SS = 2; im = Image.new('L', (w * SS, h * SS)); d = ImageDraw.Draw(im); num = str(min(i, 30) + 1); f = F('Gloock-Regular.ttf', 620 * SS)
    b = d.textbbox((0, 0), num, font=f); fw = b[2] - b[0]
    if fw > 590 * SS: f = F('Gloock-Regular.ttf', int(620 * SS * 590 * SS / fw)); b = d.textbbox((0, 0), num, font=f)
    d.text((w * SS / 2 - (b[0] + b[2]) / 2, 450 * SS - (b[1] + b[3]) / 2), num, 255, font=f)
    m1 = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.; im = Image.new('L', (w * SS, h * SS)); d = ImageDraw.Draw(im)
    s = 210 if len(DAYS[i]) < 7 else 150; ws = DAYS[i].split(' '); f = F('BigShoulders-Bold.ttf', s * SS)
    while max(d.textlength(x, font=f) for x in ws) > 560 * SS: s -= 4; f = F('BigShoulders-Bold.ttf', s * SS)
    if len(DAYS[i]) < 5: s = 250; f = F('BigShoulders-Bold.ttf', s * SS)
    for j, x in enumerate(ws): d.text((w * SS / 2, (1190 + (j - (len(ws) - 1) / 2) * s * .98) * SS), x, 255, font=f, anchor='mm')
    d.rounded_rectangle((110 * SS, 862 * SS, 300 * SS, 874 * SS), 6 * SS, fill=255); d.rounded_rectangle((468 * SS, 862 * SS, 658 * SS, 874 * SS), 6 * SS, fill=255)
    m2 = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.; m = np.maximum(m1, m2)
    vein = .5 * noise(h, w, 60, 5, i) + .5 * noise(h, w, 14, 1.4, 99 + i); base = np.array([.905, .862, .765]) * (1 + .018 * vein[..., None]) * (1 - .02 * np.tanh(noise(h, w, 260, 90, 7 + i))[..., None])
    red = i == 30; gold = i == 0; ink = np.array([.62, .06, .05] if red else [.02, .42, .17] if i == 31 else [1., .80, .42] if gold else [.055, .05, .055]); al = base * (1 - m[..., None]) + ink * m[..., None]
    grime = np.clip(G(m, 7) - m * .5, 0, 1); al *= 1 - .22 * grime[..., None] * (1 - m[..., None])
    rgba(f'dom{i:02d}', np.dstack([al, np.ones((h, w))])); depth = np.clip(edt(m > .5) / 9, 0, 1); hg = -6.5 * G(depth ** .6, 1.2) + .05 * vein + .10 * noise(h, w, 1, 1, i)
    normal(f'dom{i:02d}n', hg); rgba(f'dom{i:02d}e', np.dstack([m] * 3 + [np.ones((h, w))])); r = np.clip(.30 + .04 * noise(h, w, 40, 30, 3 + i) + (.02 if gold else .12) * m, .1, 1)
    rgba(f'dom{i:02d}r', np.dstack([r, r, r, np.ones((h, w))]))
    if gold: rgba('dom00m', np.dstack([m] * 3 + [np.ones((h, w))]))
def coin():
    """the struck face of the last shilling, as a height map from 0 to 1"""
    n = 2048; SS = 1; im = Image.new('L', (n, n)); d = ImageDraw.Draw(im); c = n / 2; f = F('Gloock-Regular.ttf', 900); d.text((c, c - 40), '1', 255, font=f, anchor='mm'); one = np.asarray(im) / 255.
    im = Image.new('L', (n, n)); d = ImageDraw.Draw(im); d.text((c, c + 470), 'SHILLING', 255, font=F('BigShoulders-Bold.ttf', 210), anchor='mm')
    def leaf(cx, cy, ang, L, Wd):
        t = np.linspace(0, np.pi, 40); x = np.r_[np.linspace(0, L, 40), np.linspace(L, 0, 40)]; y = np.r_[Wd * np.sin(t), -Wd * np.sin(t)]; a = np.radians(ang); d.polygon([(cx + X * np.cos(a) - Y * np.sin(a), cy + X * np.sin(a) + Y * np.cos(a)) for X, Y in zip(x, y)], fill=255)
    for sgn in (-1, 1):
        for j in range(5): a = np.radians(90 - sgn * (52 + j * 21)); R = 520; leaf(c + R * np.cos(a) * 1.0, c - 40 + R * np.sin(a), np.degrees(a) - sgn * 62, 170, 34)
    word = np.asarray(im) / 255.; ring = Image.new('L', (n, n)); txt = 'EVERY SHILLING COUNTS  •  EVERY SHILLING COUNTS  •  '; f = F('BigShoulders-Bold.ttf', 128)
    probe = ImageDraw.Draw(ring); wd = [probe.textlength(ch, font=f) + 16 for ch in txt]; tot = sum(wd); a = 0; R = 800
    for ch, w in zip(txt, wd):
        g = Image.new('L', (260, 260)); ImageDraw.Draw(g).text((130, 130), ch, 255, font=f, anchor='mm'); th = 2 * np.pi * (a + w / 2) / tot; g = g.rotate(-np.degrees(th), Image.BICUBIC); ring.paste(Image.new('L', g.size, 255), (int(c + R * np.sin(th) - 130), int(c - R * np.cos(th) - 130)), g); a += w
    rg = np.asarray(ring) / 255.; pill = lambda m, w: np.clip(edt(m > .5) / w, 0, 1) ** .55
    yy, xx = np.mgrid[0:n, 0:n]; rr = np.hypot(xx - c + .5, yy - c + .5) / c; hg = np.maximum.reduce([pill(one, 46) * 1., pill(word, 22) * .7, pill(rg, 16) * .7]); hg = G(hg, 2.2)
    bead = np.zeros((n, n)); 
    for k in range(96): t = 2 * np.pi * k / 96; cv2.circle(bead, (int(c + 905 * np.sin(t)), int(c - 905 * np.cos(t))), 15, 1, -1)
    hg = np.maximum(hg, G(pill(bead, 15), 1.5) * .6); hg += .012 * noise(n, n, 1.2, 1.2, 5) + .02 * noise(n, n, 160, 160, 6); scr = np.zeros((n, n), np.float32)
    for _ in range(260): x, y, t, L = rng.uniform(0, n), rng.uniform(0, n), rng.uniform(0, np.pi), rng.uniform(40, 420); cv2.line(scr, (int(x), int(y)), (int(x + L * np.cos(t)), int(y + L * np.sin(t))), float(rng.uniform(.1, .6)), 1, cv2.LINE_AA)
    np.save(f'{OUT}/coin_h.npy', hg.astype(np.float32)); wear = G(hg, 10); al = np.array([1., .745, .335]) * (.72 + .28 * np.clip(hg / .5, 0, 1))[..., None] * (1 - .32 * np.clip(wear - hg, 0, .5)[..., None] * 2)
    rgba('coin', np.dstack([np.clip(al, 0, 1) ** (1 / 2.2), np.ones((n, n))])); ro = np.clip(.20 - .06 * hg + .25 * np.clip(wear - hg, 0, 1) + .12 * scr + .03 * noise(n, n, 60, 60, 9), .07, 1); rgba('coinr', np.dstack([ro] * 3 + [np.ones((n, n))]))
    normal('coinn', cv2.resize((hg * 14 - .8 * scr).astype(np.float32), (1024, 1024), interpolation=cv2.INTER_AREA) * .9)
def wood():
    n = 4096; y, x = np.mgrid[0:n, 0:n] / n; warp = .030 * noise(n, n, 900, 230, 1) + .004 * noise(n, n, 260, 60, 2); plank = np.floor(x * 5 + .001); sh = np.array([.0, .37, .71, .22, .55])[plank.astype(int) % 5]; tone = np.array([1., .82, 1.12, .9, 1.05])[plank.astype(int) % 5]
    u = x + warp * .6 + sh; ring = .5 + .5 * np.sin(2 * np.pi * (u * 34 + 1.6 * np.sin(2 * np.pi * (y + sh) + sh * 9) * .6)); fine = noise(n, n, 90, 1.1, 3); pore = noise(n, n, 26, .8, 4) > 2.1; pore = G(pore.astype(float), (5, .6)); g = np.clip(.34 * ring ** 1.6 + .42 * (fine * .25 + .5) + .06, 0, 1)
    dk, lt = np.array([.030, .0135, .0075]), np.array([.125, .058, .027]); al = (dk + (lt - dk) * g[..., None]) * tone[..., None] * (1 - .7 * np.clip(pore, 0, 1)[..., None]); e = np.abs((x * 5) % 1 - .5) * 2; seam = np.clip((e - .9955) / .0045, 0, 1); al *= 1 - .85 * seam[..., None]
    rgba('wood', np.dstack([np.clip(al, 0, 1) ** (1 / 2.2), np.ones((n, n))])); smear = np.clip(noise(n, n, 200, 260, 8) * .5, -1, 1); ro = np.clip(.27 + .05 * smear + .06 * (1 - g) + .25 * pore + .3 * seam, .08, 1); rgba('woodr', np.dstack([ro] * 3 + [np.ones((n, n))])[::2, ::2])
    normal('woodn', cv2.resize((g * .5 - pore * 1.3 - seam * 5).astype(np.float32), (2048, 2048), interpolation=cv2.INTER_AREA) * .5)
def city():
    """a high window over a city at night, already far out of focus; radiance, not colour"""
    w, h = 4096, 2048; sky = np.zeros((h, w, 3), np.float32); el = (90 - (np.arange(h) + .5) / h * 180)[:, None, None]; sky += np.array([.0035, .0055, .011], np.float32) * (np.exp(-np.abs(el - 4) / 26) + .12); sky += np.array([.03, .013, .005], np.float32) * np.exp(-((el - 1) / 5) ** 2); sky[el[:, 0, 0] < -2] *= .25
    pal = [((1., .55, .20), 5), ((1., .72, .42), 4), ((.75, .88, 1.), 2.2), ((.18, .75, .85), 1.3), ((1., .16, .08), 1.5), ((.2, .9, .45), .5)]; p = np.array([q[1] for q in pal]); p = p / p.sum()
    for _ in range(420):
        az = rng.uniform(0, w); e = abs(rng.normal(0, 11)) - 1.5 + rng.uniform(0, 1.5); r = rng.uniform(.45, 1.35) * w / 360; cy = (90 - e) / 180 * h; col = np.array(pal[rng.choice(len(pal), p=p)][0]) * rng.lognormal(.2, .85) * 1.1
        for off in (0, -w, w):
            x0, x1, y0, y1 = int(az + off - r - 2), int(az + off + r + 3), int(cy - r - 2), int(cy + r + 3); a, b = max(x0, 0), min(x1, w)
            if a >= b: continue
            yy, xx = np.mgrid[y0:y1, a:b]; q = np.hypot(xx - az - off, yy - cy); sky[y0:y1, a:b] += (np.clip(r - q, 0, 1) * (.75 + .25 * (q / r) ** 3))[..., None] * col
    cv2.imwrite(f'{OUT}/city.hdr', sky[::2, ::2, ::-1].copy()); np.save(f'{OUT}/city.npy', sky[::4, ::4])
def screens():
    w, h = 1080, 2338; yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx - w / 2) / w, (yy - h * .46) / w); g = np.clip(1 - r * .85, 0, 1)[..., None] ** 1.3; bg = np.array([.004, .10, .035]) + g * np.array([.03, .52, .19])
    lg = Image.open(f'{HERE}/../promo/assets/kibeti_logo.jpg').convert('RGB').resize((1664, 1636), Image.LANCZOS); a = np.asarray(lg).astype(float) / 255; grn = np.clip((np.min(a, 2) - .35) / .4, 0, 1); full = G(1 - grn, 1)       # green parts of the mark become white, white parts show the screen
    m = cv2.resize(full.astype(np.float32), (760, 747), interpolation=cv2.INTER_AREA); m[:18] = m[-18:] = 0; m[:, :10] = m[:, -10:] = 0; X0, Y0 = (w - 760) // 2, int(h * .46 - 373); M = np.zeros((h, w)); M[Y0:Y0 + 747, X0:X0 + 760] = m
    glow = G(M, 60); im = bg + glow[..., None] * np.array([.10, .35, .16]); im = im * (1 - M[..., None]) + np.array([1., 1., .97]) * M[..., None]; rgba('scr_logo', np.dstack([np.clip(im, 0, 1) ** (1 / 2.2), np.ones((h, w))]))
    ap = Image.open(f'{sys.argv[1]}/../m3d/app_d.png').convert('RGB'); ap = ap.resize((w, round(ap.height * w / ap.width)), Image.LANCZOS); H2 = ap.height; can = Image.new('RGB', (w, h), ap.getpixel((8, 8))); can.paste(ap, (0, h - H2)); d = ImageDraw.Draw(can); 
    if h > H2:
        top = np.asarray(ap)[:1].repeat(h - H2, 0); can.paste(Image.fromarray(top), (0, 0))
    A = np.asarray(can) / 255.; L_ = A.min(2, keepdims=True); A = np.clip(A * (1 - .75 * np.clip(1 - L_, 0, 1) ** .7 * (A.max(2, keepdims=True) - L_ < .25)), 0, 1); rgba('scr_app', np.dstack([A, np.ones((h, w))]))
if __name__ == '__main__':
    from multiprocessing import Pool
    todo = [(coin, ()), (wood, ()), (city, ()), (screens, ())] + [(domino, (i,)) for i in range(32)]; want = sys.argv[2:]
    with Pool(4) as p: [r.get() for r in [p.apply_async(f, a) for f, a in todo if not want or f.__name__ in want]]
