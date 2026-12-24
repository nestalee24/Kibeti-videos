/* Explainer 01: set up your budget. Create it, split each category out of "Other", roll it over to the next month.
   Asked for by the client (24 Dec 2026): "A critical part of Kibeti working is for users to set an accurate budget... show the user how to
   create a budget, allocate categories from 'Others', move the budget from one month to the other."
   Story : everything builds on the budget -> 1 create it (Money > Spending plan > Auto Budget > apply) -> 2 split "Other" into real lines
           until it reads zero -> 3 on 1 January, roll it over in one tap, or roll over and update what changed -> recap.
   Look  : the v4 system (Bricolage / Outfit / Instrument Serif, glass over drifting light), but slower and with the whole phone on show.
   Colour: cream + mint while you create -> amber for money parked in "Other", clearing to leaf green -> sunrise peach + sky for the new
           month -> champagne for the recap -> forest end card.
   Music : the series lo-fi bed looped on its bar lines (80.7 BPM), -40.5 LUFS under the voice. 91.2 s
   App   : the latest build from mwalimubiashara.com/kibeti (Dec 2026): x1_create, x2_split, x3_roll, x3_update. Rollover needs Premium.
           The rollover sheet says "Nothing set up yet" for a user with only a personal budget (it checks the business one), so that shot is
           framed on the lines below it. */
