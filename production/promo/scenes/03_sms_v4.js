/* Promo 03 (v4 style): paste your M-Pesa, Airtel or bank SMS, and Kibeti sorts them into your budget.
   Story : every payment already texts you -> copy, paste into Kibeti -> one tap picks out every transaction and puts
           each in the right part of your budget -> rent to Home, groceries to Food, fare to Transport ->
           where you stand: Food under plan, Home a little over -> no typing, nothing missed -> download.
   Look  : the v4 system (Bricolage / Outfit / Instrument Serif, glass over drifting light, an always-moving camera).
   Colour: warm clay for the pile of texts -> cream + mint for the app -> deep forest while it sorts ->
           warm champagne for the verdict, where green means under plan and soft clay means over -> forest end card.
   Music : the series lo-fi bed (80.7 BPM) at -40.5 LUFS, cut on its bar lines; its one-bar break lands right before
           "Then you see exactly where you stand", so the verdict opens the soft outro.  29.6 s
   App   : the latest build from mwalimubiashara.com/kibeti (Dec 2026), recorded in s5_smspaste. */
(() => {
  const { el, css, show, P, eio, back, lerp, clamp, beat, voPlace, timemap } = PROMO;
  const io = eio, ex = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
  const C = { ink: '#1E2420', mute: '#5E6B62', cream: '#F6F0E6', clay: '#D9714E', clayD: '#B4532F', peach: '#F3B89A', mint: '#BFE3C8', sage: '#9CC5A6',
    green: '#26813E', emerald: '#1F7A47', forest: '#123A26', gold: '#E9B949', goldL: '#F6D77E', goldD: '#B8841C', champ: '#F7EAD0' };
  const F = { main: "'Bricolage Grotesque'", sup: "'Outfit'", acc: "'Instrument Serif'" };
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });

  // voice: one take, cut at its pauses and placed on the music's beats
  const { W } = voPlace([
    [0, 0, 8, .30],                                   // Every payment you make already sends you a text.
    [0, 9, 15, 3.75], [0, 16, 20, 7.20],              // Copy your M-Pesa, Airtel or bank messages, | and paste them into Kibeti.
    [0, 21, 28, 9.30], [0, 29, 39, 12.40],            // One tap, and it picks out every transaction, | and puts each one in the right part of your budget.
    [0, 40, 42, 15.10], [0, 43, 45, 16.70], [0, 46, 49, 18.0],   // Rent, to Home. | Groceries, to Food. | Your fare, to Transport.
    [0, 50, 56, 21.05], [0, 57, 59, 23.60], [0, 60, 63, 25.10],  // Then you see exactly where you stand. | Food, under plan. | Home, a little over.
    [0, 68, 70, 27.30],                               // Download Kibeti now.
  ], c => cues.push(c));

  // scene cuts on beats of the music (bars every 2.97 s; the track breaks for a bar at 20.33)
  const T = { paste: 3.74, tap: 9.01, sort: 15.0, stand: 20.996, end: 26.94, dur: 29.6 };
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

  // the four texts on the phone (the same ones pasted in the recording)
  const TEXTS = [['M', 'M-PESA', '#2E9A5C', 'Confirmed. Ksh2,350.00 paid to NAIVAS SUPERMARKET. New M-PESA balance is Ksh29,130.00.'],
    ['A', 'AIRTEL MONEY', C.clay, 'You have paid Ksh 120.00 to SUPER METRO SACCO on 06/12/26 at 07:45.'],
    ['K', 'KCB', '#3F6E8C', 'Your account has been debited KES 1,850.00 at JAVA HOUSE on 07/12/2026.'],
    ['E', 'EQUITY BANK', '#8A5A2B', 'Your account has been debited with KES 3,000.00 to ZURI SAVINGS.']];
  const SORTS = [['🏠', 'Rent', 'Home'], ['🛒', 'Groceries', 'Food'], ['🚌', 'Fare', 'Transport']];

  let N = {};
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
      const SH = 's5_smspaste';
      const meta = await (await fetch(`${window.ROOT}/${SH}/meta.json`)).json();
      const ev = {}; meta.events.forEach(e => { if (e.k === 'mark') ev[e.name] = e.t; });
      const tap = lab => meta.events.find(e => e.k === 'tap' && e.label === lab);
      const sw = meta.events.filter(e => e.k === 'swipe');
      N.tText = tap('#smsImportText'); N.tPick = tap('#smsImportBtn'); N.tRev = tap('Review or change them');

      // ===== 1 hook: the texts pile up (warm clay & peach light) =====
      N.L1 = layer('linear-gradient(170deg,#FBF1E7 0%,#F8E3D3 100%)', [[C.peach, 1300, 820, 300], [C.clay, 1000, -100, 1500, .55], ['#FFE7C2', 1100, 300, 900, .9]]);
      N.h1 = line(N.L1.c, wordsOf('Every payment'), 230, 124);
      N.h1b = line(N.L1.c, 'sends you a text.', 372, 100, { f: F.acc, w: 400, c: C.clay, it: true });
      N.bub = TEXTS.map(([i0, who, col, body], i) => mk(`<div class="abs" style="left:70px;top:${600 + i * 232}px;width:940px;height:200px;border-radius:44px;${glassCss()};opacity:0;box-sizing:border-box;padding:30px 36px;display:flex;gap:26px;align-items:flex-start">
        <div style="flex:none;width:76px;height:76px;border-radius:50%;background:${col};color:#fff;display:flex;align-items:center;justify-content:center;font-family:${F.main};font-weight:800;font-size:40px">${i0}</div>
        <div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;font-family:${F.sup};font-weight:600;font-size:30px;letter-spacing:2px;color:${C.ink}"><span>${who}</span><span style="font-weight:400;letter-spacing:0;color:${C.mute};font-size:28px">now</span></div>
        <div style="font-family:${F.sup};font-weight:400;font-size:31px;line-height:1.3;color:#3A443D;margin-top:8px">${body}</div></div></div>`, N.L1.c));

      // ===== 2 copy & paste (cream, mint) =====
      N.L2 = layer('linear-gradient(170deg,#F7F4EC 0%,#EEF3EA 100%)', [[C.mint, 1300, 900, 400], [C.sage, 1000, 0, 1600, .5], ['#FFF6E3', 900, 200, 700, .8]]);
      N.t2a = line(N.L2.c, wordsOf('Copy. Paste.'), 200, 132);
      N.t2b = line(N.L2.c, `M-Pesa, Airtel <span style="font-family:${F.acc};font-style:italic;font-weight:400;font-size:84px;color:${C.green}">or your bank.</span>`, 365, 58, { f: F.sup, w: 400, c: C.mute });
      N.form = await shotFrame(N.L2, SH, [12, 425, 366, 272], 2.5); N.form.k = 2.5;
      N.tap2 = tapper(N.form);
      N.fly = TEXTS.map(([i0, who, col]) => mk(`<div class="abs" style="left:0;top:0;width:300px;height:84px;margin:-42px 0 0 -150px;border-radius:42px;${glassCss()};display:flex;align-items:center;gap:16px;padding:0 22px;box-sizing:border-box;opacity:0;z-index:8">
        <span style="width:46px;height:46px;border-radius:50%;background:${col};color:#fff;display:flex;align-items:center;justify-content:center;font:800 24px ${F.main}">${i0}</span><span style="font:600 24px ${F.sup};letter-spacing:1.5px;color:${C.ink}">${who}</span></div>`, N.L2.c));
      N.fmForm = timemap([[T.paste, 2.4], [6.3, N.tText.t], [7.45, ev.pasted + .05], [T.tap + .5, ev.pick]]);

      // ===== 3 one tap (cream turning gold) =====
      N.L3 = layer('linear-gradient(170deg,#F8F4EA 0%,#F2EFE4 100%)', [[C.mint, 1200, 950, 300, .8], ['#FFE9B8', 1200, 100, 1500, .6], ['#E4F0E2', 900, 100, 600, .8]]);
      N.t3a = line(N.L3.c, wordsOf('One tap.'), 190, 132);
      N.t3b = line(N.L3.c, 'every transaction, picked out.', 350, 78, { f: F.acc, w: 400, c: C.green, it: true });
      N.pick = await shotFrame(N.L3, SH, [12, 425, 366, 375], 2.3); N.pick.k = 2.3;
      N.tap3 = tapper(N.pick);
      N.chip3 = mk(`<div class="abs" style="left:540px;top:520px;padding:20px 40px;border-radius:999px;background:linear-gradient(135deg,${C.goldL},${C.gold});font-family:${F.main};font-weight:800;font-size:46px;letter-spacing:-1px;color:${C.ink};white-space:nowrap;opacity:0;z-index:9;box-shadow:0 20px 50px rgba(120,80,0,.25);transform-origin:50% 50%">6 found · KES 22,320</div>`, N.L3.c);
      N.fmPick = timemap([[T.tap, ev.pick], [9.75, N.tPick.t], [11.2, ev.review - .1], [12.35, N.tRev.t], [T.sort + .5, sw[0].t]]);

      // ===== 4 sorting: steady (deep forest, emerald light) =====
      N.L4 = layer('linear-gradient(170deg,#143F29 0%,#0E2E1D 100%)', [[C.emerald, 1300, 900, 300, .9], ['#2E9A5C', 1000, 0, 1500, .6], ['#3C7A55', 900, 300, 900, .6]]);
      N.list = await shotFrame(N.L4, SH, [12, 40, 366, 420], 2.3, true); N.list.k = 2.3;
      N.sorts = SORTS.map(([e, a, b]) => mk(`<div class="abs" style="left:0;top:0;width:760px;height:120px;margin:-60px 0 0 -380px;border-radius:40px;${glassCss(true)};display:flex;align-items:center;gap:24px;padding:0 36px;box-sizing:border-box;opacity:0;z-index:7">
        <span style="font-size:56px">${e}</span><span style="font:500 44px ${F.sup};color:${C.cream}">${a}</span>
        <span style="font:800 44px ${F.main};color:${C.goldL}">→</span><span style="font:800 50px ${F.main};letter-spacing:-1.5px;color:${C.cream}">${b}</span></div>`, N.L4.c));
      N.fmList = timemap([[T.sort - .4, sw[0].t], [16.55, sw[0].t + sw[0].dur], [17.6, sw[1].t], [19.3, sw[1].t + sw[1].dur], [T.stand + .5, sw[1].t + sw[1].dur + .3]]);

      // ===== 5 where you stand (warm champagne; green = under plan, soft clay = over) =====
      N.L5 = layer('linear-gradient(170deg,#FBF4E6 0%,#F4EAD6 100%)', [[C.goldL, 1300, 540, 1000, .55], [C.mint, 1000, 950, 250, .6], [C.peach, 900, 0, 1700, .4]]);
      N.t5a = line(N.L5.c, wordsOf('Exactly where'), 190, 124);
      N.t5b = line(N.L5.c, 'you stand.', 330, 112, { f: F.acc, w: 400, c: C.green, it: true });
      N.glance = await shotFrame(N.L5, SH, [12, 185, 366, 160], 2.4); N.glance.k = 2.4;
      N.rows = await shotFrame(N.L5, SH, [12, 230, 366, 360], 2.4); N.rows.k = 2.4;
      N.ringF = ringOn(N.rows, '#2E9A5C'); N.ringH = ringOn(N.rows, C.clay);
      const verdict = (txt, amt, word, fg, bg, bd) => mk(`<div class="abs" style="left:0;top:0;width:820px;height:130px;margin:-65px 0 0 -410px;border-radius:44px;background:${bg};border:2px solid ${bd};backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);box-shadow:0 30px 70px rgba(60,40,10,.14);display:flex;align-items:center;justify-content:space-between;padding:0 40px;box-sizing:border-box;opacity:0;z-index:7">
        <span style="font:800 52px ${F.main};letter-spacing:-1.5px;color:${C.ink}">${txt}</span><span style="display:flex;flex-direction:column;align-items:flex-end;line-height:1.02"><span style="font:800 44px ${F.main};letter-spacing:-1px;color:${fg}">KES ${amt}</span><span style="font:italic 400 38px ${F.acc};color:${fg}">${word}</span></span></div>`, N.L5.c);
      N.vF = verdict('🛒 Food', '2,745', 'under plan', '#1F6B3A', 'rgba(225,243,230,.78)', 'rgba(38,129,62,.35)');
      N.vH = verdict('🏠 Home', '1,689', 'a little over', C.clayD, 'rgba(251,232,222,.8)', 'rgba(217,113,78,.4)');

      // ===== 6 end card: trust (forest aurora, glass) =====
      N.L6 = layer('linear-gradient(170deg,#15432B 0%,#0D2B1B 100%)', [[C.emerald, 1300, 540, 700, .9], ['#2B8A55', 900, 1000, 1500, .5], [C.gold, 700, 100, 1700, .18]]);
      N.tile = mk(`<div class="abs" style="left:380px;top:420px;width:320px;height:320px;border-radius:84px;${glassCss(true)};display:flex;align-items:center;justify-content:center"><img src="assets/kibeti_logo.jpg" style="width:250px;height:250px;border-radius:64px"></div>`, N.L6.c);
      N.e1 = line(N.L6.c, 'No typing.', 830, 112, { c: C.cream });
      N.e2 = line(N.L6.c, 'Nothing missed.', 960, 124, { f: F.acc, w: 400, c: C.goldL, it: true });
      const badge = (h, x) => mk(`<div class="abs" style="left:${x}px;top:1190px;width:364px;height:118px;border-radius:32px;display:flex;align-items:center;gap:22px;padding:0 30px;box-sizing:border-box;color:#fff;${glassCss(true)}">${h}</div>`, N.L6.c);
      const bt = (s, b) => `<span style="display:flex;flex-direction:column;font-family:${F.sup};font-weight:600;font-size:40px;line-height:1.05"><small style="font-size:19px;font-weight:500;letter-spacing:1.5px;opacity:.8;text-transform:uppercase">${s}</small>${b}</span>`;
      N.badges = [badge(`<svg width="44" height="48" viewBox="0 0 44 48"><path d="M3 2 L26 24 L3 46 Q1 45 1 42 V6 Q1 3 3 2Z" fill="#34A853"/><path d="M3 2 L33 19 L26 24Z" fill="#FBBC04"/><path d="M3 46 L33 29 L26 24Z" fill="#EA4335"/><path d="M33 19 L42 24 L33 29 L26 24Z" fill="#4285F4"/></svg>${bt('Get it on', 'Google Play')}`, 160),
        badge(`<svg width="46" height="46" viewBox="0 0 46 46"><rect width="46" height="46" rx="11" fill="#1A8CFF"/><path d="M23 9 L13 32 M23 9 L33 32 M10 27 H36" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>${bt('Download on the', 'App Store')}`, 556)];
      N.dl = line(N.L6.c, 'Download Kibeti now', 1360, 42, { f: F.sup, w: 400, c: 'rgba(246,240,230,.75)', ls: 1 });

      N.glanceAt = ev.glance + .9; N.rowsAt = ev.rows + .9;
      await N.form.at(2.4); await N.pick.at(ev.pick); await N.list.at(sw[0].t); await N.glance.at(N.glanceAt); await N.rows.at(N.rowsAt);
      N.bubAt = [-.3, .75, 1.5, 2.25];

      // ---- sound: soft, sparse, on the beat ----
      N.bubAt.slice(1).forEach((x, i) => cue(x, i % 2 ? 'pop2' : 'pop', -16));
      [T.paste, T.tap, T.sort, T.end].forEach(x => cue(x - .5, 'whoosh_soft', -11));
      cue(6.3, 'click', -13); cue(7.45, 'swish', -14); cue(9.75, 'click', -12); cue(11.25, 'chaching', -14); cue(12.35, 'click', -13);
      SORTS.forEach((_, i) => cue(W(0, [40, 43, 46][i]) - .02, 'note' + i, -13));
      cue(T.stand + .05, 'chime', -11); cue(W(0, 57) - .02, 'pluck', -12); cue(W(0, 60) - .02, 'tick', -12);
      cue(T.end + .2, 'pop_hi', -13);
    },

    render: async t => {
      // ===== 1 hook =====
      film(N.L1, t, 0, T.paste, [540, 960]);
      if (t < T.paste + H) {
        riseIn(N.h1, t, -.6, .7); fadeUp(N.h1b, t, W(0, 4) - .2, .7, 24);
        N.bub.forEach((b, i) => { const k = back(P(t, N.bubAt[i], .6), 1.5);
          b.style.opacity = clamp(k * 2); b.style.transform = `translateY(${(1 - clamp(k)) * 90 + Math.sin(t * .8 + i) * 5}px) perspective(2200px) rotateX(${Math.sin(t * .37 + i) * 2}deg) rotateY(${Math.cos(t * .29 + i) * 2.5}deg) scale(${lerp(.88, 1, k)})`; });
      }

      // ===== 2 copy & paste =====
      film(N.L2, t, T.paste, T.tap, [540, 1150]);
      if (t > T.paste - H && t < T.tap + H) {
        riseIn(N.t2a, t, T.paste - .1, .7); fadeUp(N.t2b, t, W(0, 12) - .3, .7, 24);
        const kf = ex(P(t, T.paste, .9)); N.form.place(t, 540, lerp(1240, 1170, kf), 1, 1);
        const rt = N.fmForm(t); await N.form.at(rt); N.tap2.go(rt, [[N.tText.t, ...N.form.pt(N.tText.x, N.tText.y)]]); N.form.sheen(t, 7.5);
        // the texts fly into the box as the voice says "paste"
        const [px, py] = N.form.pt(195, 530), tx = N.form.cx - N.form.W / 2 + px, ty = N.form.cy - N.form.H / 2 + py;
        N.fly.forEach((f, i) => { const k = io(P(t, 6.75 + i * .1, .75)), sx = [260, 820, 260, 820][i], sy = [560, 600, 700, 740][i];
          css(f, { left: lerp(sx, tx, k) + 'px', top: lerp(sy, ty, k) - Math.sin(Math.PI * k) * 120 + 'px', opacity: clamp(P(t, 6.6 + i * .1, .15) * 6) * (1 - clamp(P(t, 7.3 + i * .1, .2) * 5)), transform: `scale(${lerp(1, .45, k)})` }); });
      }

      // ===== 3 one tap =====
      film(N.L3, t, T.tap, T.sort, [540, 1100]);
      if (t > T.tap - H && t < T.sort + H) {
        riseIn(N.t3a, t, T.tap - .1, .7); fadeUp(N.t3b, t, W(0, 25) - .2, .7, 24);
        const kp = ex(P(t, T.tap, .9)); N.pick.place(t, 540, lerp(1300, 1220, kp), 1, 2); N.pick.sheen(t, 11.2);
        const rt = N.fmPick(t); await N.pick.at(rt); N.tap3.go(rt, [[N.tPick.t, ...N.pick.pt(N.tPick.x, N.tPick.y)], [N.tRev.t, ...N.pick.pt(N.tRev.x, N.tRev.y)]]);
        const kc = back(P(t, 11.25, .6), 1.6); N.chip3.style.opacity = clamp(P(t, 11.25, .15) * 6) * (1 - clamp(P(t, 14.3, .4)));
        N.chip3.style.transform = `translateX(-50%) translateY(${(1 - clamp(kc)) * 50}px) scale(${lerp(.6, 1, kc)})`;
      }

      // ===== 4 sorting =====
      film(N.L4, t, T.sort, T.stand, [540, 1150]);
      if (t > T.sort - H && t < T.stand + H) {
        const kp = ex(P(t, T.sort, .9)); N.list.place(t, 540, lerp(1330, 1260, kp), 1, 3); N.list.sheen(t, T.sort + .3);
        await N.list.at(N.fmList(t));
        N.sorts.forEach((s, i) => { const t0 = W(0, [40, 43, 46][i]) - .1, k = back(P(t, t0, .7), 1.4);
          css(s, { left: '540px', top: 300 + i * 150 + 'px', opacity: clamp(P(t, t0, .15) * 6), transform: `translateX(${(1 - clamp(k)) * -120}px) scale(${lerp(.7, 1, k)}) rotate(${Math.sin(t * .6 + i) * .8}deg)` }); });
      }

      // ===== 5 where you stand =====
      film(N.L5, t, T.stand, T.end, [540, 1000]);
      if (t > T.stand - H && t < T.end + H) {
        const sw = W(0, 57) - .45;                                    // the glance gives way to the category rows
        riseIn(N.t5a, t, T.stand - .05, .7); fadeUp(N.t5b, t, W(0, 54) - .2, .7, 24);
        const kt = io(P(t, sw, .5)); N.t5a.style.opacity = N.t5b.style.opacity = 1 - kt;
        const kg = ex(P(t, T.stand, .9)), kx = io(P(t, sw, .6));
        N.glance.place(t, 540, lerp(1250, 1160, kg) - kx * 300, 1 - kx * .2, 4); N.glance.style.opacity = 1 - clamp(kx * 1.5); N.glance.sheen(t, T.stand + .4);
        N.rows.place(t, 540, lerp(1500, 1200, ex(P(t, sw + .1, .8))), 1, 5); N.rows.style.opacity = clamp(P(t, sw + .1, .4) * 2.5);
        ringAt(N.ringF, N.rows, [16, 290, 358, 48], ex(P(t, W(0, 57) - .05, .45)), clamp(P(t, W(0, 57) - .05, .2) * 5));
        ringAt(N.ringH, N.rows, [16, 380, 358, 46], ex(P(t, W(0, 60) - .05, .45)), clamp(P(t, W(0, 60) - .05, .2) * 5));
        [[N.vF, W(0, 57) - .1, 300], [N.vH, W(0, 60) - .1, 460]].forEach(([v, t0, y], i) => { const k = back(P(t, t0, .7), 1.4);
          css(v, { left: '540px', top: y + Math.sin(t * .8 + i) * 4 + 'px', opacity: clamp(P(t, t0, .15) * 6), transform: `translateY(${(1 - clamp(k)) * 50}px) scale(${lerp(.75, 1, k)})` }); });
      }

      // ===== 6 end card =====
      film(N.L6, t, T.end, T.dur + 2, [540, 960], .04);
      if (t > T.end - H) {
        const kl = back(P(t, T.end, .8), 1.5); N.tile.style.opacity = clamp(kl * 2);
        N.tile.style.transform = `translateY(${Math.sin(t * .9) * 6}px) perspective(1600px) rotateX(${Math.sin(t * .5) * 4}deg) rotateY(${Math.cos(t * .4) * 5}deg) scale(${lerp(.7, 1, kl)})`;
        fadeUp(N.e1, t, T.end + .15, .7, 30); fadeUp(N.e2, t, T.end + .45, .7, 30);
        N.badges.forEach((g, i) => fadeUp(g, t, W(0, 68) - .3 + i * .12, .7, 30));
        fadeUp(N.dl, t, W(0, 68) + .2, .6, 14);
      }
      return true;
    },
  }));
})();
