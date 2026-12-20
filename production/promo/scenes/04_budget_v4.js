/* Promo 04 (v4 style): Auto Budget, the spending plan.
   Story : 80,000 a month, where should it all go? -> open Auto Budget, pick your age, tap build -> tax comes out first,
           then the rest is split into a plan -> rent, food, transport, savings, each sized to your pay ->
           "every shilling has a job" (the app's own words) -> end card.
   Look  : the v4 system (Bricolage / Outfit / Instrument Serif, glass over drifting light, an always-moving camera).
   Colour: warm clay for the question -> cream + mint for the app -> cream with a full-spectrum split bar (one calm colour
           per category: green for home, gold for savings, warm coral for food, sky for transport...) -> deep forest
           for the categories -> champagne + gold for the win -> forest end card.
   Music : an original lo-fi bed (80.7 BPM). It starts on a bar line, every scene cut sits on a downbeat, and the
           track's own one-bar break lands right before "Every shilling has a job", so the payoff opens the soft outro.  29.5 s */
(() => {
  const { el, css, show, P, eio, back, lerp, clamp, beat, voPlace, timemap } = PROMO;
  const io = eio, ex = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
  const C = { ink: '#1E2420', mute: '#5E6B62', cream: '#F6F0E6', clay: '#D9714E', peach: '#F3B89A', mint: '#BFE3C8', sage: '#9CC5A6',
    green: '#26813E', emerald: '#1F7A47', forest: '#123A26', gold: '#E9B949', goldL: '#F6D77E', goldD: '#B8841C', champ: '#F7EAD0' };
  const F = { main: "'Bricolage Grotesque'", sup: "'Outfit'", acc: "'Instrument Serif'" };
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });

  // voice: each line cut at its pauses and placed on the music's beats
  const { W } = voPlace([
    [0, 0, 3, .30], [0, 4, 9, 3.0],                                  // Eighty thousand a month. | So where should it all go?
    [1, 0, 2, 4.60], [1, 3, 6, 6.02], [1, 7, 9, 7.30],               // Open Auto Budget, | pick your age group | and tap build.
    [2, 0, 5, 9.10], [2, 6, 15, 11.25],                              // Kibeti takes out the tax first, | then splits what's left into a plan made for you.
    [3, 0, 0, 15.0], [3, 1, 1, 15.75], [3, 2, 2, 16.51], [3, 3, 3, 17.26], [3, 4, 9, 18.0],   // Rent. Food. Transport. Savings. | Each one sized to your pay.
    [4, 0, 4, 21.05],                                                // Every shilling has a job.
    [5, 0, 1, 24.05], [5, 2, 4, 24.95], [5, 5, 7, 26.94],            // Your budget, | done in seconds. | Download Kibeti now.
  ], c => cues.push(c));

  // scene cuts, all on downbeats of the music (bars every 2.97 s)
  const T = { app: 4.51, tax: 9.01, cats: 15.0, win: 20.996, end: 23.97, dur: 29.5 };
  const H = .38;                                                     // half-length of a zoom-through transition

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

  // the plan: Auto Budget's split of 57,877 take-home for a 23-29 year old (the app's own figures)
  const SPLIT = [['🏠', 'Home', 23, '#2E7D4F'], ['💰', 'Savings', 16, C.gold], ['🛒', 'Food', 12, '#E58B5F'], ['🚗', 'Transport', 10, '#6FA8DC'],
    ['👨‍👩‍👧', 'Family', 8, '#E7A1B0'], ['📱', 'Phone & data', 8, '#9C8ADE'], ['🛡️', 'Cover', 6, '#3F6E8C'], ['💊', 'Health', 4, '#8FCB9B'],
    ['🎉', 'Social', 4, C.peach], ['🎓', 'Learning', 4, '#C9A26B'], ['💡', 'Digital', 3, '#7FB7BE'], ['🔵', 'Buffer', 2, '#B9C2BA']];
  // the four the voice names, with the rows they sit on in the app's list (rec 8.6, app px) and where their chips settle
  const NAMED = [['🏠', 'Rent', 13312, 125, 300, 330], ['🛒', 'Food', 6945, 275, 780, 330], ['🚗', 'Transport', 5788, 350, 300, 490], ['💰', 'Savings', 9260, 200, 780, 490]];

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
      const tp = (fr, lab, after = 0) => fr.events.find(e => e.k === 'tap' && e.label === lab && e.t > after);
      const SH = 's6_autobudget';

      // ===== 1 hook: the question (warm clay & peach light) =====
      N.L1 = layer('linear-gradient(170deg,#FBF1E7 0%,#F8E3D3 100%)', [[C.peach, 1300, 820, 300], [C.clay, 1000, -100, 1500, .55], ['#FFE7C2', 1100, 300, 900, .9]]);
      N.h1 = line(N.L1.c, wordsOf('Where should') + '<br>' + wordsOf('it all go?'), 250, 128);
      N.p1 = mk(`<div class="abs" style="left:70px;top:0;width:940px;height:540px;border-radius:64px;${glassCss()}"></div>`, N.L1.c);
      N.kes = line(N.p1, 'KES', 70, 58, { f: F.sup, w: 500, c: C.clay, ls: 6 }); N.kes.style.width = '940px';
      N.num = line(N.p1, '80,000', 150, 230, { c: C.ink }); N.num.style.width = '940px';
      N.mo = line(N.p1, 'a month.', 410, 82, { f: F.acc, w: 400, c: C.clay, it: true }); N.mo.style.width = '940px';
      // where could it go? category bubbles drift out around the pay, a little restless
      N.bub = ['🏠', '🛒', '🚗', '📱', '🎉', '💊', '🎓', '👨‍👩‍👧'].map((e, i) => {
        const n = mk(`<div class="abs" style="left:0;top:0;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;${glassCss()};display:flex;align-items:center;justify-content:center;font-size:72px;opacity:0;z-index:3">${e}</div>`, N.L1.c);
        n.to = [[160, 640], [420, 600], [690, 650], [930, 610], [150, 1610], [420, 1680], [680, 1620], [935, 1690]][i]; return n; });

      // ===== 2 the app: clarity (cream, mint) =====
      N.L2 = layer('linear-gradient(170deg,#F7F4EC 0%,#EEF3EA 100%)', [[C.mint, 1300, 900, 400], [C.sage, 1000, 0, 1600, .5], ['#FFF6E3', 900, 200, 700, .8]]);
      N.t2a = line(N.L2.c, wordsOf('Auto Budget'), 190, 132);
      N.t2b = line(N.L2.c, `pick your age, <span style="font-family:${F.acc};font-style:italic;font-weight:400;font-size:84px;color:${C.green}">then tap build.</span>`, 355, 58, { f: F.sup, w: 400, c: C.mute });
      N.form = await shotFrame(N.L2, SH, [12, 55, 366, 435], 2.4); N.form.k = 2.4;
      N.tap1 = tapper(N.form);
      N.ageTap = tp(N.form, '.ab-age-btn[data-ai="1"]'); N.buildTap = tp(N.form, 'Use this and build my budget');
      N.formTaps = [N.ageTap, N.buildTap].map(e => [e.t, ...N.form.pt(e.x, e.y)]);
      N.fmForm = timemap([[T.app, .7], [6.6, N.ageTap.t], [8.15, N.buildTap.t], [T.tax + .5, N.buildTap.t + .6]]);

      // ===== 3 tax first, then the split: cream turning to colour =====
      N.L3 = layer('linear-gradient(170deg,#F8F4EA 0%,#F2EFE4 100%)', [[C.mint, 1200, 950, 300, .8], ['#FFE9B8', 1200, 100, 1500, .6], ['#E4F0E2', 900, 100, 600, .8]]);
      N.t3a = line(N.L3.c, wordsOf('Tax comes out') + '<br>' + wordsOf('first.'), 170, 112);
      N.t3b = line(N.L3.c, wordsOf('Then the rest'), 170, 112);
      N.t3c = line(N.L3.c, 'gets a plan.', 300, 104, { f: F.acc, w: 400, c: C.green, it: true });
      N.tax = await shotFrame(N.L3, SH, [12, 85, 366, 425], 2.4); N.tax.k = 2.4;
      N.ring3 = ringOn(N.tax);
      N.card = mk(`<div class="abs" style="left:60px;top:560px;width:960px;height:900px;border-radius:64px;${glassCss()};opacity:0"></div>`, N.L3.c);
      line(N.card, 'Take-home', 64, 40, { f: F.sup, w: 500, c: C.mute, ls: 4 }).style.width = '960px';
      N.card.num = line(N.card, 'KES 57,877', 118, 140, { c: C.ink }); N.card.num.style.width = '960px';
      N.bar = mk(`<div class="abs" style="left:50px;top:330px;width:860px;height:118px"></div>`, N.card);
      let x = 0; N.segs = SPLIT.map(([e, n, p, c], i) => { const w = 860 * p / 100; const s = mk(`<div class="abs" style="left:${x}px;top:0;width:${w}px;height:118px;background:${c};border-radius:${i === 0 ? '30px 0 0 30px' : i === SPLIT.length - 1 ? '0 30px 30px 0' : '0'}"></div>`, N.bar); s.x = x; s.w = w; x += w; return s; });
      N.whole = mk(`<div class="abs" style="left:0;top:0;width:860px;height:118px;border-radius:30px;background:linear-gradient(90deg,${C.emerald},#2E9A5C)"></div>`, N.bar);
      N.legend = SPLIT.slice(0, 6).map(([e, n, p, c], i) => mk(`<div class="abs" style="left:${70 + (i % 2) * 440}px;top:${500 + Math.floor(i / 2) * 112}px;width:420px;height:90px;display:flex;align-items:center;gap:20px;font-family:${F.sup};font-size:40px;font-weight:500;color:${C.ink};opacity:0">
        <span style="width:30px;height:30px;border-radius:50%;background:${c};flex:none"></span><span style="flex:1">${n}</span><span style="font-family:${F.main};font-weight:800;color:${C.mute};font-size:38px">${p}%</span></div>`, N.card));

      // ===== 4 the categories: steady (deep forest, emerald light) =====
      N.L4 = layer('linear-gradient(170deg,#143F29 0%,#0E2E1D 100%)', [[C.emerald, 1300, 900, 300, .9], ['#2E9A5C', 1000, 0, 1500, .6], ['#3C7A55', 900, 300, 900, .6]]);
      N.list = await shotFrame(N.L4, SH, [12, 85, 366, 500], 2.2, true); N.list.k = 2.2;
      N.ring4 = ringOn(N.list);
      N.chips = NAMED.map(([e, n, v]) => mk(`<div class="abs" style="left:0;top:0;width:440px;height:140px;margin:-70px 0 0 -220px;border-radius:40px;${glassCss(true)};display:flex;align-items:center;gap:22px;padding:0 30px;box-sizing:border-box;opacity:0;z-index:7">
        <span style="font-size:60px">${e}</span><span style="display:flex;flex-direction:column;line-height:1.05"><span style="font-family:${F.sup};font-weight:500;font-size:34px;color:rgba(246,240,230,.85)">${n}</span>
        <span style="font-family:${F.main};font-weight:800;font-size:50px;letter-spacing:-1.5px;color:${C.goldL}">KES ${fmt(v)}</span></span></div>`, N.L4.c));
      N.t4a = line(N.L4.c, wordsOf('Each one,'), 200, 116, { c: C.cream });
      N.t4b = line(N.L4.c, 'sized to your pay.', 340, 104, { f: F.acc, w: 400, c: C.mint, it: true });
      N.fmList = timemap([[18.2, 8.6], [19.3, 9.73], [19.35, 11.3], [20.7, 13.1]]);

      // ===== 5 every shilling has a job: the win (champagne & gold light) =====
      N.L5 = layer('linear-gradient(170deg,#FBF3E2 0%,#F6E6C6 100%)', [[C.goldL, 1400, 540, 1000, .9], ['#FFF4D6', 1000, 900, 200, .8], [C.peach, 900, 0, 1700, .4]]);
      N.burst = mk(`<div class="abs" style="left:-260px;top:300px;width:1600px;height:1600px;border-radius:50%;background:radial-gradient(circle,rgba(255,226,140,.95) 0%,rgba(255,226,140,0) 62%);opacity:0"></div>`, N.L5.c);
      N.t5a = line(N.L5.c, wordsOf('Every shilling'), 190, 120);
      N.t5b = line(N.L5.c, 'has a job.', 330, 120, { f: F.acc, w: 400, c: C.goldD, it: true });
      N.sum = await shotFrame(N.L5, SH, [12, 360, 366, 400], 2.4); N.sum.k = 2.4;
      N.ring5 = ringOn(N.sum); N.tap5 = tapper(N.sum);
      N.applyTap = tp(N.sum, 'Apply to my personal budget'); N.applyAt = 22.75;
      N.fmSum = timemap([[T.win, 18.2], [N.applyAt, N.applyTap.t], [T.end + .5, N.applyTap.t + .05]]);
      N.sparks = [...Array(14)].map((_, i) => mk(`<div class="abs" style="width:${10 + (i % 4) * 5}px;height:${10 + (i % 4) * 5}px;border-radius:50%;background:${i % 3 ? C.gold : '#FFF3C4'};opacity:0;box-shadow:0 0 18px ${C.goldL};z-index:9"></div>`, N.L5.c));

      // ===== 6 end card: trust (forest aurora, glass) =====
      N.L6 = layer('linear-gradient(170deg,#15432B 0%,#0D2B1B 100%)', [[C.emerald, 1300, 540, 700, .9], ['#2B8A55', 900, 1000, 1500, .5], [C.gold, 700, 100, 1700, .18]]);
      N.tile = mk(`<div class="abs" style="left:380px;top:420px;width:320px;height:320px;border-radius:84px;${glassCss(true)};display:flex;align-items:center;justify-content:center"><img src="assets/kibeti_logo.jpg" style="width:250px;height:250px;border-radius:64px"></div>`, N.L6.c);
      N.e1 = line(N.L6.c, 'Your budget,', 830, 112, { c: C.cream });
      N.e2 = line(N.L6.c, 'done in seconds.', 960, 124, { f: F.acc, w: 400, c: C.goldL, it: true });
      const badge = (h, x) => mk(`<div class="abs" style="left:${x}px;top:1190px;width:364px;height:118px;border-radius:32px;display:flex;align-items:center;gap:22px;padding:0 30px;box-sizing:border-box;color:#fff;${glassCss(true)}">${h}</div>`, N.L6.c);
      const bt = (s, b) => `<span style="display:flex;flex-direction:column;font-family:${F.sup};font-weight:600;font-size:40px;line-height:1.05"><small style="font-size:19px;font-weight:500;letter-spacing:1.5px;opacity:.8;text-transform:uppercase">${s}</small>${b}</span>`;
      N.badges = [badge(`<svg width="44" height="48" viewBox="0 0 44 48"><path d="M3 2 L26 24 L3 46 Q1 45 1 42 V6 Q1 3 3 2Z" fill="#34A853"/><path d="M3 2 L33 19 L26 24Z" fill="#FBBC04"/><path d="M3 46 L33 29 L26 24Z" fill="#EA4335"/><path d="M33 19 L42 24 L33 29 L26 24Z" fill="#4285F4"/></svg>${bt('Get it on', 'Google Play')}`, 160),
        badge(`<svg width="46" height="46" viewBox="0 0 46 46"><rect width="46" height="46" rx="11" fill="#1A8CFF"/><path d="M23 9 L13 32 M23 9 L33 32 M10 27 H36" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>${bt('Download on the', 'App Store')}`, 556)];
      N.dl = line(N.L6.c, 'Download Kibeti now', 1360, 42, { f: F.sup, w: 400, c: 'rgba(246,240,230,.75)', ls: 1 });

      await N.form.at(.7); await N.tax.at(4.9); await N.list.at(8.6); await N.sum.at(18.2);
      N.S = W(2, 6);                                                  // "then splits what's left..."

      // ---- sound: soft, sparse, on the beat ----
      cue(.1, 'pop', -15); cue(3.0, 'swish', -14);
      [T.app, T.tax, T.cats, T.end].forEach(x => cue(x - .5, 'whoosh_soft', -11));
      N.formTaps.forEach(([rt]) => { const vt = N.fmForm.inv(rt); if (vt != null) cue(vt, 'click', -13); });
      cue(10.4, 'tick', -14); cue(N.S + .35, 'swish', -14);
      NAMED.forEach((_, i) => cue(W(3, i) - .02, 'note' + i, -12));
      cue(T.win + .05, 'chime', -10);
      cue(N.applyAt, 'click', -12); cue(N.applyAt + .08, 'chaching', -12);
      cue(T.end + .2, 'pop_hi', -13);
    },

    render: async t => {
      // ===== 1 hook =====
      film(N.L1, t, 0, T.app, [540, 960]);
      if (t < T.app + H) {
        const km = io(P(t, 2.75, .9));                                // the pay slides down to make room for the question
        const kp = ex(P(t, -.3, .8)); N.p1.style.opacity = kp;
        N.p1.style.transform = `translateY(${lerp(690, 930, km) + (1 - kp) * 80}px) perspective(2200px) rotateX(${Math.sin(t * .37) * 2}deg) rotateY(${Math.cos(t * .29) * 2.5}deg)`;
        N.num.style.transform = `translateY(${(1 - ex(P(t, -.4, .9))) * 30}px)`;
        fadeUp(N.mo, t, W(0, 2) - .15, .6, 24);
        riseIn(N.h1, t, 2.85, .7, .07);
        N.bub.forEach((b, i) => { const k = back(P(t, 3.05 + i * .09, .8), 1.4), [tx, ty] = b.to;
          const dx = Math.sin(t * (.9 + i * .13) + i) * 16, dy = Math.cos(t * (.8 + i * .11) + i * 2) * 14;
          css(b, { left: lerp(540, tx, k) + dx + 'px', top: lerp(1200, ty, k) + dy + 'px', opacity: clamp(k * 2), transform: `scale(${lerp(.3, 1, clamp(k))}) rotate(${Math.sin(t * .7 + i) * 8}deg)` }); });
      }

      // ===== 2 the app =====
      film(N.L2, t, T.app, T.tax, [540, 1100]);
      if (t > T.app - H && t < T.tax + H) {
        riseIn(N.t2a, t, T.app - .1, .7); fadeUp(N.t2b, t, W(1, 3) - .2, .7, 24);
        const kf = ex(P(t, T.app, .9)); N.form.place(t, 540, lerp(1260, 1190, kf), 1, 1);
        const rt = N.fmForm(t); await N.form.at(rt); N.tap1.go(rt, N.formTaps); N.form.sheen(t, T.app + .5);
      }

      // ===== 3 tax first, then the split =====
      film(N.L3, t, T.tax, T.cats, [540, 1000], .045);
      if (t > T.tax - H && t < T.cats + H) {
        const S = N.S, kg = io(P(t, S - .15, .8));                    // kg: the app crop gives way to the plan
        riseIn(N.t3a, t, T.tax - .1, .7); N.t3a.style.opacity = 1 - clamp(P(t, S - .25, .3));
        show(N.t3b, t > S - .2); riseIn(N.t3b, t, S - .15, .7); fadeUp(N.t3c, t, S + .3, .7, 24);
        const kp = ex(P(t, T.tax, .9)); N.tax.place(t, 540, lerp(1240, 1170, kp) - kg * 260, 1 - kg * .35, 2);
        N.tax.style.opacity = 1 - clamp(kg * 1.4); N.tax.sheen(t, T.tax + .5);
        ringAt(N.ring3, N.tax, [16, 438, 350, 56], ex(P(t, 10.35, .45)), clamp(P(t, 10.35, .2) * 5));
        const kc = ex(P(t, S + .1, .8)); N.card.style.opacity = kc;
        N.card.style.transform = `translateY(${(1 - kc) * 90}px) perspective(2200px) rotateX(${Math.sin(t * .37 + 2) * 2}deg) rotateY(${Math.cos(t * .29 + 2) * 2.5}deg) scale(${lerp(.94, 1, kc)})`;
        // the bar: one block, then it splits into the plan, left to right, a soft gap opening between each part
        const k0 = S + .55; N.whole.style.opacity = 1 - clamp(P(t, k0, .25));
        N.segs.forEach((s, i) => { const k = ex(P(t, k0 + i * .11, .5)), gap = 7 * k;
          css(s, { opacity: clamp(P(t, k0 + i * .11, .15) * 6), transform: `translateX(${(i - 5.5) * gap * .9}px) scaleY(${lerp(.6, 1, k)})` }); });
        N.legend.forEach((n, i) => fadeUp(n, t, k0 + .3 + i * .11, .6, 18));
      }

      // ===== 4 the categories =====
      film(N.L4, t, T.cats, T.win, [540, 1150]);
      if (t > T.cats - H && t < T.win + H) {
        const kp = ex(P(t, T.cats, .9)); N.list.place(t, 540, lerp(1330, 1250, kp), 1, 3); N.list.sheen(t, T.cats + .3);
        await N.list.at(t < 18.2 ? 8.6 : N.fmList(t));
        let cur = -1; NAMED.forEach((_, i) => { if (t >= W(3, i) - .05) cur = i; });
        const kx = io(P(t, 18.0, .5));                                // the chips clear for the line
        if (cur >= 0 && t < 18.1) ringAt(N.ring4, N.list, [16, NAMED[cur][3] + 4, 350, 68], ex(P(t, W(3, cur) - .05, .4)), 1); else N.ring4.style.opacity = 0;
        NAMED.forEach(([, , , ry, sx, sy], i) => { const k = back(P(t, W(3, i) - .05, .7), 1.3), [px, py] = N.list.pt(195, ry + 38);
          const fx = N.list.cx - N.list.W / 2 + px, fy = N.list.cy - N.list.H / 2 + py, c = N.chips[i];
          css(c, { left: lerp(fx, sx, clamp(k)) + 'px', top: lerp(fy, sy, clamp(k)) - kx * 80 + 'px', opacity: clamp(P(t, W(3, i) - .05, .15) * 6) * (1 - kx),
            transform: `scale(${lerp(.5, 1, k) * (1 - kx * .2)}) rotate(${Math.sin(t * .6 + i) * 1.2}deg)` }); });
        riseIn(N.t4a, t, 18.0, .7); fadeUp(N.t4b, t, W(3, 6) - .15, .7, 24);
        show(N.t4a, t > 17.95); show(N.t4b, t > 17.95);
      }

      // ===== 5 every shilling has a job =====
      film(N.L5, t, T.win, T.end, [540, 1000]);
      if (t > T.win - H && t < T.end + H) {
        riseIn(N.t5a, t, T.win - .05, .7); fadeUp(N.t5b, t, W(4, 2) - .2, .7, 24);
        const kp = ex(P(t, T.win, .9)), kz = io(P(t, N.applyAt, 1.4));
        N.sum.place(t, 540, lerp(1260, 1190, kp) - kz * 30, 1 + kz * .04 + .02 * Math.sin(Math.PI * P(t, N.applyAt, .35)), 4);
        const rt = N.fmSum(t); await N.sum.at(rt); N.tap5.go(rt, [[N.applyTap.t, ...N.sum.pt(N.applyTap.x, N.applyTap.y)]]); N.sum.sheen(t, W(4, 1));
        ringAt(N.ring5, N.sum, [22, 664, 334, 34], ex(P(t, W(4, 1) - .1, .45)), clamp(P(t, W(4, 1) - .1, .2) * 5) * (1 - clamp(P(t, N.applyAt - .2, .3))));
        const kb = P(t, N.applyAt, 1.3); N.burst.style.opacity = kb > 0 ? Math.min(1, kb * 4) * (1 - kb * .5) : 0; N.burst.style.transform = `scale(${lerp(.5, 1.1, io(kb))})`;
        const [ax, ay] = N.sum.pt(N.applyTap.x, N.applyTap.y), cx = N.sum.cx - N.sum.W / 2 + ax, cy = N.sum.cy - N.sum.H / 2 + ay;
        N.sparks.forEach((s, i) => { const a = i / 14 * Math.PI * 2 + .3, k = P(t, N.applyAt + (i % 5) * .04, 1.4), d = io(k) * (340 + (i % 4) * 100);
          css(s, { left: cx + Math.cos(a) * d + 'px', top: cy + Math.sin(a) * d * 1.1 + k * k * 120 + 'px', opacity: k > 0 && k < 1 ? (1 - k) : 0 }); });
      }

      // ===== 6 end card =====
      film(N.L6, t, T.end, T.dur + 2, [540, 960], .04);
      if (t > T.end - H) {
        const kl = back(P(t, T.end, .8), 1.5); N.tile.style.opacity = clamp(kl * 2);
        N.tile.style.transform = `translateY(${Math.sin(t * .9) * 6}px) perspective(1600px) rotateX(${Math.sin(t * .5) * 4}deg) rotateY(${Math.cos(t * .4) * 5}deg) scale(${lerp(.7, 1, kl)})`;
        fadeUp(N.e1, t, W(5, 0) - .15, .7, 30); fadeUp(N.e2, t, W(5, 2) - .15, .7, 30);
        N.badges.forEach((g, i) => fadeUp(g, t, W(5, 5) - .3 + i * .12, .7, 30));
        fadeUp(N.dl, t, W(5, 5) + .2, .6, 14);
      }
      return true;
    },
  }));
})();
