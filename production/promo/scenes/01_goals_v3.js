/* Promo 01 (v3): Savings goals, rebuilt to a strict style bible.
   One font (DM Sans 500/800), flat fields (cream / deep green), ink text, gold only for money.
   The real app UI, cropped big. One shape grammar: the tap circle grows into the next shot.
   The camera moves only to reveal; every move ends in a hold. Music first (t1, 95.7 BPM): a downbeat lands on
   "goal funded". Plain English VO, no Sheng.  ~29.9 s */
(() => {
  const { el, css, show, P, eo, eio, back, lerp, clamp, field, beat, grid, voPlace } = PROMO;
  const C = { cream: '#F4EFE4', deep: '#174A2D', green: '#26813E', ink: '#1C1B17', gold: '#E9B949', mute: '#6B776E' };
  const ex = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);            // expo-out (entrances)
  const io = eio;                                                                    // in-out (morphs)
  const T = (n, k) => clamp(k);
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });
  const dip = (t, d = .35) => cues.push({ t: +t.toFixed(3), s: 'dip', g: 0, d });
  const txt = (html, top, size, color = C.ink, w = 800) => el(`<div class="center" style="top:${top}px;font-family:'DM Sans';font-weight:${w};font-size:${size}px;letter-spacing:${size > 90 ? -3 : -1}px;line-height:1.08;color:${color}">${html}</div>`);
  const disc = (c, z = 0) => el(`<div class="dot" style="width:100px;height:100px;margin:-50px 0 0 -50px;background:${c};z-index:${z}"></div>`);

  // a crop of a real app recording: region [x0, y0, w, h] in app pixels (390 x 800), shown k times larger
  async function crop(shot, [x0, y0, w, h], k, radius = 44) {
    const meta = await (await fetch(`${window.ROOT}/${shot}/meta.json`)).json();
    const n = el(`<div class="abs" style="width:${w * k}px;height:${h * k}px;border-radius:${radius}px;overflow:hidden;background:#fff;box-shadow:0 40px 90px rgba(10,30,20,.22)"><img style="position:absolute;left:${-x0 * k}px;top:${-y0 * k}px;width:${390 * k}px;height:${800 * k}px"></div>`);
    const img = n.firstChild; let cur = null;
    n.at = async st => { let f = meta.frames[0]; for (const fr of meta.frames) { if (fr.t <= st) f = fr; else break; }
      const src = `${window.ROOT}/${shot}/${f.f}`; if (src === cur) return; cur = src; await new Promise(r => { img.onload = r; img.onerror = r; img.src = src; }); };
    n.place = (cx, cy, s = 1, r = 0) => { n.style.transform = `translate(${cx - w * k / 2}px, ${cy - h * k / 2}px) rotate(${r}deg) scale(${s})`; n.style.transformOrigin = '50% 50%'; };
    n.pt = (ax, ay) => [(ax - x0) * k, (ay - y0) * k];          // app point -> crop-local px
    n.events = meta.events; n.W = w * k; n.H = h * k;
    return n;
  }
  // a tap: a ring that presses in and ripples out, in crop-local px
  const tapper = parent => { const n = el(`<div class="abs" style="width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;background:rgba(38,129,62,.22);border:5px solid ${C.green};box-sizing:border-box;opacity:0;z-index:5"></div>`, parent);
    n.go = (t, taps) => { let o = 0; for (const [tt, x, y] of taps) { const k = (t - tt + .25) / .75; if (k >= 0 && k < 1) { o = 1; css(n, { left: x + 'px', top: y + 'px' });
      n.style.opacity = k < .33 ? k * 3 : (1 - k) * 1.5; n.style.transform = `scale(${k < .33 ? 1 - k * .6 : .8 + (k - .33) * 1.2})`; } } if (!o) n.style.opacity = 0; }; return n; };

  let N = {}; const S0 = t => t;
  const B = grid();
  // one take, cut into phrases at the pauses and placed (first word at the given time); "That's it." is left out
  const { W, E } = voPlace([
    [0, 0, 1, .30],                 // School fees.
    [0, 2, 7, 1.081],               // A hundred and twenty thousand shillings, by next year.
    [0, 8, 18, 5.10],               // Tell Kibeti what you're saving for, how much, and by when.
    [0, 19, 23, 9.45],              // It works out the rest.
    [0, 24, 28, 11.0],              // About eight thousand seven hundred a month.
    [0, 29, 32, 13.573],            // Two thousand a week.
    [0, 33, 38, 14.85],             // Or just two hundred and eighty-eight shillings a day.
    [0, 41, 48, 18.25],             // Add as you go, and watch it grow.
    [0, 49, 51, 20.9],              // Until one day...
    [0, 52, 53, 22.35],             // goal funded!  (on a downbeat)
    [0, 54, 56, 25.15],             // School fees, sorted.
    [0, 57, 59, 27.342],            // Download Kibeti now.
  ], c => cues.push(c));
  const scene = { dur: 29.9, cues, cam: [], still: true };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      // beat timings (seconds; mapped onto the music once the voice is recorded)
      N.t = { hook: 0, form: 4.819, save: 8.65, plan: 9.208, coin: 16.081, grow: 17.961, fund: 20.446, end: 24.835 };
      // ---- 1 hook (cream) ----
      N.h1 = txt('School fees.', 620, 112);
      N.h2 = txt(`<span style="font-size:72px;font-weight:500;color:${C.mute};letter-spacing:0">KES</span> 120,000`, 760, 190);
      N.h3 = txt('by next year.', 990, 64, C.mute, 500);
      N.w1 = disc(C.deep, 4);
      // ---- 2 the real form (deep green) ----
      N.c1 = txt(`Tell Kibeti <span style="color:${C.gold}">what, how much,</span><br>and by when.`, 300, 72, C.cream);
      N.form = await crop('s3_guest', [8, 255, 374, 290], 2.7);
      N.tap1 = tapper(N.form);
      N.w2 = disc(C.cream, 4);
      // ---- 3 the plan (cream) ----
      N.c2 = txt('It works out the rest.', 300, 72);
      N.plan = await crop('s3_guest', [10, 122, 370, 282], 2.7);
      N.ring = el(`<div class="abs" style="border:8px solid ${C.gold};border-radius:28px;box-sizing:border-box;z-index:5;opacity:0"></div>`, N.plan);
      N.per = ['a month', 'a week', 'a day'];
      // ---- 4 the coin: 288 a day ----
      N.coin = el(`<div class="dot" style="left:540px;top:900px;width:620px;height:620px;margin:-310px 0 0 -310px;background:${C.gold};display:flex;align-items:center;justify-content:center;flex-direction:column;box-shadow:0 40px 90px rgba(120,80,0,.25)"><div style="font-family:'DM Sans';font-weight:500;font-size:64px;color:${C.ink};margin-bottom:4px">KES</div><div style="font-family:'DM Sans';font-weight:800;font-size:220px;letter-spacing:-8px;color:${C.ink};line-height:1">288</div><div style="font-family:'DM Sans';font-weight:500;font-size:64px;color:${C.ink};margin-top:10px">a day</div></div>`);
      N.w3 = disc(C.deep, 4);
      // ---- 5 watch it grow (deep green) ----
      N.c4 = txt(`Add as you go.<br><span style="color:${C.gold}">Watch it grow.</span>`, 300, 96, C.cream);
      N.prog = await crop('s6_goals', [12, 478, 366, 140], 2.7);
      N.tap2 = tapper(N.prog);
      N.chip = el(`<div class="abs" style="left:600px;top:790px;padding:16px 34px;border-radius:999px;background:${C.gold};font-family:'DM Sans';font-weight:800;font-size:44px;color:${C.ink};white-space:nowrap;opacity:0;z-index:6;box-shadow:0 18px 40px rgba(0,0,0,.25)">+ KES 5,000</div>`);
      N.w4 = disc(C.cream, 4);
      // ---- 6 goal funded (cream): the real celebration card ----
      N.c5 = txt('Until one day…', 170, 80);
      N.fund = await crop('s6_goalfunded', [10, 170, 370, 620], 2.3);
      N.tap3 = tapper(N.fund);
      N.w5 = disc(C.deep, 4);
      // ---- 6 end card (deep green) ----
      N.logo = el(`<img class="abs" src="assets/kibeti_logo.jpg" style="left:390px;top:560px;width:300px;height:300px;border-radius:72px;box-shadow:0 30px 70px rgba(0,0,0,.35)">`);
      N.e1 = txt(`School fees, <span style="color:${C.gold}">sorted.</span>`, 940, 88, C.cream);
      N.badges = [
        `<svg width="44" height="48" viewBox="0 0 44 48"><path d="M3 2 L26 24 L3 46 Q1 45 1 42 V6 Q1 3 3 2Z" fill="#34A853"/><path d="M3 2 L33 19 L26 24Z" fill="#FBBC04"/><path d="M3 46 L33 29 L26 24Z" fill="#EA4335"/><path d="M33 19 L42 24 L33 29 L26 24Z" fill="#4285F4"/></svg><span><small>GET IT ON</small>Google Play</span>`,
        `<svg width="46" height="46" viewBox="0 0 46 46"><rect width="46" height="46" rx="11" fill="#1A8CFF"/><path d="M23 9 L13 32 M23 9 L33 32 M10 27 H36" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg><span><small>Download on the</small>App Store</span>`]
        .map((h, i) => el(`<div class="badge" style="left:${i ? 556 : 160}px;top:1140px;background:#0E2C1B;border:2px solid rgba(244,239,228,.25)">${h}</div>`));
      N.dl = txt('Download Kibeti now', 1300, 40, 'rgba(244,239,228,.75)', 500);

      // taps inside the recordings (recording time, app x, y)
      const tp = (shot, lab, after = 0) => shot.events.find(e => e.k === 'tap' && e.label === lab && e.t > after);
      N.formTaps = ['#kbgs-t', '1 year'].map(l => tp(N.form, l)).map(e => [e.t, ...N.form.pt(e.x, e.y)]);
      N.saveTap = tp(N.form, '#kbgs-go');
      N.fmapForm = PROMO.timemap([[N.t.form + .9, 13.0], [N.t.save - .3, 18.3]]); N.formInv = N.fmapForm.inv;
      N.addTap = tp(N.prog, '+ Add'); N.addAt = 18.95; N.swap = 19.25;   // tap "+ Add" on the clean card, then it reads 17%
      N.progTap = tp(N.prog, '#kbAskYes'); N.fundTap = tp(N.fund, '#kbAskYes');
      // video time -> recording time for the goal-funded shot: the Add tap at 21.9, the card is in by "goal funded"
      N.fmap = PROMO.timemap([[S0(20.6), 8.35], [21.9, N.fundTap.t], [S0(24.9), N.fundTap.t + 3.0]]);
      await N.form.at(12.5); await N.plan.at(21.5); await N.prog.at(8.0); await N.fund.at(8.35);

      // ---- sound: one accent per beat, sparse ----
      const S = N.t;
      cue(.05, 'pop', -12); cue(W(0, 2) - .03, 'pop2', -11);                                   // hook words land
      cue(S.form - .45, 'whoosh_soft', -9); cue(S.save - .1, 'whoosh_soft', -10);               // circle wipes
      N.formTaps.forEach(([rt]) => { const vt = N.formInv(rt); if (vt != null) cue(vt, 'click', -12); });
      [W(0, 25), W(0, 29), W(0, 35)].forEach((t, i) => cue(t - .03, 'note' + i, -10));         // month, week, day
      cue(S.coin + .35, 'chaching', -9);                                                         // the coin lands
      cue(S.grow - .45, 'whoosh_soft', -9); cue(N.addAt, 'click', -11); cue(N.swap, 'pop_hi', -10);
      cue(S.fund - .45, 'whoosh_soft', -9); cue(21.9, 'click', -11);
      cue(22.35 - .03, 'chime', -6); cue(22.35, 'boom', -14);                                    // goal funded
      cue(S.end - .45, 'whoosh_up', -8); cue(S.end + .15, 'pop_hi', -11);
    },

    render: async t => {
      const S = N.t;
      field(t < S.form ? C.cream : t < S.plan ? C.deep : t < S.grow ? C.cream : t < S.fund ? C.deep : t < S.end ? C.cream : C.deep, false);

      // ===== 1 hook: readable on frame 0; the number lands, then "by next year" =====
      const s1 = t < S.form + .05;
      [N.h1, N.h2, N.h3, N.w1].forEach(n => show(n, s1));
      if (s1) {
        const k2 = ex(P(t, W(0, 2) - .2, .6)); N.h2.style.opacity = k2; N.h2.style.transform = `translateY(${(1 - k2) * 60}px)`;
        const k3 = ex(P(t, W(0, 5) - .1, .5)); N.h3.style.opacity = k3; N.h3.style.transform = `translateY(${(1 - k3) * 30}px)`;
        // the circle that carries us on grows out of the number
        const kw = io(P(t, S.form - .55, .55)); css(N.w1, { left: '540px', top: '855px', opacity: kw > 0 ? 1 : 0, transform: `scale(${kw * 24})` });
      }

      // ===== 2 the real form, big; taps drive it =====
      const s2 = t >= S.form && t < S.plan + .05;
      [N.c1, N.form, N.w2].forEach(n => show(n, s2));
      if (s2) {
        const kc = ex(P(t, S.form + .15, .55)); N.c1.style.opacity = kc; N.c1.style.transform = `translateY(${(1 - kc) * 40}px)`;
        const kf = ex(P(t, S.form + .3, .7)); N.form.place(540, lerp(1500, 1080, kf), lerp(.92, 1, kf));
        // recording 11.6 -> 18.4 plays over the voice line
        const rt = N.fmapForm(t); await N.form.at(rt);
        N.tap1.go(rt, N.formTaps);
        // "Save my goal": the tap circle becomes the next shot
        const kw = io(P(t, S.save, .6)); css(N.w2, { left: '540px', top: '1500px', opacity: kw > 0 ? 1 : 0, transform: `scale(${kw * 40})` });
      }

      // ===== 3 the plan: month, week, day light up in turn =====
      const s3 = t >= S.plan && t < S.coin + .6;
      [N.c2, N.plan].forEach(n => show(n, s3));
      if (s3) {
        const kc = ex(P(t, S.plan + .1, .55)); N.c2.style.opacity = kc; N.c2.style.transform = `translateY(${(1 - kc) * 40}px)`;
        const kp = ex(P(t, S.plan + .2, .7)); N.plan.place(540, lerp(1300, 1000, kp), lerp(.94, 1, kp));
        // gold ring steps month -> week -> day (boxes sit at app y 222-262)
        const steps = [W(0, 25) - .05, W(0, 29) - .05, W(0, 35) - .05], bx = [[31, 337], [143, 337], [255, 337]];
        let i = -1; steps.forEach((s, j) => { if (t >= s) i = j; });
        if (i >= 0) { const [ax, ay] = bx[i], [px, py] = N.plan.pt(ax, ay); const k = ex(P(t, steps[i], .35));
          css(N.ring, { left: px - 6 + 'px', top: py - 8 + 'px', width: 104 * 2.7 + 12 + 'px', height: 49 * 2.7 + 16 + 'px', opacity: 1, transform: `scale(${lerp(1.15, 1, k)})` }); } else N.ring.style.opacity = 0;
        N.c2.innerHTML = i < 0 ? 'It works out the rest.' : `<span style="font-size:150px;letter-spacing:-5px;color:${C.ink}">${['8,757', '2,014', '288'][i]}</span><br><span style="font-size:64px;font-weight:500;letter-spacing:0;color:${C.mute}">${N.per[i]}</span>`;
        N.c2.style.top = (i < 0 ? 300 : 210) + 'px';
        // the "a day" box grows into the coin
        const km = io(P(t, S.coin - .2, .7)); N.plan.style.opacity = 1 - clamp(km * 1.6);
      }

      // ===== 4 the coin =====
      const s4 = t >= S.coin - .2 && t < S.grow + .05;
      [N.coin, N.w3].forEach(n => show(n, s4));
      if (s4) {
        const km = io(P(t, S.coin - .2, .7)), [px, py] = N.plan.pt(307, 362);
        const sx = 540 - N.plan.W / 2 + px, sy = 1000 - N.plan.H / 2 + py;
        css(N.coin, { left: lerp(sx, 540, km) + 'px', top: lerp(sy, 900, km) + 'px', transform: `scale(${lerp(.2, 1, km) * (1 + .03 * Math.sin(Math.PI * P(t, S.coin + .5, .5)))})` });
        const kw = io(P(t, S.grow - .55, .55)); css(N.w3, { left: '540px', top: '900px', opacity: kw > 0 ? 1 : 0, transform: `scale(${kw * 24})` });
      }

      // ===== 5 watch it grow: + Add 5,000, the bar moves 13% -> 17% =====
      const s5 = t >= S.grow && t < S.fund + .05;
      [N.c4, N.prog, N.chip, N.w4].forEach(n => show(n, s5));
      if (s5) {
        const kc = ex(P(t, S.grow + .1, .55)); N.c4.style.opacity = kc; N.c4.style.transform = `translateY(${(1 - kc) * 40}px)`;
        const kp = ex(P(t, S.grow + .25, .7)); N.prog.place(540, lerp(1400, 1060, kp), lerp(.94, 1, kp));
        await N.prog.at(t < N.swap ? 4.6 : 9.6);
        N.tap2.go(t, [[N.addAt, ...N.prog.pt(N.addTap.x, N.addTap.y)]]);
        const kq = ex(P(t, N.swap, .6)); N.chip.style.opacity = clamp(kq * 2) * (1 - P(t, S.fund - .7, .4)); N.chip.style.transform = `translateY(${(1 - kq) * 70}px) scale(${lerp(.8, 1, kq)})`;
        const kw = io(P(t, S.fund - .55, .55)); css(N.w4, { left: '540px', top: '1060px', opacity: kw > 0 ? 1 : 0, transform: `scale(${kw * 26})` });
      }

      // ===== 6 goal funded: tap Add, the real celebration card lands on the downbeat =====
      const s6f = t >= S.fund && t < S.end + .05;
      [N.c5, N.fund, N.w5].forEach(n => show(n, s6f));
      if (s6f) {
        const kc = ex(P(t, S.fund + .1, .55)) * (1 - io(P(t, 22.1, .35))); N.c5.style.opacity = kc; N.c5.style.transform = `translateY(${(1 - ex(P(t, S.fund + .1, .55))) * 40}px)`;
        const kp = ex(P(t, S.fund + .2, .7)), kz = io(P(t, 22.35, 1.6));
        N.fund.place(540, lerp(1400, 1080, kp) - kz * 60, lerp(.94, 1, kp) * (1 + kz * .06) * (1 + .025 * Math.sin(Math.PI * P(t, 22.35, .35))));
        const rt = N.fmap(t); await N.fund.at(rt);
        N.tap3.go(rt, [[N.fundTap.t, ...N.fund.pt(N.fundTap.x, N.fundTap.y)]]);
        const kw = io(P(t, S.end - .55, .55)); css(N.w5, { left: '540px', top: '700px', opacity: kw > 0 ? 1 : 0, transform: `scale(${kw * 30})` });
      }

      // ===== 6 end card =====
      const s6 = t >= S.end;
      [N.logo, N.e1, N.dl, ...N.badges].forEach(n => show(n, s6));
      if (s6) {
        const kl = back(P(t, S.end + .1, .6), 1.4); N.logo.style.opacity = clamp(kl * 2); N.logo.style.transform = `scale(${lerp(.6, 1, kl)})`;
        const ke = ex(P(t, S.end + .45, .55)); N.e1.style.opacity = ke; N.e1.style.transform = `translateY(${(1 - ke) * 30}px)`;
        N.badges.forEach((g, i) => { const k = ex(P(t, S.end + .8 + i * .12, .55)); g.style.opacity = k; g.style.transform = `translateY(${(1 - k) * 30}px)`; });
        const kd = ex(P(t, S.end + 1.2, .5)); N.dl.style.opacity = kd;
      }
      return true;
    },
  }));
})();