(() => {
  const { el, css, show, P, eio, back, lerp, clamp, beat, voPlace, timemap } = PROMO;
  const io = eio, ex = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
  const C = { ink: '#1E2420', mute: '#5E6B62', cream: '#F6F0E6', clay: '#D9714E', clayD: '#B4532F', peach: '#F3B89A', mint: '#BFE3C8', sage: '#9CC5A6', sky: '#BFD9EC',
    green: '#26813E', emerald: '#1F7A47', forest: '#123A26', gold: '#E9B949', goldL: '#F6D77E', goldD: '#A8740F', champ: '#F7EAD0' };
  const F = { main: "'Bricolage Grotesque'", sup: "'Outfit'", acc: "'Instrument Serif'" };
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });

  const BAR = 2.98598, b = n => n * BAR;
  // voice: one take, cut at its pauses and placed around the bar lines
  const { W, E } = voPlace([
    [0, 0, 8, .40], [0, 9, 17, 5.35],                                         // Everything in Kibeti builds on one thing: your budget. | Here's how to get it right, in three steps.
    [0, 18, 21, 9.15],                                                        // Step one. Create it.
    [0, 22, 27, 12.20], [0, 28, 35, 15.30], [0, 36, 46, 18.20],               // Go to Money, then Spending plan. | Check your pay... | Kibeti takes off your taxes...
    [0, 47, 48, 23.10], [0, 49, 55, 24.30], [0, 56, 58, 26.80],               // Tap next. | If a number looks wrong, change it. | Then tap apply.
    [0, 59, 63, 30.10],                                                       // Step two. Make it accurate.
    [0, 64, 70, 33.00], [0, 71, 78, 36.00], [0, 79, 82, 39.40],               // At first, each amount sits under Other. | So tell Kibeti... | Open Home and Shelter.
    [0, 83, 85, 41.20], [0, 86, 90, 43.00], [0, 91, 97, 46.90],               // Type your rent. | Then electricity, water, and gas. | See how Other goes down by itself?
    [0, 98, 106, 49.70], [0, 107, 116, 53.95],                                // When Other gets to zero... | Now do the same...
    [0, 117, 124, 59.95],                                                     // Step three. Move it to the next month.
    [0, 125, 137, 62.95], [0, 138, 147, 67.40],                               // When a new month starts... | One tap...
    [0, 148, 153, 71.95], [0, 154, 158, 74.60], [0, 159, 163, 77.00],         // Did something change... | Choose roll over and update, | then fix just that line.
    [0, 164, 165, 80.90], [0, 166, 167, 81.80], [0, 168, 170, 82.75], [0, 171, 181, 83.75],   // Create it. | Split it. | Roll it over. | Now the rest of Kibeti...
    [0, 182, 188, 87.30],                                                     // Open Kibeti, and set up yours today.
  ], c => cues.push(c));

  // scene cuts on the bar lines
  const T = { c1: b(3), create: b(4), c2: b(10), split: b(11), c3: b(20), roll: b(21), upd: b(24), recap: b(27), end: b(29), dur: 91.2 };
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
  // hold a recording frame for each video step (no in-betweens): [[videoT, recT], ...]
  const steps = M => t => { let r = M[0][1]; for (const [v, s] of M) if (t >= v) r = s; return r; };

  // the whole phone behind a glass window, with a camera that moves over the screen: cam(zoom, x, y) in app px
  const PK = 2.3, PH = 1290;
  async function phone(L, shot) {
    const fr = await shotFrame(L, shot, [0, 0, 378, PH / PK], PK); const img = fr.win.firstChild, w = 378 * PK;
    css(img, { left: 0, top: 0, transformOrigin: '0 0' });
    fr.cam = ([z, cx, cy]) => { const s = PK * z, x = clamp(w / 2 - cx * s, w - 390 * s, 0), y = clamp(PH / 2 - cy * s, PH - 800 * s, 0);
      img.style.transform = `translate(${x}px, ${y}px) scale(${z})`; fr.k = s; fr.pt = (ax, ay) => [26 + x + ax * s, 26 + y + ay * s]; };
    fr.cam([1, 195, 281]); fr.sheen(0, 9); return fr;
  }
  // camera keys [[from, to, zoom, x, y], ...]: ease to each view in turn, hold in between
  const cams = K => t => { let v = K[0].slice(2); for (let i = 1; i < K.length; i++) { const k = io(P(t, K[i][0], K[i][1] - K[i][0])); v = v.map((q, j) => lerp(q, K[i][2 + j], k)); } return v; };
  // the instruction above the phone; each one takes over from the last: [from, main, accent, accentFrom]
  function says(L, items, col = C.green) {
    const S = items.map(([a, m, ac, at], i) => ({ a, at, end: i < items.length - 1 ? items[i + 1][0] : 1e9, m: line(L.c, wordsOf(m), 172, 108), s: line(L.c, ac, 292, 86, { f: F.acc, w: 400, c: col, it: true }) }));
    return t => S.forEach(q => { const o = 1 - io(P(t, q.end - .05, .25)); riseIn(q.m, t, q.a, .7); fadeUp(q.s, t, q.at, .6, 24); q.m.style.opacity = clamp(P(t, q.a - .05, .2) * 5) * o; if (o < 1) q.s.style.opacity = Math.min(+q.s.style.opacity, o); });
  }
  const chip = (L, html, col = C.gold) => mk(`<div class="abs" style="left:540px;top:0;padding:22px 42px;border-radius:999px;${glassCss()};background:linear-gradient(145deg,rgba(255,255,255,.94),rgba(255,255,255,.8));font:600 42px ${F.sup};color:${C.ink};white-space:nowrap;opacity:0;z-index:9;border-left:10px solid ${col}">${html}</div>`, L.c);
  const popChip = (n, t, a, z, top) => { const k = back(P(t, a, .6), 1.5), o = io(P(t, z, .3));
    css(n, { top: top + Math.sin(t * .9) * 4 + 'px', opacity: clamp(P(t, a, .15) * 6) * (1 - o), transform: `translateX(-50%) translateY(${(1 - clamp(k)) * 40}px) scale(${lerp(.6, 1, k)})` }); };
  // step opener: a big glass numeral and the step's name
  function stepCard(L, n, a, b2, col, sz = 150) {
    const tile = mk(`<div class="abs" style="left:330px;top:500px;width:420px;height:420px;border-radius:110px;${glassCss()};display:flex;align-items:center;justify-content:center;font-family:${F.main};font-weight:800;font-size:300px;letter-spacing:-12px;color:${col}">${n}</div>`, L.c);
    const m = line(L.c, wordsOf(a), 1010, sz), s = line(L.c, b2, 1180, 104, { f: F.acc, w: 400, c: col, it: true });
    return (t, t0, tm, ts) => { const k = back(P(t, t0 - .15, .8), 1.5); tile.style.opacity = clamp(k * 2);
      tile.style.transform = `translateY(${Math.sin(t * .9) * 7}px) perspective(1600px) rotateX(${Math.sin(t * .6) * 5}deg) rotateY(${lerp(-60, 0, ex(P(t, t0 - .15, 1))) + Math.cos(t * .5) * 6}deg) scale(${lerp(.7, 1, k)})`;
      riseIn(m, t, tm, .7); fadeUp(s, t, ts, .7, 26); };
  }

  let N = {};
  const FEAT = [['🎯', 'Savings goals'], ['🗓️', 'Payday plan'], ['📊', 'Track spending'], ['🛒', 'Shopping list']];
  const scene = { dur: T.dur, cues, cam: [], still: true };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      const lk = document.createElement('link'); lk.rel = 'stylesheet';
      lk.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Outfit:wght@300;400;500;600&family=Instrument+Serif:ital@0;1&display=block';
      document.head.appendChild(lk); await new Promise(r => { lk.onload = r; lk.onerror = r; });
      await Promise.all(['800 100px "Bricolage Grotesque"', '400 60px "Outfit"', '500 60px "Outfit"', '600 60px "Outfit"', 'italic 400 80px "Instrument Serif"'].map(f => document.fonts.load(f)));
      $s.style.background = C.cream;
      const g = mk(`<canvas width="540" height="960" class="abs" style="left:0;top:0;width:1080px;height:1920px;opacity:.045;mix-blend-mode:multiply;pointer-events:none;z-index:60"></canvas>`, $s);
      const gx = g.getContext('2d'), gd = gx.createImageData(540, 960); for (let i = 0; i < gd.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 255; gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v; gd.data[i + 3] = 255; } gx.putImageData(gd, 0, 0);
      const EV = {}; for (const s of ['x1_create', 'x2_split', 'x3_roll', 'x3_update']) { const m = await (await fetch(`${window.ROOT}/${s}/meta.json`)).json(); EV[s] = m.events; }
      const mark = (s, n) => EV[s].find(e => e.k === 'mark' && e.name === n).t, tap = (s, n) => EV[s].filter(e => e.k === 'tap')[n], typed = (s, n) => EV[s].filter(e => e.k === 'typed')[n].t;

      // progress: three steps along the top, from the first step to the recap
      N.bar = mk(`<div class="abs" style="left:90px;top:84px;width:900px;display:flex;gap:18px;z-index:50;opacity:0">${['Create', 'Split', 'Roll over'].map((s, i) => `<div style="flex:1"><div style="height:12px;border-radius:9px;background:rgba(30,36,32,.13);overflow:hidden"><div class="fill" style="height:100%;width:0;border-radius:9px;background:${C.green}"></div></div><div class="lab" style="font:600 31px ${F.sup};color:${C.mute};margin-top:10px">${i + 1} · ${s}</div></div>`).join('')}</div>`, $s);
      N.fill = [...N.bar.querySelectorAll('.fill')]; N.lab = [...N.bar.querySelectorAll('.lab')];

      // ===== hook: the budget is the slab everything else stands on =====
      N.L0 = layer('linear-gradient(170deg,#F8F3E8 0%,#ECF3E8 100%)', [[C.mint, 1300, 850, 1500, .9], [C.champ, 1200, 100, 300, .9], [C.sage, 900, 0, 1700, .5]]);
      N.h0 = line(N.L0.c, wordsOf('It all builds'), 215, 140); N.h0b = line(N.L0.c, 'on your budget.', 375, 122, { f: F.acc, w: 400, c: C.green, it: true });
      N.h1 = line(N.L0.c, wordsOf('Get it right'), 215, 140); N.h1b = line(N.L0.c, 'in three steps.', 375, 122, { f: F.acc, w: 400, c: C.green, it: true });
      N.slab = mk(`<div class="abs" style="left:110px;top:1390px;width:860px;height:200px;border-radius:52px;background:linear-gradient(135deg,#2F9A4E,${C.emerald});box-shadow:0 50px 120px rgba(20,80,45,.35),inset 0 2px 0 rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;font:800 92px ${F.main};letter-spacing:-3px;color:#fff;opacity:0">Your budget</div>`, N.L0.c);
      N.feat = FEAT.map(([e, s], i) => mk(`<div class="abs" style="left:${150 + (i % 2) * 400}px;top:${1160 - (i >> 1) * 230}px;width:380px;height:206px;border-radius:44px;${glassCss()};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font:600 40px ${F.sup};color:${C.ink};opacity:0"><span style="font-size:64px;line-height:1">${e}</span>${s}</div>`, N.L0.c));
      N.three = ['Create it', 'Split “Other”', 'Roll it over'].map((s, i) => mk(`<div class="abs" style="left:140px;top:${640 + i * 235}px;width:800px;height:200px;border-radius:50px;${glassCss()};display:flex;align-items:center;gap:40px;padding:0 44px;box-sizing:border-box;font:800 74px ${F.main};letter-spacing:-2.4px;color:${C.ink};opacity:0"><span style="width:112px;height:112px;border-radius:50%;background:${C.green};color:#fff;display:flex;align-items:center;justify-content:center;font-size:66px;flex:none">${i + 1}</span>${s}</div>`, N.L0.c));

      // ===== step openers =====
      N.L1 = layer('linear-gradient(170deg,#F7F4EC 0%,#EAF3E8 100%)', [[C.mint, 1300, 540, 700, .9], [C.sage, 1000, 0, 1600, .5], ['#FFF6E3', 900, 1000, 300, .8]]);
      N.c1 = stepCard(N.L1, 1, 'Create it.', 'Kibeti does the maths.', C.green);
      N.L3 = layer('linear-gradient(170deg,#FCF4E2 0%,#F7E7C8 100%)', [['#FFD98A', 1300, 540, 700, .8], [C.peach, 900, 0, 1600, .45], ['#FFF6E3', 900, 1000, 300, .8]]);
      N.c2 = stepCard(N.L3, 2, 'Make it accurate.', 'Empty out “Other”.', C.goldD, 122);
      N.L5 = layer('linear-gradient(170deg,#F2F6FA 0%,#FBEBDD 100%)', [[C.sky, 1300, 200, 400, .95], [C.peach, 1200, 900, 1500, .7], ['#FFF1D6', 900, 540, 900, .8]]);
      N.c3 = stepCard(N.L5, 3, 'Roll it over.', 'Same budget, next month.', C.emerald);

      // ===== step 1 on the phone =====
      N.L2 = layer('linear-gradient(170deg,#F7F4EC 0%,#EAF3E8 100%)', [[C.mint, 1300, 900, 400], [C.sage, 1000, 0, 1600, .5], ['#FFF6E3', 900, 200, 700, .8]]);
      N.p1 = await phone(N.L2, 'x1_create'); N.t1 = tapper(N.p1); N.r1 = ringOn(N.p1);
      N.s1 = says(N.L2, [[T.create, 'Go to Money', 'then Spending plan.', W(0, 26) - .3], [15.1, 'Check your pay', 'and pick your age group.', W(0, 32) - .3], [18.0, 'Taxes come off', 'the rest is split for you.', W(0, 42) - .3], [23.0, 'Look it over', 'and change what’s wrong.', W(0, 49) - .2], [26.6, 'Tap Apply', 'and it’s saved.', 27.7]]);
      const X1 = 'x1_create', a1 = n => tap(X1, n);
      N.f1 = timemap([[11.5, .9], [12.9, a1(0).t], [13.6, 3.6], [14.05, a1(1).t], [14.35, 4.9], [14.6, 5.5], [15.3, 6.9], [16.75, a1(2).t], [17.4, 8.7], [18.1, 8.9], [19.25, 11.5], [20.2, 11.72], [21.5, 13.4], [22.3, 14.6], [23.1, 15.9], [23.55, a1(3).t], [24.2, 19.5], [24.4, 19.85], [25.4, 21.3], [26.7, 22.8], [27.35, a1(4).t], [28.0, 24.9], [30.3, 28.0]]);
      N.k1 = cams([[0, 0, 1, 195, 281], [12.0, 12.8, 1, 195, 520], [13.2, 13.9, 1.05, 195, 510], [14.3, 15.1, 1.05, 195, 390], [17.6, 18.5, 1, 195, 320], [18.9, 19.5, 1.05, 195, 380], [20.0, 20.9, 1, 195, 400], [22.8, 23.4, 1.04, 195, 500], [23.8, 24.5, 1, 195, 300], [25.0, 25.7, 1.05, 195, 340], [26.5, 27.1, 1.03, 195, 540], [27.8, 28.7, 1, 195, 380]]);

      // ===== step 2 on the phone =====
      N.L4 = layer('linear-gradient(170deg,#FCF5E6 0%,#EEF3E2 100%)', [['#FFDF9C', 1300, 850, 350, .75], [C.mint, 1100, 0, 1600, .6], ['#FFF6E3', 900, 200, 700, .8]]);
      N.green4 = mk(`<div class="abs" style="inset:0;background:radial-gradient(circle at 50% 55%,#CDEBB8 0%,#E6F1E2 65%);opacity:0"></div>`, N.L4.bg);
      N.p2 = await phone(N.L4, 'x2_split'); N.t2 = tapper(N.p2); N.r2 = ringOn(N.p2);
      N.s2 = says(N.L4, [[T.split, 'It starts', 'under “Other”.', W(0, 69) - .3], [35.8, 'So say where', 'the money really goes.', W(0, 74) - .3], [39.2, 'Open a category', 'and type your rent.', W(0, 83) - .2], [42.8, 'Then the rest', 'electricity, water, gas.', W(0, 87) - .2], [46.7, 'Watch “Other”', 'go down by itself.', W(0, 94) - .3], [49.5, 'Down to zero?', 'That category is done.', W(0, 103) - .3], [53.8, 'Do the others', 'food, transport, the rest.', W(0, 112) - .3], [57.4, 'Every shilling', 'has a home.', 57.8]]);
      const X2 = 'x2_split', a2 = n => tap(X2, n), CAT = [2, 3, 6, 8, 9, 11, 12, 15, 16];
      N.cat = CAT.map((c, i) => [54.6 + i * .29, mark(X2, 'cat_' + c) - .03]);
      const fA = timemap([[32.4, .4], [35.8, 1.7], [38.9, 2.0], [39.55, a2(0).t], [40.15, 3.95], [40.75, a2(1).t], [41.05, 5.15], [41.45, a2(2).t], [42.2, 7.1], [42.9, 7.5], [43.2, a2(3).t], [43.95, 9.3], [44.4, a2(4).t], [44.95, 11.6], [45.2, a2(5).t], [45.95, 14.2], [48.7, 14.5], [49.15, a2(6).t], [50.3, typed(X2, 4)], [51.4, 17.0], [53.4, 19.6], [53.8, mark(X2, 'closed') - .1], [54.5, mark(X2, 'closed')]]);
      const fB = steps([[0, mark(X2, 'closed')], ...N.cat]), fC = timemap([[57.2, mark(X2, 'cat_16')], [57.6, 26.3], [57.75, 28.6], [58.25, 29.17], [60.2, 29.17]]);
      N.f2 = t => t < 54.55 ? fA(t) : t < 57.2 ? fB(t) : fC(t);
      N.k2 = cams([[0, 0, 1, 195, 440], [36.6, 37.6, 1.05, 195, 410], [39.7, 40.5, 1, 195, 330], [44.7, 45.2, 1, 195, 410], [48.4, 49.1, 1, 195, 520], [49.4, 50.2, 1.05, 195, 470], [53.2, 54.0, 1, 195, 330], [57.2, 57.9, 1, 195, 281]]);
      N.meter = mk(`<div class="abs" style="left:150px;top:1580px;width:780px;height:176px;border-radius:44px;${glassCss()};background:linear-gradient(145deg,rgba(255,255,255,.95),rgba(255,255,255,.84));padding:28px 42px;box-sizing:border-box;opacity:0;z-index:9">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:600 40px ${F.sup};color:${C.mute}">Left in “Other”</span><span class="v" style="font:800 58px ${F.main};letter-spacing:-1.5px;color:${C.goldD}"></span></div>
        <div style="height:18px;border-radius:9px;background:rgba(30,36,32,.1);margin-top:18px;overflow:hidden"><div class="b" style="height:100%;border-radius:9px;background:linear-gradient(90deg,${C.gold},#F2A93B)"></div></div></div>`, N.L4.c);
      N.mv = N.meter.querySelector('.v'); N.mb = N.meter.querySelector('.b');
      const inv = r => { let lo = 40, hi = 52; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fA(m) < r) lo = m; else hi = m; } return lo; };
      N.left = [11575, 3575, 2375, 1875, 875, 0].map((v, i) => [i ? inv(typed(X2, i - 1)) : 0, v]);

      // ===== step 3: the new month =====
      N.L6 = layer('linear-gradient(170deg,#EFF5FA 0%,#FCEBDC 100%)', [[C.sky, 1300, 150, 350, .95], [C.peach, 1200, 950, 1500, .7], ['#FFF1D6', 900, 540, 900, .8]]);
      N.s3 = says(N.L6, [[T.roll, 'New month?', 'Kibeti asks to roll over.', W(0, 130) - .3], [67.2, 'One tap', 'and January is ready.', W(0, 141) - .3]], C.emerald);
      const leaf = (m, d) => `<div style="height:104px;background:${C.clay};display:flex;align-items:center;justify-content:center;font:600 46px ${F.sup};letter-spacing:7px;color:#fff">${m}</div><div style="height:246px;display:flex;align-items:center;justify-content:center;font:800 190px ${F.main};letter-spacing:-8px;color:${C.ink};background:#fff">${d}</div>`;
      N.cal = mk(`<div class="abs" style="left:365px;top:500px;width:350px;height:350px;perspective:1400px;opacity:0"><div style="position:absolute;inset:0;border-radius:56px;overflow:hidden;box-shadow:0 40px 90px rgba(120,60,20,.22)">${leaf('JANUARY', 1)}</div><div class="top" style="position:absolute;inset:0;border-radius:56px;overflow:hidden;transform-origin:50% 0;backface-visibility:hidden;box-shadow:0 20px 50px rgba(120,60,20,.2)">${leaf('DECEMBER', 31)}</div></div>`, N.L6.c); N.calTop = N.cal.querySelector('.top');
      const ASK = [12, 530, 366, 250];
      N.ask = await shotFrame(N.L6, 'x3_roll', ASK, 2.35); N.ask.k = 2.35; N.ask.sheen(0, 9); N.t3 = tapper(N.ask);
      N.p3 = await phone(N.L6, 'x3_roll'); N.same = chip(N.L6, '1 January &nbsp;<b style="color:' + C.green + '">same budget ✓</b>', C.green);
      N.f3 = timemap([[T.roll - .5, 2.6], [67.0, 5.0], [67.8, tap('x3_roll', 0).t], [68.2, tap('x3_roll', 0).t + .1]]);

      N.L7 = layer('linear-gradient(170deg,#FCF0E4 0%,#EEF4EE 100%)', [[C.peach, 1300, 900, 350, .75], [C.sky, 1000, 0, 1500, .7], ['#FFF1D6', 900, 300, 900, .8]]);
      N.s4 = says(N.L7, [[T.upd, 'Rent changed?', 'That’s fine.', 73.0], [74.4, 'Roll over', 'and update.', W(0, 157) - .2], [76.8, 'Fix that line', 'and you’re done.', 78.2]], C.emerald);
      N.rent = mk(`<div class="abs" style="left:190px;top:530px;width:700px;border-radius:52px;${glassCss()};padding:44px 50px;box-sizing:border-box;opacity:0"><div style="font:600 42px ${F.sup};color:${C.mute}">🏠 Rent in January</div><div style="display:flex;align-items:baseline;gap:26px;margin-top:14px;font-family:${F.main};font-weight:800;letter-spacing:-3px"><s style="font-size:62px;color:#A3ABA5">8,000</s><span style="font-size:108px;color:${C.clayD}">8,500</span></div></div>`, N.L7.c);
      N.ask4 = await shotFrame(N.L7, 'x3_update', ASK, 2.35); N.ask4.k = 2.35; N.ask4.sheen(0, 9); N.t4 = tapper(N.ask4);
      N.p4 = await phone(N.L7, 'x3_update'); N.t4b = tapper(N.p4);
      const X4 = 'x3_update'; N.f4 = timemap([[T.upd - .5, 2.4], [74.5, 3.5], [75.4, tap(X4, 0).t], [75.8, tap(X4, 0).t + .1]]);
      N.f5 = timemap([[75.7, 16.5], [76.85, tap(X4, 3).t], [77.75, typed(X4, 0) + .1], [78.6, 19.5], [78.9, tap(X4, 4).t], [79.7, typed(X4, 1) + .1], [80.0, 22.7], [81.2, 23.6]]);
      N.k4 = cams([[0, 0, 1.08, 195, 300], [78.1, 78.75, 1, 195, 520], [79.3, 80.0, 1.06, 195, 560]]);

      // ===== recap =====
      N.L8 = layer('linear-gradient(170deg,#FBF4E6 0%,#F1EBD6 100%)', [[C.goldL, 1300, 540, 1000, .55], [C.mint, 1000, 950, 250, .7], [C.peach, 900, 0, 1700, .3]]);
      N.r8a = line(N.L8.c, wordsOf('Real numbers'), 215, 134); N.r8b = line(N.L8.c, 'for everything else.', 370, 108, { f: F.acc, w: 400, c: C.green, it: true });
      N.r8c = line(N.L8.c, wordsOf('That’s it.'), 215, 140); N.r8d = line(N.L8.c, 'Three steps.', 370, 112, { f: F.acc, w: 400, c: C.green, it: true });
      N.rows = ['Create it', 'Split it', 'Roll it over'].map((s, i) => mk(`<div class="abs" style="left:140px;top:${640 + i * 235}px;width:800px;height:200px;border-radius:50px;${glassCss()};display:flex;align-items:center;gap:40px;padding:0 44px;box-sizing:border-box;font:800 80px ${F.main};letter-spacing:-2.6px;color:${C.ink};opacity:0"><span class="tk" style="width:112px;height:112px;border-radius:50%;background:${C.green};display:flex;align-items:center;justify-content:center;flex:none"><svg width="64" height="64" viewBox="0 0 64 64"><path d="M14 34 L27 47 L51 19" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg></span>${s}</div>`, N.L8.c));

      // ===== end card =====
      N.L9 = layer('linear-gradient(170deg,#15432B 0%,#0D2B1B 100%)', [[C.emerald, 1300, 540, 700, .9], ['#2B8A55', 900, 1000, 1500, .5], [C.gold, 700, 100, 1700, .18]]);
      N.logo = mk(`<div class="abs" style="left:380px;top:470px;width:320px;height:320px;border-radius:84px;${glassCss(true)};display:flex;align-items:center;justify-content:center"><img src="assets/kibeti_logo.jpg" style="width:250px;height:250px;border-radius:64px"></div>`, N.L9.c);
      N.e1 = line(N.L9.c, 'Set up your budget', 880, 104, { c: C.cream }); N.e2 = line(N.L9.c, 'today.', 1005, 124, { f: F.acc, w: 400, c: C.goldL, it: true });
      N.path = mk(`<div class="abs" style="left:540px;top:1240px;transform:translateX(-50%);padding:32px 54px;border-radius:999px;${glassCss(true)};font:600 44px ${F.sup};color:#fff;white-space:nowrap;opacity:0">💰 Money &nbsp;›&nbsp; Spending plan</div>`, N.L9.c);
      N.TAP = { p1: EV[X1].filter(e => e.k === 'tap'), p2: EV[X2].filter(e => e.k === 'tap').map((e, i) => i === 6 ? { ...e, y2: 470 } : e), ask: tap('x3_roll', 0), ask4: tap(X4, 0), p4: [tap(X4, 3), { ...tap(X4, 4), y2: 478 }] };
      N.ty = (e, r) => e.y2 ? lerp(e.y, e.y2, P(r, e.t + .26, .2)) : e.y;
      await N.ask.at(2.6); await N.ask4.at(2.4); await N.p3.at(14.5); await N.p4.at(16.5); await N.p1.at(.9); await N.p2.at(.4);

      // ---- sound: soft, sparse ----
      Object.values(T).slice(0, 9).forEach(x => cue(x - .5, 'whoosh_soft', -12));
      FEAT.forEach((_, i) => cue(1.0 + i * .28, 'note' + i, -18)); cue(W(0, 7) - .1, 'boom', -17); [0, 1, 2].forEach(i => cue(W(0, 15) - .5 + i * .3, 'pop', -16));
      [T.c1, T.c2, T.c3].forEach(x => cue(x + .1, 'chime', -16));
      [12.9, 14.05, 16.75, 23.55, 27.35, 39.55, 40.75, 67.8, 75.4].forEach(x => cue(x, 'click', -13)); cue(27.9, 'ding', -15);
      const keys = (a, z, n) => { for (let i = 0; i < n; i++) cue(lerp(a, z, i / n), 'key', -20); };
      N.left.slice(1).forEach(([x], i) => { keys(x - .4, x, 4); cue(x + .05, i < 4 ? 'tick' : 'ding1', i < 4 ? -15 : -13); });
      N.cat.forEach(([x], i) => cue(x, 'note' + (i % 4), -17)); cue(57.7, 'bell', -14);
      cue(63.35, 'swish', -14); cue(68.4, 'ding', -15); keys(77.3, 77.75, 4); keys(79.3, 79.7, 3); cue(80.0, 'ding1', -15);
      [[164, 0], [166, 1], [168, 2]].forEach(([w, i]) => cue(W(0, w) + .2, 'note' + i, -13)); cue(T.end + .2, 'pop_hi', -14);
    },

    render: async t => {
      // the step bar
      const bo = P(t, T.c1, .5) * (1 - P(t, T.recap - .3, .4)); N.bar.style.opacity = bo;
      [[T.c1, T.c2], [T.c2, T.c3], [T.c3, T.recap]].forEach(([a, z], i) => { N.fill[i].style.width = P(t, a, z - a) * 100 + '%'; N.lab[i].style.color = t >= a - .1 && t < z ? C.ink : C.mute; });

      film(N.L0, t, 0, T.c1, [540, 960]);
      if (t < T.c1 + H) {
        const sw = W(0, 9) - .35, ks = io(P(t, sw, .4));
        riseIn(N.h0, t, -.5, .7); fadeUp(N.h0b, t, W(0, 7) - .35, .7, 24); N.h0.style.opacity = 1 - ks; if (ks > 0) N.h0b.style.opacity = 1 - ks;
        riseIn(N.h1, t, sw + .2, .7); N.h1.style.opacity = clamp(P(t, sw + .15, .2) * 5); fadeUp(N.h1b, t, W(0, 15) - .4, .7, 24);
        // what the app offers hangs in the air until the budget slides in underneath it
        const land = W(0, 7) - .05, kb = ex(P(t, land - .45, .7)), sq = Math.sin(P(t, land, .5) * Math.PI) * (1 - P(t, land, .5));
        N.feat.forEach((n, i) => { const k = ex(P(t, .45 + i * .28, .8)), dr = 1 - ex(P(t, land - .15, .5)); n.style.opacity = clamp(k * 1.5) * (1 - ks);
          n.style.transform = `translateY(${(1 - k) * 70 - dr * 60 + Math.sin(t * 1.3 + i * 1.7) * 12 * dr + ks * 60}px) rotate(${Math.sin(t * .9 + i * 2) * 3 * dr}deg)`; });
        N.slab.style.opacity = clamp(kb * 2) * (1 - ks); N.slab.style.transform = `translateY(${(1 - kb) * 320 + sq * 14 + ks * 80}px) scale(${1 + sq * .02})`;
        N.three.forEach((n, i) => { const k = back(P(t, W(0, 15) - .5 + i * .3, .65), 1.3); n.style.opacity = clamp(k * 2); n.style.transform = `translateX(${(1 - clamp(k)) * 90}px) scale(${lerp(.9, 1, k)})`; });
      }

      film(N.L1, t, T.c1, T.create, [540, 700]); if (t > T.c1 - H && t < T.create + H) N.c1(t, T.c1, W(0, 20) - .3, W(0, 21) + .35);
      film(N.L3, t, T.c2, T.split, [540, 700]); if (t > T.c2 - H && t < T.split + H) N.c2(t, T.c2, W(0, 61) - .3, W(0, 63) + .2);
      film(N.L5, t, T.c3, T.roll, [540, 700]); if (t > T.c3 - H && t < T.roll + H) N.c3(t, T.c3, W(0, 119) - .4, W(0, 122) - .2);

      // ===== 1 create =====
      film(N.L2, t, T.create, T.c2, [540, 1100], .02);
      if (t > T.create - H && t < T.c2 + H) {
        N.s1(t); const r = N.f1(t); N.p1.cam(N.k1(t)); N.p1.place(t, 540, lerp(1180, 1085, ex(P(t, T.create - .2, .9))), 1, 1); await N.p1.at(r);
        N.t1.go(r, N.TAP.p1.map(e => [e.t, ...N.p1.pt(e.x, e.y)]));
        const R = [[15.5, 16.4, [32, 353, 326, 47]], [19.35, 20.05, [44, 434, 302, 52]], [25.5, 26.6, [246, 297, 108, 34]]].find(q => t > q[0] && t < q[1] + .3);
        if (R) ringAt(N.r1, N.p1, R[2], ex(P(t, R[0], .45)), clamp(P(t, R[0], .2) * 5) * (1 - io(P(t, R[1], .25)))); else N.r1.style.opacity = 0;
      }

      // ===== 2 split =====
      film(N.L4, t, T.split, T.c3, [540, 1100], .02);
      if (t > T.split - H && t < T.c3 + H) {
        N.s2(t); const r = N.f2(t); N.green4.style.opacity = io(P(t, 50.4, 1.2));
        N.p2.cam(N.k2(t)); N.p2.place(t, 540, lerp(1180, 1085, ex(P(t, T.split - .2, .9))), 1, 2); await N.p2.at(r); N.p2.sheen(t, 57.6);
        N.t2.go(r, t < 53 ? N.TAP.p2.filter((e, i) => i !== 1 || r < e.t + .1).map(e => [e.t, ...N.p2.pt(e.x, N.ty(e, r))]) : []);
        const R = [[34.4, 36.3, [219, 593, 66, 25]]].find(q => t > q[0] && t < q[1] + .3);
        if (R) ringAt(N.r2, N.p2, R[2], ex(P(t, R[0], .45)), clamp(P(t, R[0], .2) * 5) * (1 - io(P(t, R[1], .25)))); else N.r2.style.opacity = 0;
        // what is left in "Other", as each amount is typed
        let v = N.left[0][1]; for (let i = 1; i < N.left.length; i++) v = lerp(v, N.left[i][1], io(P(t, N.left[i][0] - .1, .45)));
        const km = back(P(t, 40.9, .7), 1.3), kz = io(P(t, 52.9, .4)), zero = v < .5, pu = 1 + .035 * Math.sin(Math.PI * P(t, W(0, 93) - .1, .5)) + .05 * Math.sin(Math.PI * P(t, N.left[5][0] + .3, .5));
        N.meter.style.opacity = clamp(km * 2) * (1 - kz); N.meter.style.transform = `translateY(${(1 - clamp(km)) * 80 + kz * 60 + Math.sin(t * .9) * 3}px) scale(${pu})`;
        N.mv.textContent = zero ? 'KES 0 ✓' : 'KES ' + fmt(v); N.mv.style.color = zero ? C.green : C.goldD; N.mb.style.width = v / 11575 * 100 + '%';
      }

      // ===== 3 roll over =====
      film(N.L6, t, T.roll, T.upd, [540, 1100], .03);
      if (t > T.roll - H && t < T.upd + H) {
        N.s3(t); const sw = 68.25, kx = io(P(t, sw, .45)), kc = back(P(t, T.roll, .8), 1.4);
        N.cal.style.opacity = clamp(kc * 2) * (1 - kx); N.cal.style.transform = `translateY(${Math.sin(t * .9) * 6 - kx * 80}px) scale(${lerp(.8, 1, kc)})`;
        const kf = io(P(t, 63.35, .8)); N.calTop.style.transform = `rotateX(${kf * 130}deg)`; N.calTop.style.opacity = 1 - clamp((kf - .55) * 4);
        const ka = ex(P(t, 64.0, .9)); N.ask.place(t, 540, lerp(1520, 1270, ka) - kx * 60, 1 - kx * .08, 3); N.ask.style.opacity = clamp(P(t, 64.0, .4) * 2) * (1 - kx);
        const r = N.f3(t); await N.ask.at(r); N.t3.go(r, [[N.TAP.ask.t, ...N.ask.pt(N.TAP.ask.x, N.TAP.ask.y)]]);
        const kp = ex(P(t, sw + .1, .8)); N.p3.style.opacity = clamp(P(t, sw + .1, .35) * 1.5); N.p3.cam([1, 195, lerp(281, 330, io(P(t, 69.2, 1.6)))]); N.p3.place(t, 540, lerp(1330, 1085, kp), 1, 4);
        await N.p3.at(14.5); N.p3.sheen(t, 69.0); popChip(N.same, t, W(0, 142) - .1, 99, 1680);
      }

      // ===== 3b roll over and update =====
      film(N.L7, t, T.upd, T.recap, [540, 1100], .03);
      if (t > T.upd - H && t < T.recap + H) {
        N.s4(t); const sw = 75.75, kx = io(P(t, sw, .45)), kr = back(P(t, W(0, 151) - .2, .7), 1.4);
        N.rent.style.opacity = clamp(kr * 2) * (1 - kx); N.rent.style.transform = `translateY(${(1 - clamp(kr)) * 60 - kx * 80 + Math.sin(t * .9) * 5}px) scale(${lerp(.85, 1, kr)})`;
        N.ask4.place(t, 540, lerp(1420, 1270, ex(P(t, T.upd, .9))) - kx * 60, 1 - kx * .08, 5); N.ask4.style.opacity = 1 - kx;
        const r = N.f4(t); await N.ask4.at(r); N.t4.go(r, [[N.TAP.ask4.t, ...N.ask4.pt(N.TAP.ask4.x, N.TAP.ask4.y)]]);
        const kp = ex(P(t, sw + .1, .8)), r5 = N.f5(t); N.p4.style.opacity = clamp(P(t, sw + .1, .35) * 1.5); N.p4.cam(N.k4(t)); N.p4.place(t, 540, lerp(1330, 1085, kp), 1, 6); await N.p4.at(r5);
        N.t4b.go(r5, t > sw + .4 ? N.TAP.p4.map(e => [e.t, ...N.p4.pt(e.x, N.ty(e, r5))]) : []);
      }

      // ===== recap =====
      film(N.L8, t, T.recap, T.end, [540, 960]);
      if (t > T.recap - H && t < T.end + H) {
        [[164, 0], [166, 1], [168, 2]].forEach(([w, i]) => { const n = N.rows[i], k = back(P(t, W(0, w) - .2, .6), 1.3), kt = io(P(t, W(0, w) + .15, .35)); n.style.opacity = clamp(k * 2);
          n.style.transform = `translateX(${(1 - clamp(k)) * -90}px) scale(${lerp(.9, 1, k)})`; n.querySelector('path').style.strokeDashoffset = 1 - kt; });
        const s8 = W(0, 171) - .35, k8 = io(P(t, s8, .35)); riseIn(N.r8c, t, T.recap - .1, .7); N.r8c.style.opacity = 1 - k8; fadeUp(N.r8d, t, T.recap + .3, .7, 24); if (k8 > 0) N.r8d.style.opacity = 1 - k8;
        N.r8a.style.opacity = clamp(P(t, s8 + .15, .2) * 5); riseIn(N.r8a, t, s8 + .2, .7); fadeUp(N.r8b, t, W(0, 174) - .1, .7, 24);
      }

      // ===== end card =====
      film(N.L9, t, T.end, T.dur + 2, [540, 960], .04);
      if (t > T.end - H) {
        const kl = back(P(t, T.end, .8), 1.5); N.logo.style.opacity = clamp(kl * 2);
        N.logo.style.transform = `translateY(${Math.sin(t * .9) * 6}px) perspective(1600px) rotateX(${Math.sin(t * .5) * 4}deg) rotateY(${Math.cos(t * .4) * 5}deg) scale(${lerp(.7, 1, kl)})`;
        fadeUp(N.e1, t, W(0, 182) - .2, .7, 30); fadeUp(N.e2, t, W(0, 188) - .5, .7, 30); { const k = ex(P(t, W(0, 188) - .1, .7)); N.path.style.opacity = k; N.path.style.transform = `translateX(-50%) translateY(${(1 - k) * 30}px)`; }
      }
      return true;
    },
  }));
})();
