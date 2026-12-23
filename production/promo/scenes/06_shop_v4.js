/* Promo 06 (v4 style): Shopping list & basket. Write the list and set a limit before the supermarket, punch in each shelf
   price as you pick; Kibeti adds it up, warns you near the limit, tells you what to put back, and saves it to your budget.
   Story : you meant to spend 2,000; the till says 2,200 -> at home: write the list, set a limit -> at the shop: punch in each
           price -> it adds up as you go -> a heads-up when close; over, what to put back -> pay, no surprises.
   Look  : the v4 system (Bricolage / Outfit / Instrument Serif, glass over drifting light, an always-moving camera).
   Colour: warm clay for the shock at the till -> cream + mint while you plan and shop -> leaf green as the basket fills ->
           amber turning clay for the warnings -> champagne gold for the win -> forest end card.
   Music : the series lo-fi bed (80.7 BPM) at -40.5 LUFS, started 6 beats earlier (10.90 s).  34.1 s
   App   : the latest build from mwalimubiashara.com/kibeti (Dec 2026): s8_shoplist (at home) and s8_shop2 (at the shop).
           Scanning is not ready yet (client), so prices are typed. Voice: one take + two re-voiced lines (1 and 2). */
(() => {
  const { el, css, show, P, eio, back, lerp, clamp, beat, voPlace, timemap } = PROMO;
  const io = eio, ex = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
  const C = { ink: '#1E2420', mute: '#5E6B62', cream: '#F6F0E6', clay: '#D9714E', clayD: '#B4532F', peach: '#F3B89A', mint: '#BFE3C8', sage: '#9CC5A6',
    green: '#26813E', emerald: '#1F7A47', forest: '#123A26', gold: '#E9B949', goldL: '#F6D77E', goldD: '#B8841C', champ: '#F7EAD0' };
  const F = { main: "'Bricolage Grotesque'", sup: "'Outfit'", acc: "'Instrument Serif'" };
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });

  // 6 beats for the list written at home. Scenes 3-6 run on their own clock, t - D, so their timings are the ones first set.
  const D = 4.49;
  // voice: one take, cut at its pauses and placed on the music's beats
  const { W, E } = voPlace([
    [0, 0, 4, .30], [0, 5, 8, 2.95],                  // You meant to spend two thousand. | The till says two thousand, two hundred.
    [1, 0, 1, 6.12], [1, 2, 11, 7.10], [1, 12, 15, 10.30],   // With Kibeti, | write your shopping list before you get to the supermarket, | and set your limit.
    [2, 0, 2, 12.10], [2, 3, 8, 13.00],                      // At the shop, | punch in each price as you pick.
    [0, 23, 30, 12.20 + D],                               // It adds up your basket as you go.
    [0, 31, 32, 15.25 + D], [0, 33, 37, 16.45 + D], [0, 38, 47, 17.85 + D],   // Getting close? | You get a heads-up. | Go over, and it tells you what to put back.
    [0, 48, 49, 21.20 + D], [0, 50, 54, 21.75 + D], [0, 55, 59, 23.85 + D],   // Pay, and | it's saved to your budget. | No surprises at the till.
    [0, 60, 62, 27.20 + D],                               // Download Kibeti now.
  ], c => cues.push(c));

  // scene cuts on the music's downbeats (bars every 2.97 s; the track breaks for a bar at 20.33)
  const W2 = (l, i) => W(l, i) - D;
  const T = { set: 5.99, shop: 11.98, shopEnd: 12.01 + D, adds: 12.01, warn: 15.0, pay: 20.996, end: 26.94, dur: 29.6 };      // adds..dur are on the t - D clock
  const H = .38;

  // ---------- building blocks ----------
  const $s = document.getElementById('stage');
  const mk = (html, parent) => el(html, parent);
  const glassCss = (dark = false) => dark
    ? 'background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.05));border:1.5px solid rgba(255,255,255,.22);backdrop-filter:blur(34px) saturate(160%);-webkit-backdrop-filter:blur(34px) saturate(160%);box-shadow:0 50px 120px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.25)'
    : 'background:linear-gradient(145deg,rgba(255,255,255,.62),rgba(255,255,255,.28));border:1.5px solid rgba(255,255,255,.75);backdrop-filter:blur(34px) saturate(170%);-webkit-backdrop-filter:blur(34px) saturate(170%);box-shadow:0 50px 120px rgba(40,30,10,.16),inset 0 1px 0 rgba(255,255,255,.9)';
  // a text line; size, font, colour, weight; words rise out of a mask
  const line = (parent, html, top, size, { f = F.main, c = C.ink, w = 800, ls = null, it = false, lh = 1.04 } = {}) => mk(
    `<div class="center" style="top:${top}px;font-family:${f};font-weight:${w};font-size:${size}px;letter-spacing:${ls ?? (f === F.main ? -size * .035 : 0)}px;line-height:${lh};color:${c};${it ? 'font-style:italic;' : ''}">${html}</div>`, parent);
  const wordsOf = html => html.split(' ').map(w => `<span class="wm"><span class="w">${w}</span></span>`).join(' ');
  const riseIn = (n, t, t0, d = .7, stag = .06) => [...n.querySelectorAll('.w')].forEach((w, i) => {
    const k = ex(P(t, t0 + i * stag, d)); w.style.transform = `translateY(${(1 - k) * 105}%) rotate(${(1 - k) * 5}deg)`; });
  const fadeUp = (n, t, t0, d = .6, dy = 36) => { const k = ex(P(t, t0, d)); n.style.opacity = k; n.style.transform = `translateY(${(1 - k) * dy}px)`; };

  // a scene layer: its own mesh-gradient light (so the glass inside it has something to frost) + content the camera films
  function layer(base, glows) {
    const L = mk(`<div class="abs" style="left:0;top:0;width:1080px;height:1920px;overflow:hidden;transform-origin:540px 960px"></div>`);
    L.bg = mk(`<div class="abs" style="left:-360px;top:-360px;width:1800px;height:2640px;background:${base}"></div>`, L);
    L.glows = glows.map(([c, r, x, y, o = .85]) => ({ n: mk(`<div class="abs" style="width:${r}px;height:${r}px;border-radius:50%;background:radial-gradient(circle,${c} 0%,${c}00 70%);opacity:${o}"></div>`, L.bg), r, x: x + 360, y: y + 360 }));
    L.c = mk(`<div class="abs" style="left:0;top:0;width:1080px;height:1920px;transform-origin:540px 960px"></div>`, L);
    return L;
  }
  // gentle, never-stopping camera: slow gimbal float + breathing + a tiny lift on the downbeats
  const float = t => ({ x: Math.sin(t * .31) * 12 + Math.sin(t * .83 + 1) * 4, y: Math.cos(t * .27) * 10 + Math.sin(t * .71) * 3,
    r: Math.sin(t * .23 + .5) * .35, b: beat(t) * .006 });
  // place a layer for its time window [a, b]: push in at a constant speed, zoom through its focus point on the way out
  function film(L, t, a, b, focus = [540, 960], push = .05) {
    const on = t > a - H && t < b + H; show(L, on); if (!on) return;
    const kin = a <= 0 ? 1 : io(P(t, a - H, 2 * H)), kout = io(P(t, b - H, 2 * H)), f = float(t);
    const s = (1 + push * P(t, a - H, b - a + 2 * H)) * lerp(.9, 1, kin) * (1 + kout * kout * .9) * (1 + f.b);
    const blur = (1 - kin) * 14 + kout * 16;
    L.style.transformOrigin = `${focus[0]}px ${focus[1]}px`;
    L.style.transform = `scale(${lerp(1, 1.0, 0) * (1 + kout * kout * .35)})`;
    L.style.opacity = a <= 0 ? 1 - clamp((kout - .45) * 2.2) : Math.min(clamp(kin * 1.8), 1 - clamp((kout - .45) * 2.2));
    L.style.filter = blur > .2 ? `blur(${blur.toFixed(1)}px)` : 'none';
    L.c.style.transform = `translate(${f.x}px, ${f.y}px) rotate(${f.r}deg) scale(${s})`;
    L.bg.style.transform = `translate(${f.x * .4}px, ${f.y * .4}px) scale(${1 + (s - 1) * .4})`;
    L.glows.forEach((g, i) => { g.n.style.transform = `translate(${g.x - g.r / 2 + Math.sin(t * .22 + i * 2.1) * 90}px, ${g.y - g.r / 2 + Math.cos(t * .19 + i * 1.3) * 80}px) scale(${1 + .08 * Math.sin(t * .4 + i)})`; });
  }
  // a frosted-glass frame holding a crop of a real app recording; region in app px (390 x 800), shown k times larger
  async function shotFrame(L, shot, [x0, y0, w, h], k, dark = false, pad = 26) {
    const meta = await (await fetch(`${window.ROOT}/${shot}/meta.json`)).json();
    const fr = mk(`<div class="abs" style="width:${w * k + pad * 2}px;height:${h * k + pad * 2}px;border-radius:${46 + pad}px;${glassCss(dark)};transform-origin:50% 50%"></div>`, L.c);
    const win = mk(`<div class="abs" style="left:${pad}px;top:${pad}px;width:${w * k}px;height:${h * k}px;border-radius:44px;overflow:hidden;background:#fff"><img style="position:absolute;left:${-x0 * k}px;top:${-y0 * k}px;width:${390 * k}px;height:${800 * k}px"></div>`, fr);
    const sheen = mk(`<div class="abs" style="inset:0;border-radius:${46 + pad}px;overflow:hidden;pointer-events:none"><div class="abs" style="top:-40%;width:38%;height:180%;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0));transform:rotate(18deg)"></div></div>`, fr);
    const img = win.firstChild; let cur = null;
    fr.at = async st => { let f = meta.frames[0]; for (const q of meta.frames) { if (q.t <= st) f = q; else break; }
      const src = `${window.ROOT}/${shot}/${f.f}`; if (src === cur) return; cur = src; await new Promise(r => { img.onload = r; img.onerror = r; img.src = src; }); };
    fr.W = w * k + pad * 2; fr.H = h * k + pad * 2; fr.win = win; fr.events = meta.events;
    fr.pt = (ax, ay) => [pad + (ax - x0) * k, pad + (ay - y0) * k];       // app point -> frame-local px
    // centre (cx, cy), scale, and a slow 3-D tilt so the glass catches the light
    fr.place = (t, cx, cy, s = 1, seed = 0) => { fr.cx = cx; fr.cy = cy;
      fr.style.transform = `translate(${cx - fr.W / 2}px, ${cy - fr.H / 2}px) perspective(2200px) rotateX(${Math.sin(t * .37 + seed) * 2.2}deg) rotateY(${Math.cos(t * .29 + seed) * 2.8}deg) scale(${s})`; };
    fr.sheen = (t, t0) => { const k = io(P(t, t0, 1.1)); sheen.firstChild.style.left = lerp(-50, 130, k) + '%'; sheen.style.opacity = k > 0 && k < 1 ? 1 : 0; };
    fr.ink = (ax, ay) => fr.pt(ax, ay);
    return fr;
  }
  // a tap: a soft ring that presses in and ripples out (frame-local px)
  const tapper = (parent, col = C.green) => { const n = mk(`<div class="abs" style="width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;background:${col}33;border:5px solid ${col};box-sizing:border-box;opacity:0;z-index:5"></div>`, parent);
    n.go = (t, taps) => { let o = 0; for (const [tt, x, y] of taps) { const k = (t - tt + .25) / .8; if (k >= 0 && k < 1) { o = 1; css(n, { left: x + 'px', top: y + 'px' });
      n.style.opacity = k < .3 ? k / .3 : (1 - k) * 1.4; n.style.transform = `scale(${k < .3 ? 1 - k * .7 : .79 + (k - .3) * 1.3})`; } } if (!o) n.style.opacity = 0; }; return n; };
  const fmt = v => Math.round(v).toLocaleString('en-US');

  // a gold outline around an app rectangle inside a shot frame
  const ringOn = (fr, col = C.gold) => mk(`<div class="abs" style="border:7px solid ${col};border-radius:28px;box-sizing:border-box;z-index:5;opacity:0;box-shadow:0 0 40px ${col}99"></div>`, fr);
  const ringAt = (ring, fr, [x, y, w, h], k, o) => { const [px, py] = fr.pt(x, y), s = fr.W ? (fr.W - 52) / (fr.win.offsetWidth || 1) : 1;
    css(ring, { left: px - 10 + 'px', top: py - 10 + 'px', width: w * fr.k + 20 + 'px', height: h * fr.k + 20 + 'px', opacity: o, transform: `scale(${lerp(1.12, 1, k)})` }); };
  // the till slip on the hook: the same basket the recording ends up with before the rice goes back
  const SLIP = [['Jogoo maize meal 2kg', 189], ['Fresh Fri cooking oil 1L', 385], ['Brookside milk 500ml ×2', 130], ['Kabras sugar 2kg', 330],
    ['Blue Band 500g', 265], ['Ketepa tea leaves 250g', 160], ['Royco Mchuzi Mix 200g', 120], ['Pishori rice 2kg', 540], ['Supaloaf bread 600g', 75]];
  // hold a recording frame for each video step (no in-betweens): [[videoT, recT], ...]
  const steps = M => t => { let r = M[0][1]; for (const [v, s] of M) if (t >= v) r = s; return r; };

  let N = {};
  const scene = { dur: T.dur + D, cues, cam: [], still: true };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      const lk = document.createElement('link'); lk.rel = 'stylesheet';
      lk.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Outfit:wght@300;400;500;600&family=Instrument+Serif:ital@0;1&display=block';
      document.head.appendChild(lk); await new Promise(r => { lk.onload = r; lk.onerror = r; });
      await Promise.all(['800 100px "Bricolage Grotesque"', '400 60px "Outfit"', '500 60px "Outfit"', '600 60px "Outfit"', 'italic 400 80px "Instrument Serif"'].map(f => document.fonts.load(f)));
      $s.style.background = C.cream;
      const g = mk(`<canvas width="540" height="960" class="abs" style="left:0;top:0;width:1080px;height:1920px;opacity:.045;mix-blend-mode:multiply;pointer-events:none;z-index:60"></canvas>`, $s);
      const gx = g.getContext('2d'), gd = gx.createImageData(540, 960); for (let i = 0; i < gd.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 255; gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v; gd.data[i + 3] = 255; } gx.putImageData(gd, 0, 0);
      const SH = 's8_shop2';
      const meta = await (await fetch(`${window.ROOT}/${SH}/meta.json`)).json();
      const ev = {}; meta.events.forEach(e => { if (e.k === 'mark') ev[e.name] = e.t; });
      const taps = meta.events.filter(e => e.k === 'tap'), tap = lab => taps.find(e => e.label === lab);
      N.tLim = tap('#ks-llim'); N.tPrice = tap('#ks-a-price'); N.tMinus = tap('button[onclick="_kbShopQty(0,-1)"]'); N.tSave = tap('#ks-p-ok');
      N.adds = taps.filter(e => e.label === '#ks-a-ok');                 // one per item: 9 in all, the rice last

      // ===== 1 hook: the till slip (warm clay: the shock) =====
      N.L1 = layer('linear-gradient(170deg,#FBF1E7 0%,#F8E1D0 100%)', [[C.peach, 1300, 820, 300], [C.clay, 1000, -100, 1500, .55], ['#FFE7C2', 1100, 300, 900, .9]]);
      N.h1 = line(N.L1.c, wordsOf('You planned'), 200, 124);
      N.h1b = line(N.L1.c, 'KES 2,000.', 345, 112, { f: F.acc, w: 400, c: C.green, it: true });
      N.slip = mk(`<div class="abs" style="left:150px;top:560px;width:780px;border-radius:40px;${glassCss()};padding:46px 56px 40px;box-sizing:border-box;opacity:0;font-family:${F.sup}">
        <div style="text-align:center;font:600 30px ${F.sup};letter-spacing:6px;color:${C.mute}">NAIVAS · RECEIPT</div>
        <div style="border-top:3px dashed rgba(30,36,32,.18);margin:24px 0 14px"></div>
        ${SLIP.map(([n, p]) => `<div class="sl" style="display:flex;justify-content:space-between;font-size:32px;line-height:1.55;color:#3A443D;opacity:0"><span>${n}</span><span>${fmt(p)}</span></div>`).join('')}
        <div style="border-top:3px dashed rgba(30,36,32,.18);margin:16px 0 18px"></div>
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:600 34px ${F.sup};letter-spacing:4px;color:${C.ink}">TOTAL</span>
        <span class="tot" style="font:800 78px ${F.main};letter-spacing:-2px;color:${C.ink}">KES 0</span></div></div>`, N.L1.c);
      N.slipL = [...N.slip.querySelectorAll('.sl')]; N.tot = N.slip.querySelector('.tot');
      N.over = mk(`<div class="abs" style="left:540px;top:0;padding:18px 36px;border-radius:999px;background:linear-gradient(135deg,#F08A63,${C.clay});font:800 44px ${F.main};letter-spacing:-1px;color:#fff;white-space:nowrap;opacity:0;z-index:9;box-shadow:0 20px 50px rgba(180,83,47,.35)">KES 194 more than you planned</div>`, N.L1.c);

      // ===== 2 at home: write the list, set the limit (cream, mint: calm, control) =====
      const HM = 's8_shoplist', hm = await (await fetch(`${window.ROOT}/${HM}/meta.json`)).json();
      const hv = {}; hm.events.forEach(e => { if (e.k === 'mark') hv[e.name] = e.t; });
      const htap = (lab, n = 0) => hm.events.filter(e => e.k === 'tap' && e.label === lab)[n];
      N.where = (L, h) => mk(`<div class="abs" style="left:540px;top:108px;transform:translateX(-50%);padding:12px 30px;border-radius:999px;${glassCss()};font:600 32px ${F.sup};color:${C.green};white-space:nowrap;opacity:0">${h}</div>`, L.c);
      N.Lh = layer('linear-gradient(170deg,#F7F4EC 0%,#EEF3EA 100%)', [[C.mint, 1300, 900, 400], [C.sage, 1000, 0, 1600, .5], ['#FFF6E3', 900, 200, 700, .8]]);
      N.whA = N.where(N.Lh, '🏠 At home');
      N.tha = line(N.Lh.c, wordsOf('Write your list'), 200, 124);
      N.thb = line(N.Lh.c, 'before the supermarket.', 345, 96, { f: F.acc, w: 400, c: C.green, it: true });
      N.thc = line(N.Lh.c, wordsOf('Set your limit.'), 200, 124);
      N.thd = line(N.Lh.c, 'KES 2,000.', 345, 104, { f: F.acc, w: 400, c: C.green, it: true });
      N.home = await shotFrame(N.Lh, HM, [16, 284, 358, 470], 2.45); N.home.k = 2.45; N.tapH = tapper(N.home);
      N.hAdd = htap('.ks-addrow button', 1); N.hLim = htap('#ks-llim');
      const hA = timemap([[5.5, hv.name_1 + .1], [6.35, 11.71], [7.55, 12.56], [7.95, N.hAdd.t], [8.2, N.hAdd.t + .12]]);      // then cut to the finished row (the app puts the typed text back in the box for a moment)
      N.rowAt = [1, 2, 3, 4, 5, 6, 7, 8].map((k, i) => [i ? 8.85 + i * .18 : 8.2, hv['row_' + k] + .1]);
      const hB = steps(N.rowAt), hC = timemap([[10.4, hv.row_8 + .3], [10.55, N.hLim.t], [11.15, hv.limit - .1], [11.3, hv.limit + .1], [12.4, hv.limit + 1.1]]);
      N.fmHome = t => t < 8.2 ? hA(t) : t < 10.4 ? hB(t) : hC(t);

      // ===== 2b at the shop: tap the item, punch in its shelf price =====
      N.L2 = layer('linear-gradient(170deg,#F4F6EC 0%,#E9F2E8 100%)', [[C.mint, 1300, 200, 500], [C.sage, 1000, 1000, 1600, .5], ['#FFF6E3', 900, 900, 500, .8]]);
      N.whB = N.where(N.L2, '🛒 At the shop');
      N.t2a = line(N.L2.c, wordsOf('Punch in'), 200, 128);
      N.t2b = line(N.L2.c, 'each price as you pick.', 345, 96, { f: F.acc, w: 400, c: C.green, it: true });
      N.lim = await shotFrame(N.L2, SH, [12, 262, 366, 400], 2.3); N.lim.k = 2.3;
      N.ask = await shotFrame(N.L2, SH, [12, 490, 366, 290], 2.4); N.ask.k = 2.4;
      N.tap2 = tapper(N.lim); N.tap2b = tapper(N.ask); N.tItem = tap('Jogoo maize meal 2kg');
      N.swap2 = 12.75; N.backTo = 15.15;
      N.fmLim = t => t < N.backTo - .1 ? Math.min(ev.basket + .5 + (t - 11.6) * .6, N.tItem.t + .05) : N.adds[0].t + .9;
      N.fmAsk = timemap([[12.7, N.tPrice.t - .6], [13.25, N.tPrice.t], [14.35, N.tPrice.t + 1.05], [15.0, N.adds[0].t], [15.5, N.adds[0].t + .12]]);
      // the guess made at home against the shelf price typed in
      N.guess = mk(`<div class="abs" style="left:540px;top:0;padding:22px 40px;border-radius:999px;${glassCss()};font:500 42px ${F.sup};color:${C.mute};white-space:nowrap;opacity:0;z-index:9">Guessed <s>KES 170</s> &nbsp;→&nbsp; <b style="font:800 46px ${F.main};color:${C.green};letter-spacing:-1px">shelf KES 189</b></div>`, N.L2.c);

      // ===== 3 it adds up (fresh leaf green: progress) =====
      N.L3 = layer('linear-gradient(170deg,#F2F7EC 0%,#E6F1E2 100%)', [['#CDEBB8', 1300, 880, 300, .9], [C.mint, 1000, 0, 1500, .7], ['#FFF3C9', 900, 300, 900, .5]]);
      N.t3a = line(N.L3.c, wordsOf('It adds up'), 190, 128);
      N.t3b = line(N.L3.c, 'as you go.', 340, 104, { f: F.acc, w: 400, c: C.green, it: true });
      N.card = await shotFrame(N.L3, SH, [12, 112, 366, 142], 2.5); N.card.k = 2.5;
      N.list = await shotFrame(N.L3, SH, [12, 265, 366, 400], 2.1); N.list.k = 2.1;
      N.fmAdds = steps([[0, N.adds[0].t + .9], ...N.adds.slice(1, 7).map((e, i) => [12.45 + i * .38, e.t + .9])]);

      // ===== 4 heads-up, then what to put back (amber turning clay: caution) =====
      N.L4 = layer('linear-gradient(170deg,#FBF3E4 0%,#F6E6D2 100%)', [['#FFD98A', 1300, 880, 300, .8], [C.peach, 1000, 0, 1500, .6], ['#FFEFD0', 900, 300, 900, .6]]);
      N.t4a = line(N.L4.c, wordsOf('Getting close?'), 190, 120);
      N.t4b = line(N.L4.c, 'a heads-up.', 335, 100, { f: F.acc, w: 400, c: C.goldD, it: true });
      N.t4c = line(N.L4.c, wordsOf('Gone over?'), 190, 124);
      N.t4d = line(N.L4.c, 'put one back.', 335, 100, { f: F.acc, w: 400, c: C.clayD, it: true });
      N.card4 = await shotFrame(N.L4, SH, [12, 112, 366, 142], 2.5); N.card4.k = 2.5;
      // the app's own toasts, redrawn as glass pills (in the recording they sit under the sheet's scrim)
      const pill = (h, col) => mk(`<div class="abs" style="left:540px;top:0;padding:24px 44px;border-radius:999px;${glassCss()};font:600 44px ${F.sup};color:${C.ink};white-space:nowrap;opacity:0;z-index:9;border-left:10px solid ${col}">${h}</div>`, N.L4.c);
      N.toastA = pill('Heads up: <b style="color:' + C.goldD + '">KES 346</b> left of your limit', C.gold);
      N.toastB = pill('⚠️ Over your shopping limit', C.clay);
      N.ck4 = await shotFrame(N.L4, SH, [12, 265, 366, 400], 1.9); N.ck4.k = 1.9;
      N.warn = await shotFrame(N.L4, SH, [12, 262, 366, 66], 2.5, false, 14); N.warn.k = 2.5;
      N.rows = await shotFrame(N.L4, SH, [12, 405, 366, 150], 2.4); N.rows.k = 2.4;
      N.ringR = ringOn(N.rows, C.clay); N.tap4 = tapper(N.rows, C.clayD);
      N.fm4 = timemap([[T.warn - .4, N.adds[6].t + .9], [16.3, N.adds[6].t + .92], [16.4, N.adds[7].t + .9], [17.7, ev.heads + 1.4],
        [17.8, N.adds[8].t + .9], [T.pay + .5, N.adds[8].t + 1.4]]);       // the card scrolls away once the list is scrolled to the rice
      N.fmRows = timemap([[17.6, N.tMinus.t - .4], [20.0, N.tMinus.t - .35], [20.45, N.tMinus.t], [T.pay + .5, N.tMinus.t + 1.2]]);
      N.overAt = 17.8; N.backAt = 20.45;

      // ===== 5 pay, saved, no surprises (champagne gold: the win) =====
      N.L5 = layer('linear-gradient(170deg,#FBF4E6 0%,#F4EAD6 100%)', [[C.goldL, 1300, 540, 1000, .55], [C.mint, 1000, 950, 250, .6], [C.peach, 900, 0, 1700, .35]]);
      N.t5p = line(N.L5.c, wordsOf('Pay, and it’s'), 190, 120);
      N.t5q = line(N.L5.c, 'saved to your budget.', 335, 96, { f: F.acc, w: 400, c: C.green, it: true });
      N.t5a = line(N.L5.c, wordsOf('No surprises'), 190, 124);
      N.t5b = line(N.L5.c, 'at the till.', 335, 104, { f: F.acc, w: 400, c: C.green, it: true });
      N.pay = await shotFrame(N.L5, SH, [12, 548, 366, 236], 2.4); N.pay.k = 2.4;
      N.done = await shotFrame(N.L5, SH, [12, 355, 366, 205], 2.4); N.done.k = 2.4;
      N.tap5 = tapper(N.pay);
      N.fmPay = timemap([[T.pay - .4, ev.pay - .2], [22.55, N.tSave.t], [22.9, N.tSave.t + .35]]);
      N.fmDone = timemap([[22.7, ev.done + .5], [T.end + .5, ev.done + 3.1]]);
      N.swap5 = 22.75;
      N.win = mk(`<div class="abs" style="left:540px;top:0;padding:20px 40px;border-radius:999px;background:linear-gradient(135deg,${C.goldL},${C.gold});font:800 44px ${F.main};letter-spacing:-1px;color:${C.ink};white-space:nowrap;opacity:0;z-index:9;box-shadow:0 20px 50px rgba(120,80,0,.25)">KES 346 still in your pocket</div>`, N.L5.c);

      // ===== 6 end card (forest aurora, glass) =====
      N.L6 = layer('linear-gradient(170deg,#15432B 0%,#0D2B1B 100%)', [[C.emerald, 1300, 540, 700, .9], ['#2B8A55', 900, 1000, 1500, .5], [C.gold, 700, 100, 1700, .18]]);
      N.tileL = mk(`<div class="abs" style="left:380px;top:420px;width:320px;height:320px;border-radius:84px;${glassCss(true)};display:flex;align-items:center;justify-content:center"><img src="assets/kibeti_logo.jpg" style="width:250px;height:250px;border-radius:64px"></div>`, N.L6.c);
      N.e1 = line(N.L6.c, 'Know your total', 830, 104, { c: C.cream });
      N.e2 = line(N.L6.c, 'before the till.', 960, 116, { f: F.acc, w: 400, c: C.goldL, it: true });
      const badge = (h, x) => mk(`<div class="abs" style="left:${x}px;top:1190px;width:364px;height:118px;border-radius:32px;display:flex;align-items:center;gap:22px;padding:0 30px;box-sizing:border-box;color:#fff;${glassCss(true)}">${h}</div>`, N.L6.c);
      const bt = (s, b) => `<span style="display:flex;flex-direction:column;font-family:${F.sup};font-weight:600;font-size:40px;line-height:1.05"><small style="font-size:19px;font-weight:500;letter-spacing:1.5px;opacity:.8;text-transform:uppercase">${s}</small>${b}</span>`;
      N.badges = [badge(`<svg width="44" height="48" viewBox="0 0 44 48"><path d="M3 2 L26 24 L3 46 Q1 45 1 42 V6 Q1 3 3 2Z" fill="#34A853"/><path d="M3 2 L33 19 L26 24Z" fill="#FBBC04"/><path d="M3 46 L33 29 L26 24Z" fill="#EA4335"/><path d="M33 19 L42 24 L33 29 L26 24Z" fill="#4285F4"/></svg>${bt('Get it on', 'Google Play')}`, 160),
        badge(`<svg width="46" height="46" viewBox="0 0 46 46"><rect width="46" height="46" rx="11" fill="#1A8CFF"/><path d="M23 9 L13 32 M23 9 L33 32 M10 27 H36" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>${bt('Download on the', 'App Store')}`, 556)];
      N.dl = line(N.L6.c, 'Download Kibeti now', 1360, 42, { f: F.sup, w: 400, c: 'rgba(246,240,230,.75)', ls: 1 });

      await N.home.at(hv.name_1 + .1); await N.lim.at(ev.basket + .5); await N.ask.at(N.tPrice.t - .6); await N.card.at(N.adds[0].t + .9); await N.list.at(N.adds[0].t + .9);
      await N.card4.at(N.adds[6].t + .9); await N.ck4.at(N.adds[6].t + .9); await N.warn.at(N.adds[8].t + .9); await N.rows.at(N.tMinus.t - .4);
      await N.pay.at(ev.pay); await N.done.at(ev.done + .5);
      N.printAt = SLIP.map((_, i) => W(0, 5) - .35 + i * .15); N.hit = W(0, 8) + 1.1;      // "...two thousand, | two hundred"

      // ---- sound: soft, sparse, on the beat ----
      N.printAt.forEach((x, i) => i % 2 || cue(x, 'tick', -20));
      cue(N.hit - .05, 'boom', -15); cue(N.hit + .05, 'pop', -16);
      [T.set, T.shop, T.shopEnd, T.warn + D, T.pay + D, T.end + D].forEach(x => cue(x - .5, 'whoosh_soft', -11));
      [6.4, 6.65, 6.9, 7.15, 7.4].forEach(x => cue(x, 'key', -20)); cue(7.95, 'click', -14);
      N.rowAt.forEach(([x], i) => cue(x, 'note' + (i % 4), -19)); cue(10.55, 'click', -13); [10.75, 10.88, 11.0, 11.1].forEach(x => cue(x, 'key', -19)); cue(11.3, 'ding1', -16);
      cue(12.55, 'click', -13); cue(13.25, 'click', -14); [13.55, 13.85, 14.15].forEach(x => cue(x, 'key', -19)); cue(14.35, 'ding1', -16); cue(15.0, 'pop', -14); cue(15.25, 'tick', -15);
      const cue2 = (x, ...a) => cue(x + D, ...a);      // scenes 3-6
      for (let i = 0; i < 6; i++) cue2(12.45 + i * .38, 'note' + (i % 4), -16);
      cue2(16.4, 'chime', -13); cue2(N.overAt, 'zap', -17); cue2(N.overAt + .05, 'drop', -14); cue2(N.backAt, 'pop2', -13);
      cue2(22.55, 'click', -12); cue2(22.8, 'chaching', -14); cue2(W2(0, 55) - .05, 'bell', -15);
      cue2(T.end + .2, 'pop_hi', -13);
    },

    render: async t => {
      // ===== 1 hook =====
      film(N.L1, t, 0, T.set, [540, 960]);
      if (t < T.set + H) {
        riseIn(N.h1, t, -.6, .7); fadeUp(N.h1b, t, W(0, 4) - .35, .7, 24);
        const ks = ex(P(t, W(0, 5) - .55, .8)); N.slip.style.opacity = clamp(ks * 1.6);
        const sh = Math.sin(P(t, N.hit, .55) * Math.PI * 6) * (1 - P(t, N.hit, .55)) * 9;
        N.slip.style.transform = `translate(${sh}px, ${(1 - ks) * 260 + Math.sin(t * .8) * 5}px) perspective(2200px) rotateX(${Math.sin(t * .37) * 2}deg) rotateY(${Math.cos(t * .29) * 2.5}deg)`;
        N.slipL.forEach((l, i) => { const k = P(t, N.printAt[i], .25); l.style.opacity = k; l.style.transform = `translateY(${(1 - k) * 10}px)`; });
        const v = 2194 * io(P(t, N.printAt[0], N.hit - N.printAt[0])); N.tot.textContent = 'KES ' + fmt(v);
        N.tot.style.color = t > N.hit - .05 ? C.clayD : C.ink;
        const ko = back(P(t, N.hit, .6), 1.6);
        css(N.over, { top: 1420 + Math.sin(t * .8) * 4 + 'px', opacity: clamp(P(t, N.hit, .15) * 6), transform: `translateX(-50%) translateY(${(1 - clamp(ko)) * 40}px) scale(${lerp(.6, 1, ko)})` });
      }

      // ===== 2 at home: the list, then the limit =====
      film(N.Lh, t, T.set, T.shop, [540, 1100]);
      if (t > T.set - H && t < T.shop + H) {
        const sw = W(1, 13) - .3, ks = io(P(t, sw - .05, .25));
        fadeUp(N.whA, t, T.set + .1, .6, 0); N.whA.style.transform = 'translateX(-50%)';
        riseIn(N.tha, t, T.set - .1, .7); fadeUp(N.thb, t, W(1, 6) - .3, .7, 24); N.tha.style.opacity = 1 - ks; if (ks > 0) N.thb.style.opacity = 1 - ks;
        riseIn(N.thc, t, sw + .15, .7); N.thc.style.opacity = clamp(P(t, sw + .1, .2) * 5); fadeUp(N.thd, t, W(1, 15) - .1, .6, 24);
        const r = N.fmHome(t); N.home.place(t, 540, lerp(1270, 1190, ex(P(t, T.set, .9))), 1, 1); await N.home.at(r); N.home.sheen(t, 11.2);
        N.tapH.go(r, [N.hAdd, N.hLim].map(e => [e.t, ...N.home.pt(e.x, e.y)]));
      }

      // ===== 2b at the shop: tap the item, punch in its price; it ticks off =====
      film(N.L2, t, T.shop, T.shopEnd, [540, 1150]);
      if (t > T.shop - H && t < T.shopEnd + H) {
        fadeUp(N.whB, t, T.shop + .05, .5, 0); N.whB.style.transform = 'translateX(-50%)';
        riseIn(N.t2a, t, T.shop + .1, .7); fadeUp(N.t2b, t, W(2, 4) - .35, .7, 24);
        const kx = io(P(t, N.swap2, .5)) * (1 - io(P(t, N.backTo, .45)));      // 1 while the price sheet is up
        N.lim.place(t, 540, lerp(1280, 1220, ex(P(t, T.shop, .9))) - kx * 60, 1 - kx * .08, 1); N.lim.style.opacity = 1 - kx * .55; N.lim.style.filter = kx > .02 ? `blur(${kx * 5}px)` : 'none';
        await N.lim.at(N.fmLim(t)); N.tap2.go(t, [[12.6, ...N.lim.pt(N.tItem.x, N.tItem.y)]]);
        const ko = io(P(t, N.backTo, .45));
        N.ask.place(t, 540, lerp(1660, 1330, ex(P(t, N.swap2, .8))) + ko * 260, 1, 2); N.ask.style.opacity = clamp(P(t, N.swap2, .3) * 3) * (1 - ko);
        const ra = N.fmAsk(t); await N.ask.at(ra); N.tap2b.go(ra, [[N.tPrice.t, ...N.ask.pt(N.tPrice.x, N.tPrice.y)], [N.adds[0].t, ...N.ask.pt(N.adds[0].x, N.adds[0].y)]]);
        const kG = back(P(t, 14.2, .6), 1.5);
        css(N.guess, { top: 560 + Math.sin(t * .9) * 5 + 'px', opacity: clamp(P(t, 14.2, .15) * 6), transform: `translateX(-50%) translateY(${(1 - clamp(kG)) * 40}px) scale(${lerp(.6, 1, kG)})` });
      }

      t -= D;      // scenes 3-6 run on their own clock
      // ===== 3 it adds up =====
      film(N.L3, t, T.adds, T.warn, [540, 1100]);
      if (t > T.adds - H && t < T.warn + H) {
        riseIn(N.t3a, t, T.adds - .1, .7); fadeUp(N.t3b, t, W2(0, 28) - .3, .7, 24);
        const kc = ex(P(t, T.adds, .9)), rs = N.fmAdds(t);
        N.card.place(t, 540, lerp(740, 685, kc), 1 + .03 * Math.max(0, 1 - ((t - 12.45) % .38) / .2) * (t > 12.4 && t < 14.8 ? 1 : 0), 3); await N.card.at(rs); N.card.sheen(t, T.adds + .3);
        N.list.place(t, 540, lerp(1520, 1420, ex(P(t, T.adds + .1, .9))), 1, 4); await N.list.at(rs);
      }

      // ===== 4 heads-up, then put one back =====
      film(N.L4, t, T.warn, T.pay, [540, 1100]);
      if (t > T.warn - H && t < T.pay + H) {
        const sw = W2(0, 38) - .35, ks = io(P(t, sw, .45));
        riseIn(N.t4a, t, T.warn - .1, .7); fadeUp(N.t4b, t, W2(0, 36) - .3, .7, 24);
        N.t4a.style.opacity = N.t4b.style.opacity = 1 - ks;
        riseIn(N.t4c, t, sw + .15, .7); N.t4c.style.opacity = clamp(P(t, sw + .1, .2) * 5); fadeUp(N.t4d, t, W2(0, 46) - .3, .7, 24);
        const r = N.fm4(t), kc = ex(P(t, T.warn, .9));
        N.card4.place(t, 540, lerp(740, 685, kc), 1, 5); await N.card4.at(r);
        N.ck4.place(t, 540, lerp(1560, 1450, kc), 1, 6); N.ck4.style.opacity = 1 - io(P(t, N.overAt - .1, .35)); await N.ck4.at(r);
        // the app's toast, under the card: the heads-up, then "over your limit"
                const pl = (n, a, b) => { const k = back(P(t, a, .6), 1.4), o = io(P(t, b, .3));
          css(n, { top: 915 + Math.sin(t * .9) * 4 + 'px', opacity: clamp(P(t, a, .2) * 5) * (1 - o), transform: `translateX(-50%) translateY(${(1 - clamp(k)) * 40 - o * 30}px) scale(${lerp(.85, 1, clamp(k))})` }); };
        pl(N.toastA, 16.4, N.overAt - .3); pl(N.toastB, N.overAt + .1, 19.0);
        // the over-limit note with the item to put back, and the rice row being taken out
        const kw = back(P(t, 19.15, .6), 1.4), kwOut = io(P(t, N.backAt + .4, .4));
        N.warn.place(t, 540, 930 - (1 - clamp(kw)) * 40, lerp(.85, 1, clamp(kw)), 7); N.warn.style.opacity = clamp(P(t, 19.15, .2) * 5) * (1 - kwOut); await N.warn.at(r);
        const kr = ex(P(t, N.overAt, .8)), rr = N.fmRows(t);
        N.rows.place(t, 540, lerp(1560, 1390, kr), 1, 8); N.rows.style.opacity = clamp(P(t, N.overAt, .4) * 2.5); await N.rows.at(rr);
        N.tap4.go(rr, [[N.tMinus.t, ...N.rows.pt(N.tMinus.x, N.tMinus.y)]]);
        ringAt(N.ringR, N.rows, [16, 416, 358, 56], ex(P(t, 19.5, .45)), clamp(P(t, 19.5, .2) * 5) * (1 - io(P(t, N.backAt + .1, .3))));
      }

      // ===== 5 pay, saved =====
      film(N.L5, t, T.pay, T.end, [540, 1100]);
      if (t > T.pay - H && t < T.end + H) {
        const s5 = W2(0, 55) - .35, k5 = io(P(t, s5, .45));
        riseIn(N.t5p, t, T.pay - .1, .7); fadeUp(N.t5q, t, W2(0, 52) - .3, .7, 24); N.t5p.style.opacity = N.t5q.style.opacity = 1 - k5;
        riseIn(N.t5a, t, s5 + .15, .7); N.t5a.style.opacity = clamp(P(t, s5 + .1, .2) * 5); fadeUp(N.t5b, t, W2(0, 57) - .3, .7, 24);
        const kx = io(P(t, N.swap5, .55)), kf = ex(P(t, T.pay, .9));
        N.pay.place(t, 540, lerp(1230, 1160, kf) - kx * 240, 1 - kx * .15, 9); N.pay.style.opacity = 1 - clamp(kx * 1.6);
        const rp = N.fmPay(t); await N.pay.at(rp); N.tap5.go(rp, [[N.tSave.t, ...N.pay.pt(N.tSave.x, N.tSave.y)]]);
        N.done.place(t, 540, lerp(1560, 1240, ex(P(t, N.swap5 + .05, .8))), 1, 10); N.done.style.opacity = clamp(P(t, N.swap5 + .05, .4) * 2.5); N.done.sheen(t, 23.4);
        await N.done.at(N.fmDone(t));
        const kw = back(P(t, W2(0, 55) - .1, .7), 1.6);
        css(N.win, { top: 560 + Math.sin(t * .8) * 4 + 'px', opacity: clamp(P(t, W2(0, 55) - .1, .15) * 6), transform: `translateX(-50%) translateY(${(1 - clamp(kw)) * 50}px) scale(${lerp(.6, 1, kw)})` });
      }

      // ===== 6 end card =====
      film(N.L6, t, T.end, T.dur + 2, [540, 960], .04);
      if (t > T.end - H) {
        const kl = back(P(t, T.end, .8), 1.5); N.tileL.style.opacity = clamp(kl * 2);
        N.tileL.style.transform = `translateY(${Math.sin(t * .9) * 6}px) perspective(1600px) rotateX(${Math.sin(t * .5) * 4}deg) rotateY(${Math.cos(t * .4) * 5}deg) scale(${lerp(.7, 1, kl)})`;
        fadeUp(N.e1, t, T.end + .15, .7, 30); fadeUp(N.e2, t, T.end + .45, .7, 30);
        N.badges.forEach((g, i) => fadeUp(g, t, W2(0, 60) - .3 + i * .12, .7, 30));
        fadeUp(N.dl, t, W2(0, 60) + .2, .6, 14);
      }
      return true;
    },
  }));
})();
