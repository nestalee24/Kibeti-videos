/* Promo 01 (v2): Savings goals. Colour-field scenes, kinetic type, rolling numbers, a cursor-driven goal form,
   zoom-throughs and shape wipes. "Saving for school fees? ... just under 300 bob a day. Big goal, small steps."  29.6 s */
(() => {
  const { el, css, show, P, eo, eio, back, spring, lerp, clamp, phone, beat, grid, voPlace, words, rise, float, field, odometer, cursor } = PROMO;
  // MUSIC FIRST: every scene is a whole number of bars of the track (96 BPM, 4 beats a bar) and every cut is a downbeat.
  // Scenes (in beats): hook 0-4 | the number 4-12 | the form 12-24 | the breakdown 24-36 | big goal 36-40 | end card 40-46.
  // The voiceover is cut into phrases and each phrase is set on a beat; the animation then follows the words.
  const B = grid();
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });
  const dip = (t, d = .35) => cues.push({ t: +t.toFixed(3), s: 'dip', g: 0, d });
  const C = { cream: '#F4EFE4', white: '#F7F4EC', gold: '#E9B949', green: '#26813E', deep: '#174A2D', terra: '#C9573C', ink: '#1C1B17' };
  const dot = (d, c, x, y, z = '') => el(`<div class="dot" style="width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px;left:${x}px;top:${y}px;background:${c};${z}"></div>`);
  const ws = n => [...n.querySelectorAll('.w')];

  const { W, E } = voPlace([
    [0, 0, 1, B(0)], [0, 2, 3, B(2)],                                   // Saving for | school fees?
    [1, 0, 8, B(5)], [1, 9, 13, B(9)],                                  // A hundred and twenty thousand shillings in one year | can feel like a lot.
    [2, 0, 2, B(13)], [2, 3, 6, B(15)], [2, 7, 8, B(17)], [2, 9, 11, B(19)],   // Just tell Kibeti | what you're saving for, | how much, | and by when.
    [3, 0, 6, B(24) + .05], [3, 7, 13, B(27)], [3, 14, 17, B(30)], [3, 18, 25, B(32)],  // It breaks it down | 8,700 a month | 2,000 a week | ...300 bob a day
    [4, 0, 1, B(36) + .08], [4, 2, 3, B(38)],                           // Big goal. | Small steps.
    [5, 0, 2, B(41)],                                                   // Download Kibeti now.
  ], c => cues.push(c));
  let N = {}, ph, cur;
  const scene = { dur: 29.6, cues, cam: [] };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      // ---------- S1 hook (cream) ----------
      N.trail = el(`<svg class="abs" viewBox="0 0 1080 1920" style="left:0;top:0;width:1080px;height:1920px"><path d="M-40 1180 C 220 1000, 380 1320, 600 1120 S 900 900, 1120 1010" fill="none" stroke="#1C1B17" stroke-width="4" stroke-linecap="round" pathLength="1" stroke-dasharray="1"/><circle r="14" fill="#26813E"/></svg>`);
      N.h1 = el(`<div class="center kick" style="top:640px;font-size:78px">${words('Saving for')}</div>`);
      N.h2 = el(`<div class="center big" style="top:760px;font-size:150px">${words('school fees?')}</div>`);
      N.cap = el(`<svg class="abs" viewBox="0 0 200 140" style="left:690px;top:560px;width:220px;height:154px"><path d="M100 10 L195 50 L100 90 L5 50Z" fill="#174A2D"/><path d="M45 68 L45 110 Q100 140 155 110 L155 68 L100 92Z" fill="#26813E"/><path d="M180 56 L180 110" stroke="#E9B949" stroke-width="7" stroke-linecap="round"/><circle cx="180" cy="116" r="10" fill="#E9B949"/></svg>`);
      N.goldWipe = dot(120, C.gold, 960, 860);
      // ---------- S2 the number (gold) ----------
      N.kes = el(`<div class="center kick" style="top:560px;font-size:64px;letter-spacing:6px">KES</div>`);
      N.numBox = el(`<div class="center" style="top:650px"></div>`);
      N.num = odometer(N.numBox, '000,000', 'big', 'font-size:200px;color:#1C1B17;letter-spacing:-4px');
      N.yr = el(`<div class="center serif" style="top:900px;font-size:88px;font-style:italic;color:#174A2D">${words('in one year')}</div>`);
      N.months = Array.from({ length: 12 }, (_, i) => dot(74, C.cream, 540 + ((i % 6) - 2.5) * 112, 1130 + Math.floor(i / 6) * 112));
      N.lot = el(`<div class="center kick" style="top:1330px;font-size:64px">${words('can feel like a lot.')}</div>`);
      N.hole = dot(40, C.white, 0, 0);
      // ---------- S3 the goal form (white, cursor) ----------
      N.orbs3 = [[C.green, 520, 300, 700], [C.gold, 460, 820, 1050], [C.terra, 380, 240, 1380], ['#A9BFA0', 420, 860, 560]].map(([c, d, x, y]) => Object.assign(dot(d, c, x, y), { bx: x, by: y }));
      N.orbs3.forEach(o => PROMO.$w.insertBefore(o, PROMO.$w.firstChild)); N.orbs3.forEach(o => o.classList.add('orb'));
      N.tell = el(`<div class="center kick" style="top:330px;font-size:74px">${words('Just tell Kibeti.')}</div>`);
      N.card = el(`<div class="ui glass" style="left:110px;top:500px;width:860px;height:960px"></div>`);
      el(`<div class="abs" style="left:54px;top:46px;font-size:46px;font-weight:800;color:#1C1B17">🎓 Your goal</div>`, N.card);
      el(`<div class="flab" style="top:150px">What for?</div>`, N.card);
      N.f1 = el(`<div class="fld" style="top:196px"><span class="tx"></span><span class="caret" style="width:4px;height:52px;background:#26813E;margin-left:3px;opacity:0"></span></div>`, N.card);
      el(`<div class="flab" style="top:340px">How much?</div>`, N.card);
      N.f2 = el(`<div class="fld" style="top:386px"><span style="color:#8A948C;margin-right:14px">KES</span><span class="tx"></span><span class="caret" style="width:4px;height:52px;background:#26813E;margin-left:3px;opacity:0"></span></div>`, N.card);
      el(`<div class="flab" style="top:530px">By when?</div>`, N.card);
      N.opts = el(`<div class="abs" style="left:50px;top:576px;white-space:nowrap">${['6 months', '1 year', '2 years'].map(o => `<span class="opt">${o}</span>`).join('')}</div>`, N.card);
      N.btn = el(`<div class="abs" style="left:50px;top:760px;width:760px;height:130px;border-radius:999px;background:#26813E;color:#fff;display:flex;align-items:center;justify-content:center;font-size:46px;font-weight:800">Save my goal</div>`, N.card);
      ph = phone(); await ph.load('s3_guest');
      cur = cursor();
      N.bloom = dot(40, C.deep, 540, 808);
      // ---------- S4 the breakdown (deep green) ----------
      N.brk = el(`<div class="center kick" style="top:300px;font-size:70px;color:#F4EFE4">${words('It breaks it down.')}</div>`);
      N.halfL = el(`<div class="abs" style="left:290px;top:430px;width:250px;height:500px;border-radius:250px 0 0 250px;background:#E9B949"></div>`);
      N.halfR = el(`<div class="abs" style="left:540px;top:430px;width:250px;height:500px;border-radius:0 250px 250px 0;background:#E9B949"></div>`);
      N.weeks = [0, 1, 2, 3].map(i => dot(150, C.gold, 540 + (i - 1.5) * 190, 560));
      N.days = Array.from({ length: 28 }, (_, i) => dot(52, C.gold, 540 + ((i % 7) - 3) * 86, 470 + Math.floor(i / 7) * 86));
      N.orbs4 = [[C.green, 620, 200, 1100], [C.gold, 380, 900, 1250], ['#2E6B47', 500, 820, 700]].map(([c, d, x, y]) => Object.assign(dot(d, c, x, y), { bx: x, by: y }));
      N.orbs4.forEach(o => PROMO.$w.insertBefore(o, PROMO.$w.firstChild)); N.orbs4.forEach(o => { o.classList.add('orb'); o.style.opacity = .7; });
      N.pane = el(`<div class="abs glass dark" style="left:110px;top:790px;width:860px;height:500px;border-radius:56px"></div>`);
      N.kes2 = el(`<div class="center kick" style="top:820px;font-size:56px;letter-spacing:6px;color:#A9BFA0">KES</div>`);
      N.box2 = el(`<div class="center" style="top:890px"></div>`);
      N.n2 = odometer(N.box2, '0,000', 'big', 'font-size:210px;color:#F4EFE4;letter-spacing:-4px');
      N.per = el(`<div class="center" style="top:1130px;height:120px;overflow:hidden"></div>`);
      N.perW = ['a month', 'a week', 'a day'].map(w => el(`<div class="center serif" style="top:0;font-size:96px;font-style:italic;color:#E9B949">${w}</div>`, N.per));
      N.bob = el(`<div class="center kick" style="top:1340px;font-size:50px;color:#A9BFA0">${words('just under 300 bob')}</div>`);
      N.shut = [dot(10, C.terra, -200, 960), dot(10, C.terra, 1280, 960)];
      // ---------- S5 big goal, small steps (terracotta) ----------
      N.big = el(`<div class="center big" style="top:560px;font-size:170px;color:#F4EFE4">${words('Big goal.')}</div>`);
      N.small = el(`<div class="center big" style="top:760px;font-size:120px;color:#E9B949">${words('Small steps.')}</div>`);
      N.steps = [0, 1, 2, 3, 4].map(i => el(`<div class="abs" style="left:${160 + i * 150}px;top:${1500 - i * 90}px;width:150px;height:${200 + i * 90}px;background:#F4EFE4;border-radius:${i === 4 ? '0 26px 0 0' : '0'}"></div>`));
      N.hop = dot(70, C.gold, 235, 1465);
      N.greenWipe = dot(70, C.green, 0, 0);
      // ---------- S6 end card (green): logo, store badges, "Download now" ----------
      N.orbs6 = [[C.gold, 420, 300, 760], ['#7FC08F', 520, 820, 1250], [C.deep, 560, 760, 420]].map(([c, d, x, y]) => Object.assign(dot(d, c, x, y), { bx: x, by: y }));
      N.orbs6.forEach(o => PROMO.$w.insertBefore(o, PROMO.$w.firstChild)); N.orbs6.forEach(o => { o.classList.add('orb'); o.style.opacity = .55; });
      N.logo = el(`<img class="abs" src="assets/kibeti_logo.jpg" style="left:400px;top:600px;width:280px;height:280px;border-radius:66px;box-shadow:0 30px 70px rgba(0,0,0,.35)">`);
      N.name = el(`<div class="center" style="top:930px;font-size:110px;font-weight:800;color:#fff;letter-spacing:-3px">Kibeti</div>`);
      N.badges = [
        `<svg width="44" height="48" viewBox="0 0 44 48"><path d="M3 2 L26 24 L3 46 Q1 45 1 42 V6 Q1 3 3 2Z" fill="#34A853"/><path d="M3 2 L33 19 L26 24Z" fill="#FBBC04"/><path d="M3 46 L33 29 L26 24Z" fill="#EA4335"/><path d="M33 19 L42 24 L33 29 L26 24Z" fill="#4285F4"/></svg><span><small>GET IT ON</small>Google Play</span>`,
        `<svg width="46" height="46" viewBox="0 0 46 46"><rect width="46" height="46" rx="11" fill="#1A8CFF"/><path d="M23 9 L13 32 M23 9 L33 32 M10 27 H36" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg><span><small>Download on the</small>App Store</span>`]
        .map((h, i) => el(`<div class="badge glass dark" style="left:${i ? 556 : 160}px;top:1130px">${h}</div>`));
      N.dl = el(`<div class="center" style="top:1290px;font-size:34px;font-weight:700;letter-spacing:6px;color:rgba(244,239,228,.8)">DOWNLOAD NOW</div>`);
      N.conv = [C.gold, C.cream, C.terra, '#A9BFA0'].map(c => dot(90, c, 0, 0));

      // measure where the last "0" of 120,000 sits (zoom-through target) with the camera at rest
      N.num.set(120000); const zs = N.num.querySelectorAll('.oc'); const zr = zs[zs.length - 1].getBoundingClientRect();
      N.zx = zr.left + zr.width / 2; N.zy = zr.top + zr.height * .5; N.num.set(0);

      // ---------- timing: scenes on downbeats, phrases on beats ----------
      N.t2 = B(4); N.t3 = B(12); N.t4 = B(24); N.t5 = B(36); N.t6 = B(40); N.ph = B(21) + .4; scene.dur = +(B(46) + .45).toFixed(2);
      N.click = [W(2, 5) - .45, W(2, 8) - .35, W(2, 11) + .05, B(21)];
      N.type1 = [W(2, 5) - .05, W(2, 5) + .55]; N.type2 = [W(2, 8), W(2, 8) + .5];
      N.swap = [W(3, 8) - .1, W(3, 14) - .08, W(3, 21) - .08];
      const Z = 9, PZ = 8, cardY = 808;
      scene.cam = [[0, 2.3, 0, -10, 1.06, -1.2],
        [N.t2, .01, 0, 30, .97, 1.5], [N.t2 + .05, B(11) - N.t2, 0, -20, 1.05, -.8], [B(11), N.t3 - B(11), 0, 0, Z, 0, N.zx, N.zy],
        [N.t3, .01, 0, 40, .95, 1.2], [N.t3 + .05, N.ph - N.t3, 0, -10, 1.04, -.8], [N.ph + .1, .6, 0, 0, 1.0, 0], [B(23), N.t4 - B(23), 0, 0, PZ, 0, 540, cardY],
        [N.t4, .01, 0, 0, .96, 1.4], [N.t4 + .05, N.t5 - N.t4, 0, -10, 1.05, -.8],
        [N.t5, .01, 0, 0, 1.1, -2], [N.t5 + .05, 2.4, 0, 10, 1.0, 1.2],
        [N.t6, 3.7, 0, -10, 1.05, -.6]];

      // ---------- sound ----------
      cue(.15, 'whoosh_soft', -8); cue(W(0, 0) - .04, 'pop', -8); cue(W(0, 1) - .04, 'pop2', -9);
      cue(W(0, 2) - .06, 'whoosh_low', -6); cue(W(0, 2) - .02, 'boom', -14); cue(W(0, 3) - .04, 'pop_hi', -6); cue(W(0, 3) + .1, 'drop', -8);
      cue(N.t2 - .4, 'whoosh', -4); cue(N.t2 - .03, 'whoosh_up_rev', -9); dip(N.t2 - .3, .3); cue(N.t2, 'boom', -13);
      cue(W(1, 0), 'pop2', -10); for (let k = 0; k < 14; k++) cue(W(1, 1) + k * .085, 'tick', -16 + k * .3); cue(W(1, 4) + .25, 'drop2', -6);
      cue(W(1, 6) - .05, 'pop', -9);
      N.months.forEach((_, i) => cue(W(1, 7) + i * .045, 'drop3', -15, ((i % 6) - 2.5) / 3));
      ws(N.lot).forEach((_, i) => cue(W(1, 9 + i) - .03, 'tick', -14));
      cue(W(1, 13), 'boom', -10); cue(B(11) - .05, 'whoosh_up', -5); cue(N.t3, 'whoosh_big_rev', -7); dip(B(11) + .1, .5); cue(N.t3 + .02, 'boom', -12);
      cue(N.t3 - .05, 'whoosh_soft', -6); cue(W(2, 0) - .05, 'pop', -9);
      N.click.forEach((t, i) => cue(t, 'click', -2, [-.1, -.1, -.2, .15][i]));
      for (const [a, b] of [N.type1, N.type2]) for (let k = 0; k < 8; k++) cue(a + (b - a) * k / 7, 'key', -9);
      cue(N.click[3] + .2, 'ding', -4); cue(N.ph + .1, 'whoosh', -5, .3); cue(B(23) - .05, 'whoosh_up', -5); cue(N.t4, 'whoosh_big_rev', -7); dip(B(23) + .2, .42);
      cue(N.t4 - .02, 'boom', -10);
      ws(N.brk).forEach((_, i) => cue(W(3, 1 + i) - .04, 'pop2', -11));
      cue(W(3, 2) - .02, 'swish', -6);
      N.swap.forEach((t, i) => { cue(t - .1, 'whoosh_low', -6); for (let k = 0; k < 8; k++) cue(t + k * .07, 'tick', -16); cue(t + .55, ['drop', 'drop2', 'drop3'][i], -6); });
      cue(N.swap[1] + .05, 'pop_q2', -9); cue(N.swap[2] + .6, 'chaching', -4);
      cue(B(35.4) + .05, 'swish', -6, -.5); cue(B(35.4) + .1, 'swish', -6, .5); cue(N.t5 - .02, 'whoosh_down_rev', -10); dip(B(35.4), .4); cue(N.t5 - .02, 'boom', -9);
      cue(W(4, 0) - .05, 'boom', -8); cue(W(4, 2) - .05, 'pop_hi', -6);
      [0, 1, 2, 3].forEach(i => cue(B(38.25 + .5 * i), 'note' + i, -3));
      cue(N.t6 - .35, 'whoosh_up', -5); dip(N.t6 - .4, .3);
      cue(N.t6 + .2, 'whoosh_soft', -8); cue(N.t6 + .45, 'chime', -5); cue(N.t6 + 1.2, 'pop', -7); cue(N.t6 + 1.35, 'pop2', -7); cue(N.t6 + 1.85, 'tick', -8);
      await ph.frame(19.6);
    },

    render: async t => {
      const b = beat(t);
      // fields: swap colours only while a wipe covers the screen
      field(t < N.t2 ? C.cream : t < N.t3 ? C.gold : t < N.t4 ? C.white : t < N.t5 ? C.deep : t < N.t6 ? C.terra : C.green, (t < N.t2) || (t >= N.t3 && t < N.t4));

      // ===== S1 hook =====
      const s1 = t < N.t2;
      [N.trail, N.h1, N.h2, N.cap, N.goldWipe].forEach(n => show(n, s1));
      if (s1) {
        const kp = eio(P(t, .05, 1.1)), path = N.trail.querySelector('path'); path.style.strokeDashoffset = 1 - kp;
        const pt = path.getPointAtLength(path.getTotalLength() * kp); const c = N.trail.querySelector('circle'); c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y);
        N.trail.style.opacity = 1 - P(t, 1.3, .4);
        ws(N.h1).forEach((n, i) => rise(n, t, W(0, i) - .08, .45));
        ws(N.h2).forEach((n, i) => { const k = P(t, W(0, 2 + i) - .08, .4); n.style.opacity = clamp(k * 3);
          n.style.transform = `translateY(${(1 - eo(k)) * -120}px) rotate(${(1 - back(k, 2)) * -14}deg) scale(${lerp(1.5, 1, back(k, 1.6))})`; });
        const kc = spring(P(t, W(0, 3) + .05, .8)); N.cap.style.opacity = clamp(kc * 3);
        N.cap.style.transform = `translateY(${(1 - kc) * -260}px) rotate(${(1 - kc) * 40 + Math.sin(t * 2) * 4}deg)`;
        // leave: tilt and fly up (Spotify-style), gold circle swells from the cap to fill the screen
        const ko = eio(P(t, N.t2 - .45, .42));
        [N.h1, N.h2].forEach((n, i) => n.style.transform = `translateY(${-ko * (900 + i * 150)}px) rotate(${-ko * 10}deg)`);
        const kw = eio(P(t, N.t2 - .43, .43)); N.goldWipe.style.transform = `scale(${kw * 40})`; N.goldWipe.style.opacity = kw > 0 ? 1 : 0;
      }

      // ===== S2 the number =====
      const s2 = t >= N.t2 && t < N.t3 + .05;
      [N.kes, N.numBox, N.yr, N.lot, N.hole, ...N.months].forEach(n => show(n, s2));
      if (s2) {
        const kk = spring(P(t, N.t2, .6)); N.kes.style.transform = `translateY(${(1 - kk) * 80}px)`; N.kes.style.opacity = kk;
        const kn = P(t, W(1, 1) - .05, 1.35); N.num.set(120000 * eio(kn));
        const land = P(t, W(1, 4) + .25, .5), heavy = P(t, W(1, 13), .55);
        N.numBox.style.transform = `translateY(${(1 - spring(P(t, N.t2, .7))) * 300}px) scale(${(1 + .08 * Math.sin(Math.PI * land) * (1 - land)) * (1 + b * .02)}, ${1 - .14 * Math.sin(Math.PI * heavy) * (1 - heavy)})`;
        ws(N.yr).forEach((n, i) => rise(n, t, W(1, 6 + i) - .08, .4));
        N.months.forEach((d, i) => { const k = back(P(t, W(1, 7) + i * .045, .35), 2.2); const fall = eio(P(t, W(1, 13) + .02 * i, .5));
          d.style.transform = `scale(${k}) translateY(${fall * 40}px)`; d.style.background = t > W(1, 9) + i * .03 ? C.terra : C.cream; });
        ws(N.lot).forEach((n, i) => rise(n, t, W(1, 9 + i) - .08, .35));
        // zoom-through: a white disc opens inside the last zero as the camera dives in
        const kz = P(t, B(11) + .1, N.t3 - B(11) - .12); css(N.hole, { left: N.zx + 'px', top: N.zy + 'px' }); N.hole.style.transform = `scale(${Math.pow(eio(kz), 2) * 7})`; N.hole.style.opacity = kz > 0 ? 1 : 0;
      }

      // ===== S3 the goal form =====
      const s3 = t >= N.t3 && t < N.t4 + .02;
      [N.tell, N.card].forEach(n => show(n, s3 && t < B(21) + 1.05));
      const drift = (os, on) => os.forEach((o, i) => { show(o, on); if (on) o.style.transform = `translate(${Math.sin(t * .5 + i * 2) * 90}px, ${Math.cos(t * .4 + i) * 110}px) scale(${1 + .1 * Math.sin(t * .7 + i) + b * .04})`; });
      drift(N.orbs3, s3 && t < B(21) + 1.2); drift(N.orbs4, t >= N.t4 && t < N.t5 + .02); drift(N.orbs6, t >= N.t6 - .05); show(cur, s3 && t < B(21) + .55);
      if (s3) {
        ws(N.tell).forEach((n, i) => rise(n, t, W(2, [0, 1, 2][i]) - .08, .4, B(21) + .15));
        const kc = spring(P(t, N.t3, .8)), out = eio(P(t, B(21) + .25, .55));
        N.card.style.transform = `translateY(${(1 - kc) * 500 + out * 120}px) scale(${lerp(.86, 1, kc) * (1 - out * .7)}) rotate(${(1 - kc) * 4 + Math.sin(t * .8) * .4}deg)`;
        N.card.style.opacity = 1 - P(t, B(21) + .55, .3);
        const typed = (n, txt, [a, b2]) => { const k = clamp((t - a) / (b2 - a)); n.querySelector('.tx').textContent = txt.slice(0, Math.round(k * txt.length));
          n.querySelector('.caret').style.opacity = t > a - .3 && t < b2 + .6 && Math.sin(t * 14) > -.3 ? 1 : 0; n.classList.toggle('on', t > a - .35 && t < b2 + .7); };
        typed(N.f1, 'School fees', N.type1); typed(N.f2, '120,000', N.type2);
        [...N.opts.children].forEach((o, i) => o.classList.toggle('on', i === 1 && t > N.click[2]));
        const kb = P(t, N.click[3], .35); N.btn.style.transform = `scale(${1 - .06 * Math.sin(Math.PI * kb)})`;
        N.btn.innerHTML = t > N.click[3] + .1 ? '✓&nbsp; Saved' : 'Save my goal';
        // cursor glides over the form (card at 110,500)
        const X = 110, Y = 500;
        cur.go(t, [[N.t3, 1000, 1800], [N.t3 + .9, 1000, 1800], [N.click[0] - .1, X + 420, Y + 250], [N.click[1] - .25, X + 420, Y + 440], [N.click[2] - .25, X + 330, Y + 614],
          [N.click[3] - .3, X + 560, Y + 830], [B(21) + .55, 1150, 1500]], N.click);
      }
      // the real app screen rises, then the camera dives into its green "KES 8,757 a month" card
      const sp = t > N.ph - .05 && t < N.t4 + .02; show(ph.n, sp);
      const kbl = P(t, B(23) + .2, N.t4 - B(23) - .22); show(N.bloom, sp && kbl > 0); N.bloom.style.transform = `scale(${Math.pow(eio(kbl), 2) * 8})`;
      if (sp) { const k = spring(P(t, N.ph, .9)); ph.place(540, lerp(2500, 1000, k), 1.3, lerp(12, 0, k) + Math.sin(t) * .6); await ph.frame(19.6); ph.tap(0, 0, 0); }

      // ===== S4 the breakdown =====
      const s4 = t >= N.t4 && t < N.t5 + .02;
      [N.brk, N.pane, N.kes2, N.box2, N.per, N.bob, N.halfL, N.halfR, ...N.weeks, ...N.days, ...N.shut].forEach(n => show(n, s4));
      if (s4) {
        ws(N.brk).forEach((n, i) => rise(n, t, W(3, 1 + i) - .08, .35, N.swap[0] - .4));
        // one big circle (a month) cracks in two on "breaks", then becomes four (weeks) and 28 dots (days)
        const kin = back(P(t, N.t4, .5), 1.6), crack = eio(P(t, W(3, 2), .5)), gone = eio(P(t, N.swap[1] - .05, .35));
        N.halfL.style.transform = `translateX(${-crack * 60}px) rotate(${-crack * 10}deg) scale(${kin * (1 - gone)})`;
        N.halfR.style.transform = `translateX(${crack * 60}px) rotate(${crack * 10}deg) scale(${kin * (1 - gone)})`;
        [N.halfL, N.halfR].forEach(n => { n.style.transformOrigin = '50% 50%'; });
        const mon = P(t, N.swap[0] - .2, .5); [N.halfL, N.halfR].forEach((n, i) => n.style.left = (i ? 540 : 290) + (i ? 1 : -1) * eio(mon) * -40 + 'px');
        N.weeks.forEach((d, i) => { const k = back(P(t, N.swap[1] + i * .06, .4), 2), o = eio(P(t, N.swap[2] - .05, .3));
          d.style.transform = `scale(${k * (1 - o)}) translateY(${Math.sin(t * 3 + i) * 6}px)`; d.style.opacity = k > 0 ? 1 : 0; });
        N.days.forEach((d, i) => { const k = back(P(t, N.swap[2] + i * .018, .3), 2.5); d.style.transform = `scale(${k * (1 + (i === 27 ? b * .3 : 0))})`;
          d.style.background = i === 27 ? C.terra : C.gold; d.style.opacity = k > 0 ? 1 : 0; });
        // number rolls 0 -> 8,757 -> 2,014 -> 288 and the unit swaps (Spotify-style)
        const v = t < N.swap[1] ? 8757 * eio(P(t, N.swap[0], .85)) : t < N.swap[2] ? lerp(8757, 2014, eio(P(t, N.swap[1], .7))) : lerp(2014, 288, eio(P(t, N.swap[2], .7)));
        N.n2.set(v); N.n2.style.color = t > N.swap[2] + .55 ? C.gold : C.cream;
        const kn = spring(P(t, N.swap[0] - .2, .7));
        [N.pane, N.kes2, N.box2].forEach(n => { n.style.opacity = clamp(kn * 2); n.style.transform = `translateY(${(1 - kn) * 160}px) scale(${1 + b * .02})`; });
        N.perW.forEach((n, i) => { const ki = eio(P(t, N.swap[i] + .25, .35)), ko = i < 2 ? eio(P(t, N.swap[i + 1] + .2, .3)) : 0;
          n.style.transform = `translateY(${(1 - ki) * 130 - ko * 130}px) rotate(${(1 - ki) * 8 - ko * 8}deg)`; n.style.opacity = ki > 0 ? 1 : 0; });
        ws(N.bob).forEach((n, i) => rise(n, t, W(3, 19 + i) - .08, .35));
        // exit: two terracotta discs slide in from the sides and close the screen
        const kx = eio(P(t, B(35.4), N.t5 - B(35.4)));
        N.shut[0].style.transform = `translateX(${kx * 470}px) scale(${kx * 150})`; N.shut[1].style.transform = `translateX(${-kx * 470}px) scale(${kx * 150})`;
      }

      // ===== S5 big goal, small steps =====
      const s5 = t >= N.t5 && t < N.t6 + .6;
      [N.big, N.small, N.hop, N.greenWipe, ...N.steps].forEach(n => show(n, s5));
      if (s5) {
        ws(N.big).forEach((n, i) => { const k = P(t, W(4, i) - .06, .35); n.style.opacity = clamp(k * 3); n.style.transform = `scale(${lerp(1.8, 1, eo(k))}) rotate(${(1 - eo(k)) * -8}deg)`; });
        ws(N.small).forEach((n, i) => rise(n, t, W(4, 2 + i) - .06, .4));
        N.steps.forEach((s, i) => { const k = back(P(t, W(4, 2) - .1 + i * .08, .45), 1.6); s.style.transform = `scaleY(${k})`; s.style.transformOrigin = '50% 100%'; });
        // a gold dot hops up the steps, one hop per note
        let hx = 235, hy = 1465; for (let i = 0; i < 4; i++) { const k = P(t, B(38.25 + .5 * i), .28); if (k > 0) { hx = lerp(235 + i * 150, 235 + (i + 1) * 150, k); hy = lerp(1465 - i * 90, 1465 - (i + 1) * 90, k) - Math.sin(Math.PI * k) * 110; } }
        N.hop.style.left = hx + 'px'; N.hop.style.top = hy + 'px'; N.hop.style.transform = `scale(${back(P(t, B(38) - .05, .3), 2)})`;
        const kg = eio(P(t, N.t6 - .3, .5)); css(N.greenWipe, { left: hx + 'px', top: hy + 'px', transform: `scale(${kg * 70})`, opacity: kg > 0 ? 1 : 0 });
        [N.big, N.small].forEach(n => n.style.marginTop = -eio(P(t, N.t6 - .3, .4)) * 200 + 'px');
      }

      // ===== S6 end card: four brand dots fly together, the logo pops, then the store badges and "Download now" =====
      const s6 = t >= N.t6 - .05;
      [N.logo, N.name, N.dl, ...N.badges, ...N.conv].forEach(n => show(n, s6));
      if (s6) {
        const T = N.t6 + .45;
        N.conv.forEach((d, i) => { const k = eio(P(t, N.t6, .5)); const a = i * Math.PI / 2 + .6;
          css(d, { left: 540 + Math.cos(a) * 700 * (1 - k) + 'px', top: 740 + Math.sin(a) * 700 * (1 - k) + 'px' }); d.style.transform = `scale(${1 - P(t, T - .05, .15)})`; });
        const lg = spring(P(t, T, .9)); N.logo.style.opacity = clamp(lg * 2);
        N.logo.style.transform = `scale(${lg}) rotate(${(1 - lg) * -14 + Math.sin(t * 1.3) * 1.5}deg) translateY(${Math.sin(t * 1.6) * 6}px)`;
        const kn = eo(P(t, T + .45, .5)); N.name.style.opacity = kn; N.name.style.transform = `translateY(${(1 - kn) * 50}px)`;
        N.badges.forEach((g, i) => { const k = back(P(t, T + .85 + i * .15, .5), 1.8); g.style.opacity = clamp(k * 2); g.style.transform = `translateY(${(1 - k) * 60}px) scale(${.9 + .1 * k})`; });
        const kd = P(t, T + 1.35, .5); N.dl.style.opacity = eo(kd) * .9; N.dl.style.letterSpacing = lerp(16, 6, eo(kd)) + 'px';
      }
      return true;
    },
  }));
})();
