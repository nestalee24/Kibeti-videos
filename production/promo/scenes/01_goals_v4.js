/* Promo 01 (v4): Savings goals, the "premium" pass.
   Type  : Bricolage Grotesque 800 for main topics (stand-in for Musero), Outfit for support lines (for Ertinas),
           Instrument Serif italic for one emotional accent per scene (for Mageitan).
   Colour: an emotional arc. Warm clay/peach for the worry (hook) -> cream + mint for clarity (form, plan) ->
           deep forest + emerald for steady growth -> champagne + gold for the win -> forest for trust (end).
           Gold only ever means money or a win.
   Glass : the real app UI sits in frosted-glass frames over soft, drifting mesh-gradient light.
   Camera: never still and never sudden. A constant slow push, a slow gimbal float, a slight 3-D tilt on the glass,
           a tiny breath on the downbeats, and zoom-through transitions that keep the forward motion going.
   Voice, music and timings are the v3 ones (plain English, downbeat on "goal funded").  29.9 s */
(() => {
  const { el, css, show, P, eio, back, lerp, clamp, beat, voPlace, timemap } = PROMO;
  const io = eio, ex = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
  const C = { ink: '#1E2420', mute: '#5E6B62', cream: '#F6F0E6', clay: '#D9714E', peach: '#F3B89A', mint: '#BFE3C8', sage: '#9CC5A6',
    green: '#26813E', emerald: '#1F7A47', forest: '#123A26', gold: '#E9B949', goldL: '#F6D77E', champ: '#F7EAD0' };
  const F = { main: "'Bricolage Grotesque'", sup: "'Outfit'", acc: "'Instrument Serif'" };
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });

  // voice: one take cut at the pauses and placed on the music (same as v3)
  const { W } = voPlace([
    [0, 0, 1, .30], [0, 2, 7, 1.081], [0, 8, 18, 5.10], [0, 19, 23, 9.45], [0, 24, 28, 11.0], [0, 29, 32, 13.573],
    [0, 33, 38, 14.85], [0, 41, 48, 18.25], [0, 49, 51, 20.9], [0, 52, 53, 22.35], [0, 54, 56, 25.15], [0, 57, 59, 27.342],
  ], c => cues.push(c));

  // scene boundaries, all on beats of the music
  const T = { form: 4.819, plan: 9.208, coin: 16.081, grow: 17.961, fund: 20.446, win: 22.35, end: 24.835, dur: 29.9 };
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

  let N = {};
  const scene = { dur: T.dur, cues, cam: [], still: true };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      const lk = document.createElement('link'); lk.rel = 'stylesheet';
      lk.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Outfit:wght@300;400;500;600&family=Instrument+Serif:ital@0;1&display=block';
      document.head.appendChild(lk); await new Promise(r => { lk.onload = r; lk.onerror = r; });
      await Promise.all(['800 100px "Bricolage Grotesque"', '400 60px "Outfit"', '500 60px "Outfit"', 'italic 400 80px "Instrument Serif"'].map(f => document.fonts.load(f)));
      $s.style.background = C.cream;
      // film grain over everything (very light)
      const g = mk(`<canvas width="540" height="960" class="abs" style="left:0;top:0;width:1080px;height:1920px;opacity:.045;mix-blend-mode:multiply;pointer-events:none;z-index:60"></canvas>`, $s);
      const gx = g.getContext('2d'), gd = gx.createImageData(540, 960); for (let i = 0; i < gd.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 255; gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v; gd.data[i + 3] = 255; } gx.putImageData(gd, 0, 0);
      const tp = (fr, lab, after = 0) => fr.events.find(e => e.k === 'tap' && e.label === lab && e.t > after);

      // ===== 1 hook: the worry (warm clay & peach light) =====
      N.L1 = layer('linear-gradient(170deg,#FBF1E7 0%,#F8E3D3 100%)', [[C.peach, 1300, 820, 300], [C.clay, 1000, -100, 1500, .55], ['#FFE7C2', 1100, 300, 900, .9]]);
      N.h1 = line(N.L1.c, wordsOf('School fees.'), 560, 150);
      N.p1 = mk(`<div class="abs" style="left:70px;top:810px;width:940px;height:540px;border-radius:64px;${glassCss()}"></div>`, N.L1.c);
      N.kes = line(N.p1, 'KES', 70, 58, { f: F.sup, w: 500, c: C.clay, ls: 6 }); N.kes.style.width = '940px';
      N.num = line(N.p1, '0', 150, 230, { c: C.ink }); N.num.style.width = '940px';
      N.by = line(N.p1, 'by next year.', 410, 82, { f: F.acc, w: 400, c: C.clay, it: true }); N.by.style.width = '940px';

      // ===== 2 the form: clarity (cream, mint) =====
      N.L2 = layer('linear-gradient(170deg,#F7F4EC 0%,#EEF3EA 100%)', [[C.mint, 1300, 900, 400], [C.sage, 1000, 0, 1600, .5], ['#FFF6E3', 900, 200, 700, .8]]);
      N.t2a = line(N.L2.c, wordsOf('Tell Kibeti'), 190, 128);
      N.t2b = line(N.L2.c, `what, how much, <span style="font-family:${F.acc};font-style:italic;font-weight:400;font-size:84px;color:${C.green}">and by when.</span>`, 350, 60, { f: F.sup, w: 400, c: C.mute });
      N.form = await shotFrame(N.L2, 's3_guest', [8, 255, 374, 290], 2.5);
      N.tap1 = tapper(N.form);
      N.formTaps = ['#kbgs-t', '1 year'].map(l => tp(N.form, l)).map(e => [e.t, ...N.form.pt(e.x, e.y)]);
      N.fmForm = timemap([[T.form + .8, 13.0], [T.plan - .4, 18.3]]);

      // ===== 3 the plan + 4 the coin: clarity turning golden =====
      N.L3 = layer('linear-gradient(170deg,#F8F4EA 0%,#F5EEDF 100%)', [[C.mint, 1200, 950, 300, .8], ['#FFE9B8', 1200, 100, 1500, .7], ['#E4F0E2', 900, 100, 600, .8]]);
      N.goldGlow = mk(`<div class="abs" style="left:-60px;top:330px;width:1200px;height:1200px;border-radius:50%;background:radial-gradient(circle,rgba(246,215,126,.95) 0%,rgba(246,215,126,0) 65%);opacity:0"></div>`, N.L3.c);
      N.t3 = line(N.L3.c, wordsOf('It works out the rest.'), 250, 104);
      N.big = line(N.L3.c, '', 170, 200); N.unit = line(N.L3.c, '', 395, 84, { f: F.acc, w: 400, c: C.green, it: true });
      N.plan = await shotFrame(N.L3, 's3_guest', [10, 122, 370, 282], 2.45);
      N.ring = mk(`<div class="abs" style="border:7px solid ${C.gold};border-radius:30px;box-sizing:border-box;z-index:5;opacity:0;box-shadow:0 0 40px rgba(233,185,73,.6)"></div>`, N.plan);
      N.coin = mk(`<div class="abs" style="left:0;top:0;width:640px;height:640px;margin:-320px 0 0 -320px;border-radius:50%;
        background:radial-gradient(circle at 34% 28%,#FFF1B8 0%,${C.goldL} 22%,${C.gold} 55%,#C9962F 100%);
        box-shadow:0 60px 120px rgba(150,100,10,.35),inset 0 -18px 40px rgba(140,90,0,.35),inset 0 14px 30px rgba(255,255,255,.55);
        display:flex;align-items:center;justify-content:center;flex-direction:column;overflow:hidden;z-index:8">
        <div class="abs" style="inset:34px;border-radius:50%;border:3px solid rgba(255,255,255,.45)"></div>
        <div style="font-family:${F.sup};font-weight:500;font-size:58px;letter-spacing:8px;color:${C.ink};opacity:.8">KES</div>
        <div style="font-family:${F.main};font-weight:800;font-size:236px;letter-spacing:-9px;color:${C.ink};line-height:.95">288</div>
        <div style="font-family:${F.acc};font-style:italic;font-size:84px;color:${C.ink};margin-top:2px">a day</div>
        <div class="abs cs" style="top:-30%;left:-60%;width:40%;height:160%;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.7),rgba(255,255,255,0));transform:rotate(20deg)"></div></div>`, N.L3.c);
      N.per = ['a month', 'a week', 'a day']; N.vals = [8757, 2014, 288];

      // ===== 5 watch it grow: steady growth (deep forest, emerald light) =====
      N.L5 = layer('linear-gradient(170deg,#143F29 0%,#0E2E1D 100%)', [[C.emerald, 1300, 900, 300, .9], ['#2E9A5C', 1000, 0, 1500, .6], ['#3C7A55', 900, 300, 900, .6]]);
      N.t5a = line(N.L5.c, wordsOf('Add as you go.'), 330, 118, { c: C.cream });
      N.t5b = line(N.L5.c, 'Watch it grow.', 480, 112, { f: F.acc, w: 400, c: C.mint, it: true });
      N.prog = await shotFrame(N.L5, 's6_goals', [12, 478, 366, 140], 2.6, true);
      N.tap2 = tapper(N.prog);
      N.chip = mk(`<div class="abs" style="padding:18px 36px;border-radius:999px;background:linear-gradient(135deg,${C.goldL},${C.gold});font-family:${F.main};font-weight:800;font-size:48px;letter-spacing:-1px;color:${C.ink};white-space:nowrap;opacity:0;z-index:6;box-shadow:0 20px 50px rgba(0,0,0,.3)">+ KES 5,000</div>`, N.L5.c);
      N.addTap = tp(N.prog, '+ Add'); N.addAt = 18.95; N.swap = 19.25;

      // ===== 6 goal funded: the win (champagne & gold light) =====
      N.L6 = layer('linear-gradient(170deg,#FBF3E2 0%,#F6E6C6 100%)', [[C.goldL, 1400, 540, 1000, .9], ['#FFF4D6', 1000, 900, 200, .8], [C.peach, 900, 0, 1700, .4]]);
      N.burst = mk(`<div class="abs" style="left:-260px;top:-60px;width:1600px;height:1600px;border-radius:50%;background:radial-gradient(circle,rgba(255,226,140,.95) 0%,rgba(255,226,140,0) 62%);opacity:0"></div>`, N.L6.c);
      N.t6 = line(N.L6.c, 'Until one day…', 150, 104, { f: F.acc, w: 400, c: C.ink, it: true });
      N.fund = await shotFrame(N.L6, 's6_goalfunded', [10, 170, 370, 620], 2.2);
      N.tap3 = tapper(N.fund);
      N.fundTap = tp(N.fund, '#kbAskYes');
      N.fmFund = timemap([[20.6, 8.35], [21.9, N.fundTap.t], [24.9, N.fundTap.t + 3.0]]);
      N.sparks = [...Array(14)].map((_, i) => mk(`<div class="abs" style="width:${10 + (i % 4) * 5}px;height:${10 + (i % 4) * 5}px;border-radius:50%;background:${i % 3 ? C.gold : '#FFF3C4'};opacity:0;box-shadow:0 0 18px ${C.goldL}"></div>`, N.L6.c));

      // ===== 7 end card: trust (forest aurora, glass) =====
      N.L7 = layer('linear-gradient(170deg,#15432B 0%,#0D2B1B 100%)', [[C.emerald, 1300, 540, 700, .9], ['#2B8A55', 900, 1000, 1500, .5], [C.gold, 700, 100, 1700, .18]]);
      N.tile = mk(`<div class="abs" style="left:380px;top:470px;width:320px;height:320px;border-radius:84px;${glassCss(true)};display:flex;align-items:center;justify-content:center"><img src="assets/kibeti_logo.jpg" style="width:250px;height:250px;border-radius:64px"></div>`, N.L7.c);
      N.e1 = line(N.L7.c, `School fees, <span style="font-family:${F.acc};font-style:italic;font-weight:400;font-size:132px;letter-spacing:0;color:${C.goldL}">sorted.</span>`, 880, 112, { c: C.cream });
      const badge = (h, x) => mk(`<div class="abs" style="left:${x}px;top:1130px;width:364px;height:118px;border-radius:32px;display:flex;align-items:center;gap:22px;padding:0 30px;box-sizing:border-box;color:#fff;${glassCss(true)}">${h}</div>`, N.L7.c);
      const bt = (s, b) => `<span style="display:flex;flex-direction:column;font-family:${F.sup};font-weight:600;font-size:40px;line-height:1.05"><small style="font-size:19px;font-weight:500;letter-spacing:1.5px;opacity:.8;text-transform:uppercase">${s}</small>${b}</span>`;
      N.badges = [badge(`<svg width="44" height="48" viewBox="0 0 44 48"><path d="M3 2 L26 24 L3 46 Q1 45 1 42 V6 Q1 3 3 2Z" fill="#34A853"/><path d="M3 2 L33 19 L26 24Z" fill="#FBBC04"/><path d="M3 46 L33 29 L26 24Z" fill="#EA4335"/><path d="M33 19 L42 24 L33 29 L26 24Z" fill="#4285F4"/></svg>${bt('Get it on', 'Google Play')}`, 160),
        badge(`<svg width="46" height="46" viewBox="0 0 46 46"><rect width="46" height="46" rx="11" fill="#1A8CFF"/><path d="M23 9 L13 32 M23 9 L33 32 M10 27 H36" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg>${bt('Download on the', 'App Store')}`, 556)];
      N.dl = line(N.L7.c, 'Download Kibeti now', 1300, 42, { f: F.sup, w: 400, c: 'rgba(246,240,230,.75)', ls: 1 });

      await N.form.at(13.0); await N.plan.at(21.5); await N.prog.at(4.6); await N.fund.at(8.35);

      // ---- sound: one accent per beat, sparse ----
      cue(.05, 'pop', -13); cue(W(0, 2) - .03, 'pop2', -11);
      [T.form, T.plan, T.grow, T.fund].forEach(x => cue(x - .5, 'whoosh_soft', -9));
      N.formTaps.forEach(([rt]) => { const vt = N.fmForm.inv(rt); if (vt != null) cue(vt, 'click', -12); });
      [W(0, 25), W(0, 29), W(0, 35)].forEach((x, i) => cue(x - .03, 'note' + i, -10));
      cue(T.coin + .35, 'chaching', -9);
      cue(N.addAt, 'click', -11); cue(N.swap, 'pop_hi', -10);
      cue(21.9, 'click', -11); cue(T.win - .03, 'chime', -6); cue(T.win, 'boom', -14);
      cue(T.end - .5, 'whoosh_up', -8); cue(T.end + .2, 'pop_hi', -11);
    },

    render: async t => {
      // ===== 1 hook =====
      film(N.L1, t, 0, T.form, [540, 940]);
      if (t < T.form + H) {
        riseIn(N.h1, t, -.6, .7);                                    // already readable on frame 0
        const kp = ex(P(t, W(0, 2) - .45, .8)); N.p1.style.opacity = kp;
        N.p1.style.transform = `translateY(${(1 - kp) * 80}px) perspective(2200px) rotateX(${Math.sin(t * .37) * 2}deg) rotateY(${Math.cos(t * .29) * 2.5}deg)`;
        fadeUp(N.kes, t, W(0, 2) - .3, .6, 20);
        N.num.textContent = fmt(Math.max(1, Math.round(120 * io(P(t, W(0, 2) - .45, 1.4)))) * 1000);
        fadeUp(N.by, t, W(0, 5) - .1, .6, 24);
      }

      // ===== 2 the form =====
      film(N.L2, t, T.form, T.plan, [540, 1150]);
      if (t > T.form - H && t < T.plan + H) {
        riseIn(N.t2a, t, T.form - .1, .7); fadeUp(N.t2b, t, T.form + .35, .7, 24);
        const kf = ex(P(t, T.form, .9)); N.form.place(t, 540, lerp(1260, 1160, kf), 1, 1);
        const rt = N.fmForm(t); await N.form.at(rt); N.tap1.go(rt, N.formTaps); N.form.sheen(t, T.form + .5);
      }

      // ===== 3 the plan, 4 the coin =====
      film(N.L3, t, T.plan, T.grow, [540, 900], .06);
      if (t > T.plan - H && t < T.grow + H) {
        const steps = [W(0, 25) - .05, W(0, 29) - .05, W(0, 35) - .05]; let i = -1; steps.forEach((s, j) => { if (t >= s) i = j; });
        show(N.t3, i < 0); riseIn(N.t3, t, T.plan - .1, .7);
        show(N.big, i >= 0); show(N.unit, i >= 0);
        if (i >= 0) { const k = ex(P(t, steps[i], .45)); N.big.textContent = fmt(N.vals[i]); N.unit.textContent = N.per[i];
          N.big.style.transform = `translateY(${(1 - k) * 40}px) scale(${lerp(.92, 1, k)})`; N.big.style.opacity = k; N.unit.style.opacity = k; }
        const kp = ex(P(t, T.plan, .9)), km = io(P(t, T.coin - .2, .8));
        N.plan.place(t, 540, lerp(1300, 1140, kp), 1, 2); N.plan.style.opacity = 1 - clamp(km * 1.6); N.plan.sheen(t, T.plan + .5);
        if (i >= 0) { const bx = [[31, 337], [143, 337], [255, 337]][i], [px, py] = N.plan.pt(...bx), k = ex(P(t, steps[i], .4));
          css(N.ring, { left: px - 8 + 'px', top: py - 9 + 'px', width: 104 * 2.45 + 16 + 'px', height: 49 * 2.45 + 18 + 'px', opacity: 1, transform: `scale(${lerp(1.18, 1, k)})` }); } else N.ring.style.opacity = 0;
        N.goldGlow.style.opacity = clamp(P(t, steps[2] - .3, 1)) * .9;
        // the "a day" box grows into a gold coin
        show(N.coin, km > 0); if (km > 0) { const [px, py] = N.plan.pt(307, 362), sx = N.plan.cx - N.plan.W / 2 + px, sy = N.plan.cy - N.plan.H / 2 + py;
          const bob = 1 + .025 * Math.sin(Math.PI * P(t, T.coin + .55, .4));
          css(N.coin, { left: lerp(sx, 540, km) + 'px', top: lerp(sy, 1060, km) + 'px', opacity: clamp(km * 3), transform: `scale(${lerp(.18, 1, km) * bob}) rotate(${(1 - km) * -25 + Math.sin(t * .6) * 2}deg)` });
          N.coin.querySelector('.cs').style.left = lerp(-60, 140, io(P(t, T.coin + .4, 1.1))) + '%'; }
        if (km > 0) { N.big.style.opacity = 1 - km; N.unit.style.opacity = 1 - km; }
      }

      // ===== 5 watch it grow =====
      film(N.L5, t, T.grow, T.fund, [540, 1060]);
      if (t > T.grow - H && t < T.fund + H) {
        riseIn(N.t5a, t, T.grow - .1, .7); fadeUp(N.t5b, t, T.grow + .45, .7, 24);
        const kp = ex(P(t, T.grow, .9)); N.prog.place(t, 540, lerp(1200, 1080, kp), 1, 3); N.prog.sheen(t, T.grow + .4);
        await N.prog.at(t < N.swap ? 4.6 : 9.6); N.tap2.go(t, [[N.addAt, ...N.prog.pt(N.addTap.x, N.addTap.y)]]);
        const kq = back(P(t, N.swap, .55), 1.6); N.chip.style.opacity = clamp(P(t, N.swap, .2) * 5);
        N.chip.style.left = '600px'; N.chip.style.top = (N.prog.cy - N.prog.H / 2 - 70) + 'px';
        N.chip.style.transform = `translateY(${(1 - kq) * 60}px) scale(${lerp(.7, 1, kq)})`;
      }

      // ===== 6 goal funded =====
      film(N.L6, t, T.fund, T.end, [540, 900]);
      if (t > T.fund - H && t < T.end + H) {
        const kc = ex(P(t, T.fund, .8)); N.t6.style.opacity = kc * (1 - io(P(t, 22.05, .35))); N.t6.style.transform = `translateY(${(1 - kc) * 30}px)`;
        const kp = ex(P(t, T.fund, .9)), kz = io(P(t, T.win, 1.8));
        N.fund.place(t, 540, lerp(1180, 1080, kp) - kz * 50, 1 + kz * .05 + .02 * Math.sin(Math.PI * P(t, T.win, .35)), 4);
        const rt = N.fmFund(t); await N.fund.at(rt); N.tap3.go(rt, [[N.fundTap.t, ...N.fund.pt(N.fundTap.x, N.fundTap.y)]]); N.fund.sheen(t, T.win + .1);
        const kb = P(t, T.win - .1, 1.4); N.burst.style.opacity = kb > 0 ? Math.min(1, kb * 4) * (1 - kb * .45) : 0; N.burst.style.transform = `scale(${lerp(.5, 1.1, io(kb))})`;
        N.sparks.forEach((s, i) => { const a = i / 14 * Math.PI * 2 + .3, k = P(t, T.win + (i % 5) * .04, 1.6), d = io(k) * (420 + (i % 4) * 110);
          css(s, { left: 540 + Math.cos(a) * d + 'px', top: 860 + Math.sin(a) * d * 1.2 + k * k * 120 + 'px', opacity: k > 0 && k < 1 ? (1 - k) : 0 }); });
      }

      // ===== 7 end card =====
      film(N.L7, t, T.end, T.dur + 2, [540, 960], .04);
      if (t > T.end - H) {
        const kl = back(P(t, T.end, .8), 1.5); N.tile.style.opacity = clamp(kl * 2);
        N.tile.style.transform = `translateY(${Math.sin(t * .9) * 6}px) perspective(1600px) rotateX(${Math.sin(t * .5) * 4}deg) rotateY(${Math.cos(t * .4) * 5}deg) scale(${lerp(.7, 1, kl)})`;
        fadeUp(N.e1, t, T.end + .3, .7, 30);
        N.badges.forEach((g, i) => fadeUp(g, t, T.end + .7 + i * .12, .7, 30));
        fadeUp(N.dl, t, T.end + 1.1, .6, 14);
      }
      return true;
    },
  }));
})();
