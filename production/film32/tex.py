"""PAYDAY: paints every surface (house fronts, shops, signs, the matatu, road, coin).  usage: python3 tex.py <outdir>"""
import sys, os, numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
O = sys.argv[1]; os.makedirs(O, exist_ok=True); R = np.random.default_rng(7); FD = '/mnt/skills/examples/canvas-design/canvas-fonts/'
F = lambda n, s: ImageFont.truetype(FD + n + '.ttf', s)
def save(im, n): im.save(f'{O}/{n}.png', compress_level=1)
def glow(im, r, k=1.): b = im.filter(ImageFilter.GaussianBlur(r)); return Image.fromarray(np.clip(np.asarray(im, np.float32) + np.asarray(b, np.float32) * k, 0, 255).astype(np.uint8))
def noise(h, w, cells, seed=0):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); a = 1.
    for c in cells: out += a * np.asarray(Image.fromarray(r.random((max(2, h // c), max(2, w // c))).astype(np.float32)).resize((w, h), Image.BICUBIC)); a *= .55
    return (out - out.min()) / (out.max() - out.min())
# ---- house fronts: colour, light, and gloss.  8 bays x 16 floors in 1024 x 2048
def facade(k, wall, frame, lit, warm, bay=(.1, .16), band=None):
    W, H, bw, fh = 1024, 2048, 128, 128; c = Image.new('RGB', (W, H), wall); e = Image.new('RGB', (W, H)); g = Image.new('L', (W, H), 150); dc, de, dg = map(ImageDraw.Draw, (c, e, g)); r = np.random.default_rng(100 + k)
    for fl in range(16):
        y = fl * fh; floor_on = r.random() < .16; flc = r.random()
        if band: dc.rectangle([0, y, W, y + 22], fill=band)
        for b in range(8):
            x = b * bw; x0, x1, y0, y1 = x + bw * bay[0], x + bw * (1 - bay[0]), y + fh * bay[1] + 14, y + fh * .9
            dc.rectangle([x0 - 5, y0 - 5, x1 + 5, y1 + 5], fill=frame); dc.rectangle([x0, y0, x1, y1], fill=(10, 13, 20)); dg.rectangle([x0, y0, x1, y1], fill=18)
            if floor_on or r.random() < lit:
                t = flc if floor_on else r.random(); col = np.array((255, 176, 84) if t < warm else (150, 205, 255) if t < .93 else (255, 90, 200), float) * r.uniform(.35, 1.)
                w, h = int(x1 - x0), int(y1 - y0); yy = np.linspace(1, .35, h)[:, None]; p = np.ones((h, w)) * yy * (.8 + .2 * r.random((1, w)))
                if r.random() < .5: a = int(w * r.uniform(.12, .4)); p[:, :a] *= .3; p[:, w - a // 2:] *= .3                    # curtains
                for _ in range(r.integers(0, 4)): a, q = r.integers(0, w - 8), r.integers(h // 3, h - 4); p[q:, a:a + r.integers(6, 26)] *= .25   # furniture and people
                e.paste(Image.fromarray(np.clip(p[..., None] * col, 0, 255).astype(np.uint8)), (int(x0), int(y0)))
            de.line([(x0 + x1) / 2, y0, (x0 + x1) / 2, y1], fill=(0, 0, 0), width=4); dc.line([(x0 + x1) / 2, y0, (x0 + x1) / 2, y1], fill=frame, width=4)
            if r.random() < .13: dc.rectangle([x0 + 8, y1 - 26, x0 + 48, y1 + 4], fill=(120, 120, 118)); de.rectangle([x0 + 8, y1 - 26, x0 + 48, y1 + 4], fill=0)
    n = noise(H, W, (256, 64, 16, 4), k)[..., None]; streak = noise(H, W, (128, 32), k + 50); streak = np.repeat(streak.mean(0, keepdims=True), H, 0)[..., None]
    a = np.asarray(c, np.float32) * (.55 + .45 * n) * (.7 + .5 * streak); save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), f'f{k}_c'); save(e, f'f{k}_e'); save(g, f'f{k}_r')
facade(0, (92, 84, 78), (40, 38, 36), .34, .72, band=(58, 54, 50)); facade(1, (30, 38, 50), (14, 17, 22), .42, .3, (.03, .04)); facade(2, (120, 92, 70), (60, 44, 34), .3, .85, (.18, .2), (150, 120, 92))
facade(3, (52, 56, 60), (22, 24, 26), .5, .55, (.05, .12), (30, 32, 36)); facade(4, (128, 122, 112), (70, 66, 60), .26, .8, (.24, .16)); facade(5, (20, 24, 32), (8, 9, 12), .3, .2, (.02, .02))
# ---- shop fronts, 8 across
SHOPS = [('HARDWARE', (255, 150, 30)), ('CHEMIST', (40, 255, 140)), ('SALON', (255, 50, 170)), ('HOTEL', (255, 60, 40)), ('PHONES', (40, 190, 255)), ('BUTCHERY', (255, 40, 50)), ('CAFE', (255, 200, 60)), ('ELECTRONICS', (120, 90, 255))]
W, H = 4096, 512; c = Image.new('RGB', (W, H), (40, 38, 38)); e = Image.new('RGB', (W, H)); dc, de = ImageDraw.Draw(c), ImageDraw.Draw(e)
for i, (t, col) in enumerate(SHOPS):
    x = i * 512; de.rectangle([x + 14, 16, x + 498, 118], fill=tuple(int(v * .16) for v in col)); s = 84
    while F('BigShoulders-Bold', s).getlength(t) > 440: s -= 4
    de.text((x + 256, 66), t, font=F('BigShoulders-Bold', s), fill=col, anchor='mm')
    if i % 3 == 2:
        for y in range(136, 500, 14): dc.rectangle([x + 20, y, x + 492, y + 9], fill=(74, 78, 84))
    else:
        p = np.zeros((360, 468, 3), np.float32); base = np.array([(255, 210, 150), (210, 235, 255), (255, 190, 120)][i % 3], np.float32); p[:] = base * np.linspace(1, .4, 360)[:, None, None] * .75
        for sh in range(4):
            for q in range(18): h = R.integers(30, 66); a = 6 + q * 26; y = 80 + sh * 78; p[y - h + 20:y + 20, a:a + 20] *= np.array(R.uniform(.12, 1., 3), np.float32)
        p[:, 226:240] *= .05; e.paste(Image.fromarray(p.clip(0, 255).astype(np.uint8)), (x + 22, 138))
save(c, 'shop_c'); save(glow(e, 7, .8), 'shop_e')
# ---- signs
SIGNS = [('HOTEL', (255, 40, 60)), ('OPEN 24', (40, 255, 190)), ('CINEMA', (255, 210, 60)), ('RADIO', (60, 170, 255)), ('GYM', (255, 70, 200)), ('TAILOR', (255, 140, 40)), ('GRILL', (255, 70, 30)), ('BOOKS', (120, 255, 90)), ('DENTIST', (90, 230, 255)), ('NIGHT BUS', (190, 90, 255))]
for i, (t, col) in enumerate(SIGNS):
    im = Image.new('RGB', (256, 1024), tuple(int(v * .07) for v in col)); d = ImageDraw.Draw(im); d.rounded_rectangle([14, 14, 242, 1010], 34, outline=col, width=10); L = t.replace(' ', ''); st = 930 / len(L)
    for j, ch in enumerate(L): d.text((128, 47 + st * (j + .5)), ch, font=F('EricaOne-Regular' if i % 2 else 'BigShoulders-Bold', int(min(190, st * 1.02))), fill=col if j % 1 == 0 else (255, 255, 255), anchor='mm')
    save(glow(im, 12, .9), f'sign{i}')
def word(t, col, n, font='EricaOne-Regular', W=1024, H=384, s=300):
    im = Image.new('RGB', (W, H), tuple(int(v * .05) for v in col)); d = ImageDraw.Draw(im)
    while F(font, s).getlength(t) > W * .86: s -= 6
    d.rounded_rectangle([12, 12, W - 12, H - 12], 40, outline=col, width=12); d.text((W / 2, H / 2), t, font=F(font, s), fill=tuple(int(v + (255 - v) * .35) for v in col), anchor='mm'); save(glow(im, 16, 1.), n)
word('WELCOME', (255, 60, 190), 'bb0'); word('FRESH JUICE', (120, 255, 60), 'bb1'); word('BIG SALE', (255, 60, 40), 'bb2'); word('CITY FM', (40, 200, 255), 'bb3')
# ---- the matatu: painted sides, front and back.  colour + light + gloss
Y = (255, 205, 0); PK = (255, 30, 140); CY = (0, 220, 255); PU = (92, 20, 190)
def side():
    W, H = 2880, 1160; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u = xx / W + yy / H * .25
    k = np.clip(u, 0, 1)[..., None]; a = np.array((255, 20, 120.)) * (1 - k) + np.array((70, 10, 200.)) * k; a = np.where(((xx - yy * .8) % 420 < 150)[..., None] & (yy > 560)[..., None], a * .62, a)
    c = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(c); r = np.random.default_rng(3)
    for y in range(600, 1160, 22):                                                    # halftone
        for x in range(0, W, 22): s = 9 * max(0, (y - 600) / 560) * (.5 + .5 * np.sin(x / 260)); d.ellipse([x - s, y - s, x + s, y + s], fill=(20, 4, 50))
    for _ in range(26):                                                               # splashes
        x, y, s = r.integers(0, W), r.integers(520, 1100), r.integers(10, 60); q = [Y, CY, (255, 255, 255), PK][r.integers(4)]; d.ellipse([x - s, y - s, x + s, y + s], fill=q)
        for _ in range(8): an = r.uniform(0, 6.3); l = s * r.uniform(1.2, 2.4); z = s * .16; d.ellipse([x + l * np.cos(an) - z, y + l * np.sin(an) - z, x + l * np.cos(an) + z, y + l * np.sin(an) + z], fill=q)
    d.rectangle([0, 505, W, 548], fill=Y)
    for x in range(0, W, 86): d.polygon([(x, 505), (x + 43, 505), (x + 23, 548), (x - 20, 548)], fill=(16, 12, 20))
    t = Image.new('L', (W, 620), 0); td = ImageDraw.Draw(t); f = F('EricaOne-Regular', 520); td.text((W / 2 - 40, 300), 'PAYDAY', font=f, fill=255, anchor='mm'); t = t.transform((W, 620), Image.AFFINE, (1, .28, -90, 0, 1, 0), Image.BICUBIC)
    big = t.filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(3)).point(lambda v: 255 if v > 110 else 0); mid = t.filter(ImageFilter.MaxFilter(17))
    c.paste((12, 4, 30), (18, 552), big); c.paste((12, 4, 30), (0, 536), big); c.paste((255, 255, 255), (0, 536), mid); gr = np.linspace(0, 1, 620)[:, None, None]; g = (np.array((255, 244, 60.)) * (1 - gr) + np.array((255, 96, 0.)) * gr) * np.ones((620, W, 3)); c.paste(Image.fromarray(g.astype(np.uint8)), (0, 536), t)
    e = Image.new('RGB', (W, H)); de = ImageDraw.Draw(e); g = Image.new('L', (W, H), 60); dg = ImageDraw.Draw(g)
    d.rectangle([0, 0, W, 96], fill=(14, 8, 26)); de.text((W / 2, 50), 'GOLD RUSH  •  GOLD RUSH  •  GOLD RUSH', font=F('Boldonse-Regular', 38), fill=(255, 190, 40), anchor='mm')
    n = 7
    for i in range(n):                                                                # windows with a party inside
        x0 = 150 + i * 372; x1 = x0 + 344; d.rounded_rectangle([x0, 118, x1, 476], 34, fill=(8, 6, 14)); w, h = x1 - x0 - 16, 342; v = np.linspace(1, .25, h)[:, None, None] * np.array([(170, 40, 255), (255, 30, 150), (40, 120, 255)][i % 3], np.float32) * np.ones((h, w, 3)); p = Image.fromarray(v.clip(0, 255).astype(np.uint8)); pd = ImageDraw.Draw(p)
        for q in range(2): hx = 90 + q * 150 + r.integers(-14, 14); hy = 160 + r.integers(-24, 24); pd.ellipse([hx - 40, hy - 48, hx + 40, hy + 48], fill=(8, 4, 16)); pd.rounded_rectangle([hx - 74, hy + 44, hx + 74, h + 40], 40, fill=(8, 4, 16)); (pd.line([hx + 50, hy + 80, hx + 84, hy - 90], fill=(8, 4, 16), width=26) if r.random() < .6 else None)
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w, h], 28, fill=255); e.paste(p, (x0 + 8, 126), m); dg.rounded_rectangle([x0, 118, x1, 476], 34, fill=8)
    for x in range(8, W, 30): de.ellipse([x - 6, 484, x + 6, 496], fill=CY); de.ellipse([x - 6, 100, x + 6, 112], fill=PK)
    e = ImageChops.add(glow(e, 10, .5), Image.fromarray((np.asarray(c, np.float32) * .34 * (yy > 500)[..., None]).astype(np.uint8))); return c, e, g
c, e, g = side(); save(c, 'mat_c'); save(e, 'mat_e'); save(g, 'mat_r')
def front(back=False):
    W, H = 920, 1160; c = Image.new('RGB', (W, H), PU if back else (255, 20, 120)); d = ImageDraw.Draw(c); e = Image.new('RGB', (W, H)); de = ImageDraw.Draw(e); g = Image.new('L', (W, H), 60); dg = ImageDraw.Draw(g)
    d.rectangle([0, 0, W, 190], fill=(12, 8, 22)); de.text((W / 2, 98), 'PAYDAY', font=F('Boldonse-Regular', 92), fill=(255, 190, 30), anchor='mm'); d.rounded_rectangle([44, 206, W - 44, 610], 50, fill=(6, 7, 12)); dg.rounded_rectangle([44, 206, W - 44, 610], 50, fill=6)
    v = np.linspace(.15, .9, 380)[:, None, None] * np.array((150, 30, 255), np.float32) * np.ones((380, W - 112, 3)); p = Image.fromarray(v.astype(np.uint8)); pd = ImageDraw.Draw(p)
    if not back:
        pd.ellipse([520, 130, 610, 240], fill=(6, 3, 14)); pd.rounded_rectangle([470, 230, 660, 420], 50, fill=(6, 3, 14)); pd.arc([500, 280, 700, 480], 180, 360, fill=(6, 3, 14), width=22)
    m = Image.new('L', p.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, *p.size], 40, fill=255); e.paste(p, (56, 218), m)
    d.rectangle([0, 640, W, 684], fill=Y)
    for x in range(0, W, 86): d.polygon([(x, 640), (x + 43, 640), (x + 23, 684), (x - 20, 684)], fill=(16, 12, 20))
    if back: d.text((W / 2, 820), 'GOLD RUSH', font=F('EricaOne-Regular', 150), fill=(255, 220, 40), anchor='mm', stroke_width=12, stroke_fill=(12, 4, 30)); [de.rounded_rectangle([x, 930, x + 150, 1010], 20, fill=(255, 10, 10)) for x in (50, W - 200)]
    else:
        d.rounded_rectangle([210, 740, W - 210, 960], 30, fill=(10, 10, 14))
        for y in range(760, 950, 32): de.rectangle([236, y, W - 236, y + 9], fill=(0, 190, 255))
        for x in (112, W - 112): d.ellipse([x - 92, 760, x + 92, 944], fill=(20, 20, 26)); de.ellipse([x - 74, 778, x + 74, 926], outline=(255, 255, 255), width=20); de.ellipse([x - 40, 812, x + 40, 892], fill=(255, 250, 235))
    d.rectangle([0, 1040, W, H], fill=(18, 16, 22)); save(c, 'mb_c' if back else 'mf_c'); save(glow(e, 12, .6), 'mb_e' if back else 'mf_e'); save(g, 'mb_r' if back else 'mf_r')
front(); front(True)
# ---- wet road: 14 m wide, 28 m long
W, H = 1024, 2048; n = noise(H, W, (256, 96, 32, 8), 11); fine = np.random.default_rng(5).random((H, W)).astype(np.float32); pud = np.clip((n - .47) * 5, 0, 1); a = (24 + 16 * fine + 10 * n)[..., None] * np.array((1, 1, 1.06)); c = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(c)
for y in range(0, H, 512): d.rectangle([505, y, 519, y + 270], fill=(196, 196, 186))
d.rectangle([26, 0, 36, H], fill=(200, 160, 30)); d.rectangle([W - 36, 0, W - 26, H], fill=(200, 160, 30)); a = np.asarray(c, np.float32) * (.72 + .28 * fine[..., None]); save(Image.fromarray(a.astype(np.uint8)), 'road_c'); save(Image.fromarray(np.clip(150 * (1 - pud) + 8 + 50 * fine * (1 - pud), 0, 255).astype(np.uint8)), 'road_r'); save(Image.fromarray(np.clip(fine * 120 * (1 - pud) + 60 * n + 40 * (1 - pud), 0, 255).astype(np.uint8)), 'road_h')
# ---- the coin: height map
S = 1024; im = Image.new('L', (S, S), 96); d = ImageDraw.Draw(im); d.ellipse([8, 8, S - 8, S - 8], fill=215); d.ellipse([70, 70, S - 70, S - 70], fill=100); f = F('BigShoulders-Bold', 74)
for i in range(72): an = i / 72 * 2 * np.pi; x, y = S / 2 + 424 * np.cos(an), S / 2 + 424 * np.sin(an); d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=205)
d.text((S / 2, S / 2 - 40), '1', font=F('IBMPlexSerif-Bold', 560), fill=225, anchor='mm'); d.text((S / 2, S - 228), 'SHILLING', font=F('BigShoulders-Bold', 110), fill=225, anchor='mm'); save(im.filter(ImageFilter.GaussianBlur(3)), 'coin_h')
