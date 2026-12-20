/* Promo 05 (v4 style): Bills & renewals. Tap the bills you pay, pick the day; yearly renewals are split into months
   and put in the budget; every due date in one list, with a heads-up before each one.
   Story : rent on the 5th, tokens, Wi-Fi, school fees... and the insurance renewal you forgot -> tap your bills, pick
           the day -> 30 seconds, reminders on -> a big yearly bill is split into months, into your budget ->
           every due date in one place, with a heads-up -> download.
   Look  : the v4 system (Bricolage / Outfit / Instrument Serif, glass over drifting light, an always-moving camera).
   Colour: warm peach & clay for the pile of due dates (urgency) -> cream + mint for the easy set-up (calm) ->
           champagne gold for the renewal (money, value) -> cool sea-glass for the list (order, reliability) -> forest end.
   Music : the series lo-fi bed (80.7 BPM) at -40.5 LUFS; cuts on its beats; the one-bar break lands right before
           the list opens.  29.6 s
   App   : the latest build from mwalimubiashara.com/kibeti (Dec 2026), recorded in s7_bills. */
(() => {
  const { el, css, show, P, eio, back, lerp, clamp, beat, voPlace, timemap } = PROMO;
  const io = eio, ex = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
  const C = { ink: '#1E2420', mute: '#5E6B62', cream: '#F6F0E6', clay: '#D9714E', clayD: '#B4532F', peach: '#F3B89A', mint: '#BFE3C8', sage: '#9CC5A6',
    green: '#26813E', emerald: '#1F7A47', forest: '#123A26', gold: '#E9B949', goldL: '#F6D77E', goldD: '#B8841C', champ: '#F7EAD0' };
  const F = { main: "'Bricolage Grotesque'", sup: "'Outfit'", acc: "'Instrument Serif'" };
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });

  // voice: six lines, cut at their pauses and placed on the music's beats
  const { W } = voPlace([
    [0, 0, 3, .25], [0, 4, 6, 1.70], [0, 7, 8, 3.80], [0, 9, 14, 5.25],   // Rent on the fifth. | Tokens, Wi-Fi, | school fees... | and that insurance renewal you forgot.
    [1, 0, 4, 7.80], [1, 5, 11, 9.25],                                    // Tap the bills you pay, | and pick the day they're due.
    [2, 0, 1, 11.0], [2, 2, 6, 12.05],                                    // Thirty seconds, | and your reminders are on.
    [3, 0, 3, 15.25], [3, 4, 8, 16.75], [3, 9, 14, 19.0],                 // A big yearly bill? | Kibeti splits it into months, | and puts it in your budget.
    [4, 0, 5, 21.25], [4, 6, 12, 23.85],                                  // Every due date in one place, | with a heads-up before each one.
    [5, 0, 2, 27.25],                                                     // Download Kibeti now.
  ], c => cues.push(c));

  // scene cuts on beats of the music (the track breaks for a bar at 20.33)
  const T = { quick: 7.50, renew: 15.01, list: 21.0, end: 26.94, dur: 29.6 };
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
  // the bills on the hook (the same ones set in the recording)
  const BILLS = [['5', 'DEC', 'Rent', 'KES 14,000', '🏠'], ['3', 'DEC', 'KPLC tokens', 'KES 2,500', '⚡'],
    ['12', 'DEC', 'Wi-Fi', 'KES 2,999', '📶'], ['5', 'JAN', 'School fees', 'KES 24,000', '🎒']];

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
      const SH = 's7_bills';
      const meta = await (await fetch(`${window.ROOT}/${SH}/meta.json`)).json();
      const ev = {}; meta.events.forEach(e => { if (e.k === 'mark') ev[e.name] = e.t; });
      const tap = lab => meta.events.find(e => e.k === 'tap' && e.label === lab);
      N.chipTaps = ['Rent', 'KPLC tokens / bill', 'Wi-Fi', 'School fees', 'SHA', '5th', 'Show my answer'].map(tap);
      N.tVeh = tap('Vehicle insurance (comprehensive)'); N.tAdd = tap('Add KES 3,000 a month'); N.tPaid = tap('button[title="Mark paid"]');
      N.tSearch = tap('.pk-search');

      // ===== 1 hook: the due dates pile up (warm peach & clay: urgency) =====
      N.L1 = layer('linear-gradient(170deg,#FBF1E7 0%,#F8E1D0 100%)', [[C.peach, 1300, 820, 300], [C.clay, 1000, -100, 1500, .55], ['#FFE7C2', 1100, 300, 900, .9]]);
      N.h1 = line(N.L1.c, wordsOf('Every bill'), 210, 132);
      N.h1b = line(N.L1.c, 'has a due date.', 360, 100, { f: F.acc, w: 400, c: C.clay, it: true });
      const tile = (d, m, name, amt, ic, w, h, extra = '') => mk(`<div class="abs" style="left:0;top:0;width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;border-radius:44px;${glassCss()};opacity:0;box-sizing:border-box;padding:0 30px;display:flex;gap:26px;align-items:center;${extra}">
        <div style="flex:none;width:112px;height:124px;border-radius:28px;background:rgba(255,255,255,.75);border:1.5px solid rgba(255,255,255,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(90,50,20,.08)">
          <span style="font:600 22px ${F.sup};letter-spacing:3px;color:${C.clay}">${m}</span><span style="font:800 60px ${F.main};letter-spacing:-2px;line-height:1;color:${C.ink}">${d}</span></div>
        <div style="flex:1;min-width:0"><div style="font:600 40px ${F.sup};color:${C.ink};white-space:nowrap">${ic} ${name}</div><div style="font:400 34px ${F.sup};color:${C.mute};margin-top:6px">${amt}</div></div></div>`, N.L1.c);
      N.tiles = BILLS.map(([d, m, n, a, ic]) => tile(d, m, n, a, ic, 455, 210));
      N.renew = tile('15', 'DEC', 'Car insurance renewal', 'KES 36,000 · once a year', '🚗', 930, 250,
        `background:linear-gradient(145deg,rgba(255,236,226,.8),rgba(250,214,196,.5));border:2px solid rgba(217,113,78,.55);box-shadow:0 50px 120px rgba(150,60,20,.22),inset 0 1px 0 rgba(255,255,255,.9)`);
      N.bang = mk(`<div class="abs" style="right:-22px;top:-22px;width:76px;height:76px;border-radius:50%;background:${C.clay};color:#fff;font:800 48px ${F.main};display:flex;align-items:center;justify-content:center;box-shadow:0 12px 28px rgba(180,83,47,.4)">!</div>`, N.renew);

      // ===== 2 quick answer -> reminders on (cream, mint: calm and easy) =====
      N.L2 = layer('linear-gradient(170deg,#F7F4EC 0%,#EEF3EA 100%)', [[C.mint, 1300, 900, 400], [C.sage, 1000, 0, 1600, .5], ['#FFF6E3', 900, 200, 700, .8]]);
      N.t2a = line(N.L2.c, wordsOf('Tap your bills.'), 190, 124);
      N.t2b = line(N.L2.c, 'pick the day.', 335, 100, { f: F.acc, w: 400, c: C.green, it: true });
      N.t3a = line(N.L2.c, wordsOf('30 seconds.'), 190, 132);
      N.t3b = line(N.L2.c, 'reminders on.', 340, 104, { f: F.acc, w: 400, c: C.green, it: true });
      N.quick = await shotFrame(N.L2, SH, [12, 318, 366, 470], 2.2); N.quick.k = 2.2;
      N.tap2 = tapper(N.quick);
      N.fmQ = timemap([[T.quick - .4, 3.0], [7.8, N.chipTaps[0].t], [8.95, N.chipTaps[4].t], [W(1, 8) + .05, N.chipTaps[5].t], [11.35, N.chipTaps[6].t], [12.1, N.chipTaps[6].t + .9], [T.renew + .5, ev.done - .3]]);

      // ===== 3 the yearly bill, split into months (champagne gold: money, value) =====
      N.L3 = layer('linear-gradient(170deg,#FBF4E6 0%,#F4EAD6 100%)', [[C.goldL, 1300, 540, 1000, .55], [C.mint, 1000, 950, 250, .5], [C.peach, 900, 0, 1700, .4]]);
      N.t4a = line(N.L3.c, wordsOf('Big yearly bill?'), 190, 118);
      N.t4b = line(N.L3.c, 'split into months.', 330, 100, { f: F.acc, w: 400, c: C.goldD, it: true });
      N.form = await shotFrame(N.L3, SH, [12, 140, 366, 420], 2.25); N.form.k = 2.25;
      N.offer = await shotFrame(N.L3, SH, [12, 520, 366, 270], 2.4); N.offer.k = 2.4;
      N.tap3 = tapper(N.form); N.tap3b = tapper(N.offer);
      N.chip4 = mk(`<div class="abs" style="left:540px;top:0;display:flex;align-items:center;gap:22px;padding:22px 40px;border-radius:999px;background:linear-gradient(135deg,${C.goldL},${C.gold});font-family:${F.main};font-weight:800;font-size:44px;letter-spacing:-1px;color:${C.ink};white-space:nowrap;opacity:0;z-index:9;box-shadow:0 20px 50px rgba(120,80,0,.25)">
        <span style="font-weight:600;opacity:.75">KES 36,000 a year</span><span>→</span><span>KES 3,000 a month</span></div>`, N.L3.c);
      N.fmForm = timemap([[T.renew - .4, ev.picker + .3], [16.2, N.tSearch.t + 1.6], [16.85, N.tVeh.t], [17.25, N.tVeh.t + .6], [17.35, 28.55], [18.6, 29.2]]);
      N.fmOffer = timemap([[18.2, ev.offer - .1], [19.85, N.tAdd.t], [T.list + .5, N.tAdd.t + 1.1]]);
      N.swap4 = 18.25;

      // ===== 4 every due date, one place (cool sea-glass: order, reliability) =====
      N.L4 = layer('linear-gradient(170deg,#EEF5F2 0%,#E2EEEA 100%)', [['#BFE0D6', 1300, 880, 300, .9], ['#CFE6F0', 1000, 0, 1500, .6], [C.mint, 900, 300, 900, .5]]);
      N.t5a = line(N.L4.c, wordsOf('Every due date.'), 190, 118);
      N.t5b = line(N.L4.c, 'in one place.', 330, 100, { f: F.acc, w: 400, c: C.emerald, it: true });
      N.list = await shotFrame(N.L4, SH, [12, 196, 366, 470], 2.25); N.list.k = 2.25;
      N.ringK = ringOn(N.list, C.gold);
      N.tap5 = tapper(N.list);
      N.note = await shotFrame(N.L4, SH, [14, 20, 362, 74], 2.5, false, 14); N.note.k = 2.5;
      N.paid = mk(`<div class="abs" style="left:540px;top:0;padding:18px 36px;border-radius:999px;background:rgba(225,243,230,.85);border:2px solid rgba(38,129,62,.35);backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);font:800 40px ${F.main};letter-spacing:-1px;color:#1F6B3A;white-space:nowrap;opacity:0;z-index:9;box-shadow:0 20px 50px rgba(20,60,30,.14)">✓ Rent, marked paid</div>`, N.L4.c);
      N.fmList = timemap([[T.list - .4, ev.list + .1], [25.5, N.tPaid.t - .4], [25.95, N.tPaid.t], [T.end + .5, N.tPaid.t + 1.9]]);
      N.noteAt = 36.6;

      // ===== 5 end card (forest aurora, glass) =====
      N.L6 = layer('linear-gradient(170deg,#15432B 0%,#0D2B1B 100%)', [[C.emerald, 1300, 540, 700, .9], ['#2B8A55', 900, 1000, 1500, .5], [C.gold, 700, 100, 1700, .18]]);
      N.tileL = mk(`<div class="abs" style="left:380px;top:420px;width:320px;height:320px;border-radius:84px;${glassCss(true)};display:flex;align-items:center;justify-content:center"><img src="assets/kibeti_logo.jpg" style="width:250px;height:250px;border-radius:64px"></div>`, N.L6.c);
      N.e1 = line(N.L6.c, 'Never miss', 830, 112, { c: C.cream });
      N.e2 = line(N.L6.c, 'a due date.', 960, 124, { f: F.acc, w: 400, c: C.goldL, it: true });
      const badge = (h, x) => mk(`<div class="abs" style="left:${x}px;top:1190px;width:364px;height:118px;border-radius:32px;display:flex;align-items:center;gap:22px;padding:0 30px;box-sizing:border-box;color:#fff;${glassCss(true)}">${h}</div>`, N.L6.c);
      const bt = (s, b) => `<span style="display:flex;flex-direction:column;font-family:${F.sup};font-weight:600;font-size:40px;line-height:1.05"><small style="font-size:19px;font-weight:500;letter-spacing:1.5px;opacity:.8;text-transform:uppercase">${s}</small>${b}</span>`;
      N.badges = [badge(`<svg width="44" height="48" viewBox="0 0 44 48"><path d="M3 2 L26 24 L3 46 Q1 45 1 42 V6 Q1 3 3 2Z" fill="#34A853"/><path d="M3 2 L33 19 L26 24Z" fill="#FBBC04"/><path d="M3 46 L33 29 L26 24Z" fill="#EA4335"/><path d="M33 19 L42 24 L33 29 L26 24Z" fill="#4285F4"/></svg>${bt('Get it on', 'Google Play')}`, 160),
        badge(`<svg width="46" height="46" viewBox="0 0 46 46"><rect width="46" height="46" rx="11" fill="#1A8CFF"/><path d="M23 9 L13 32 M23 9 L33 32 M10 27 H36" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>${bt('Download on the', 'App Store')}`, 556)];
      N.dl = line(N.L6.c, 'Download Kibeti now', 1360, 42, { f: F.sup, w: 400, c: 'rgba(246,240,230,.75)', ls: 1 });

      await N.quick.at(3.0); await N.form.at(ev.picker + .3); await N.offer.at(ev.offer); await N.list.at(ev.list); await N.note.at(N.noteAt);
      N.tileAt = [W(0, 0) - .25, W(0, 4) - .1, W(0, 5) - .1, W(0, 7) - .1]; N.renewAt = W(0, 11) - .15;

      // ---- sound: soft, sparse, on the beat ----
      N.tileAt.forEach((x, i) => cue(x + .05, ['pop', 'pop2', 'pop', 'pop2'][i], -16));
      cue(N.renewAt + .05, 'drop', -13); cue(N.renewAt + .35, 'tick', -15);
      [T.quick, T.renew, T.list, T.end].forEach(x => cue(x - .5, 'whoosh_soft', -11));
      N.chipTaps.slice(0, 6).forEach((e, i) => { const v = N.fmQ.inv(e.t); v && cue(v, i === 5 ? 'click' : 'note' + (i % 4), -15); });
      cue(N.fmQ.inv(N.chipTaps[6].t), 'click', -12); cue(12.05, 'chime', -11);
      cue(16.2, 'key', -16); cue(16.85, 'click', -13); cue(W(3, 8) - .05, 'pluck', -12); cue(19.85, 'chaching', -14);
      cue(W(4, 8) - .2, 'ding', -14); cue(25.95, 'tick', -12);
      cue(T.end + .2, 'pop_hi', -13);
    },

    render: async t => {
      // ===== 1 hook =====
      film(N.L1, t, 0, T.quick, [540, 960]);
      if (t < T.quick + H) {
        riseIn(N.h1, t, -.6, .7); fadeUp(N.h1b, t, .9, .7, 24);
        N.tiles.forEach((b, i) => { const k = back(P(t, N.tileAt[i], .6), 1.5), x = [300, 780][i % 2], y = [640, 900][i >> 1];
          b.style.opacity = clamp(k * 2) * (1 - .35 * clamp(P(t, N.renewAt, .5)));
          b.style.transform = `translate(${x}px, ${y + (1 - clamp(k)) * 90 + Math.sin(t * .8 + i) * 5}px) perspective(2200px) rotateX(${Math.sin(t * .37 + i) * 2}deg) rotateY(${Math.cos(t * .29 + i) * 2.5}deg) scale(${lerp(.86, 1, k) * (1 - .04 * clamp(P(t, N.renewAt, .5)))})`; });
        const kr = back(P(t, N.renewAt, .7), 1.7), sh = Math.sin(P(t, N.renewAt + .55, .5) * Math.PI * 5) * (1 - P(t, N.renewAt + .55, .5)) * 3;
        N.renew.style.opacity = clamp(kr * 2.5);
        N.renew.style.transform = `translate(540px, ${1220 - (1 - clamp(kr)) * 160}px) perspective(2200px) rotateX(${Math.sin(t * .37) * 2}deg) rotate(${sh}deg) scale(${lerp(1.25, 1, clamp(kr))})`;
        N.bang.style.transform = `scale(${back(P(t, N.renewAt + .35, .5), 2.2)})`;
      }

      // ===== 2 quick answer -> reminders on =====
      film(N.L2, t, T.quick, T.renew, [540, 1150]);
      if (t > T.quick - H && t < T.renew + H) {
        const sw = W(2, 0) - .3, ks = io(P(t, sw, .45));
        riseIn(N.t2a, t, T.quick - .1, .7); fadeUp(N.t2b, t, W(1, 6) - .25, .7, 24);
        N.t2a.style.opacity = N.t2b.style.opacity = 1 - ks;
        riseIn(N.t3a, t, sw + .15, .7); N.t3a.style.opacity = clamp(P(t, sw + .1, .2) * 5); fadeUp(N.t3b, t, W(2, 4) - .25, .7, 24);
        const kf = ex(P(t, T.quick, .9)); N.quick.place(t, 540, lerp(1290, 1215, kf), 1, 1); N.quick.sheen(t, 12.0);
        const rt = N.fmQ(t); await N.quick.at(rt); N.tap2.go(rt, N.chipTaps.map(e => [e.t, ...N.quick.pt(e.x, e.y)]));
      }

      // ===== 3 the yearly bill =====
      film(N.L3, t, T.renew, T.list, [540, 1100]);
      if (t > T.renew - H && t < T.list + H) {
        riseIn(N.t4a, t, T.renew - .1, .7); fadeUp(N.t4b, t, W(3, 8) - .4, .7, 24);
        const kx = io(P(t, N.swap4, .6)), kf = ex(P(t, T.renew, .9));
        N.form.place(t, 540, lerp(1290, 1215, kf) - kx * 260, 1 - kx * .15, 2); N.form.style.opacity = 1 - clamp(kx * 1.6);
        const rf = N.fmForm(t); await N.form.at(rf); N.tap3.go(rf, [[N.tVeh.t, ...N.form.pt(N.tVeh.x, N.tVeh.y)]]);
        N.offer.place(t, 540, lerp(1560, 1250, ex(P(t, N.swap4 + .1, .8))), 1, 3); N.offer.style.opacity = clamp(P(t, N.swap4 + .1, .4) * 2.5); N.offer.sheen(t, 19.0);
        const ro = N.fmOffer(t); await N.offer.at(ro); N.tap3b.go(ro, [[N.tAdd.t, ...N.offer.pt(N.tAdd.x, N.tAdd.y)]]);
        const kc = back(P(t, W(3, 8) - .1, .7), 1.6);
        css(N.chip4, { top: 520 + Math.sin(t * .8) * 4 + 'px', opacity: clamp(P(t, W(3, 8) - .1, .15) * 6), transform: `translateX(-50%) translateY(${(1 - clamp(kc)) * 50}px) scale(${lerp(.6, 1, kc)})` });
      }

      // ===== 4 every due date =====
      film(N.L4, t, T.list, T.end, [540, 1100]);
      if (t > T.list - H && t < T.end + H) {
        riseIn(N.t5a, t, T.list - .05, .7); fadeUp(N.t5b, t, W(4, 3) - .25, .7, 24);
        const kl = ex(P(t, T.list, .9)); N.list.place(t, 540, lerp(1330, 1250, kl), 1, 4); N.list.sheen(t, T.list + .3);
        const rl = N.fmList(t); await N.list.at(rl); N.tap5.go(rl, [[N.tPaid.t, ...N.list.pt(N.tPaid.x, N.tPaid.y)]]);
        // the app's own heads-up drops in from the top, and the bill it's about lights up
        const nt = W(4, 8) - .35, kn = back(P(t, nt, .7), 1.3), kno = io(P(t, 25.3, .45));
        N.note.place(t, 540, lerp(-120, 560, clamp(kn)) - kno * 40, lerp(.9, 1, clamp(kn)) * (1 - kno * .06), 5);
        N.note.style.opacity = clamp(P(t, nt, .2) * 5) * (1 - kno); N.note.style.zIndex = 8;
        ringAt(N.ringK, N.list, [18, 205, 354, 126], ex(P(t, nt + .3, .45)), clamp(P(t, nt + .3, .2) * 5) * (1 - io(P(t, 25.2, .3))));
        const kp = back(P(t, 26.05, .6), 1.5);
        css(N.paid, { top: 560 + Math.sin(t * .8) * 4 + 'px', opacity: clamp(P(t, 26.05, .15) * 6), transform: `translateX(-50%) translateY(${(1 - clamp(kp)) * 40}px) scale(${lerp(.7, 1, kp)})` });
      }

      // ===== 5 end card =====
      film(N.L6, t, T.end, T.dur + 2, [540, 960], .04);
      if (t > T.end - H) {
        const kl = back(P(t, T.end, .8), 1.5); N.tileL.style.opacity = clamp(kl * 2);
        N.tileL.style.transform = `translateY(${Math.sin(t * .9) * 6}px) perspective(1600px) rotateX(${Math.sin(t * .5) * 4}deg) rotateY(${Math.cos(t * .4) * 5}deg) scale(${lerp(.7, 1, kl)})`;
        fadeUp(N.e1, t, T.end + .15, .7, 30); fadeUp(N.e2, t, T.end + .45, .7, 30);
        N.badges.forEach((g, i) => fadeUp(g, t, W(5, 0) - .3 + i * .12, .7, 30));
        fadeUp(N.dl, t, W(5, 0) + .2, .6, 14);
      }
      return true;
    },
  }));
})();
