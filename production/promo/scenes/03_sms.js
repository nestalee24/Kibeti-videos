/* Promo 03 (v2): Paste an M-Pesa SMS. Music first (136 BPM), colour fields, glass, the real app recording and a
   zoom-through into the paste box. "Your M-Pesa messages already know where your money went ... Logged. Download Kibeti now."  ~25 s */
(() => {
  const { el, css, show, P, eo, eio, back, spring, lerp, clamp, phone, beat, grid, voPlace, words, rise, field, odometer, cursor, orbs, storeEnd, timemap } = PROMO;
  // Scenes in beats (cuts on half-bars): hook 0-12 | copy, plus, paste 12-24 | Kibeti reads it 24-36 | pick, save, logged 36-48 | end 48-58
  const B = grid();
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });
  const dip = (t, d = .35) => cues.push({ t: +t.toFixed(3), s: 'dip', g: 0, d });
  const C = { cream: '#F4EFE4', white: '#F7F4EC', gold: '#E9B949', green: '#26813E', deep: '#174A2D', terra: '#C9573C', ink: '#1C1B17', sage: '#A9BFA0' };
  const dot = (d, c, x, y, z = '') => el(`<div class="dot" style="width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px;left:${x}px;top:${y}px;background:${c};${z}"></div>`);
  const ws = n => [...n.querySelectorAll('.w')];
  const mark = (k, c = 'rgba(233,185,73,.85)') => `linear-gradient(${c}, ${c}) no-repeat 0 60% / ${k * 100}% 78%`;

  const { W, E } = voPlace([
    [0, 0, 3, B(0)], [0, 4, 8, B(3)],                  // Your M-Pesa messages | already know where your money went.
    [1, 0, 5, B(8)],                                   // So why type it all again?
    [2, 0, 3, B(13)], [2, 4, 5, B(17)], [2, 6, 9, B(19)],   // Copy your M-Pesa SMS, | tap plus, | then Paste M-Pesa SMS.
    [3, 0, 3, B(25)], [3, 4, 6, B(29)], [3, 7, 8, B(31)],   // Kibeti reads the amount, | who you paid, | and when.
    [4, 0, 1, B(37)], [4, 2, 3, B(39)], [4, 4, 5, B(41)], [4, 6, 6, B(43)],   // Pick personal | or business, | tap save. | Logged.
    [5, 0, 2, B(50)],                                  // Download Kibeti now.
  ], c => cues.push(c));
  const SMS = [['QFG7H8JK', '2,500.00', 'sent to', 'JAMES KAMAU', '14/6/26 at 2:41 PM'],
               ['SJK4T7XQ2M', '1,250.00', 'paid to', 'NAIVAS SUPERMARKET', '1/12/26 at 8:05 AM'],
               ['SJK5B2LP9D', '350.00', 'sent to', 'MAMA OKOTH KIBANDA', '1/12/26 at 10:40 AM']];
  const smsHTML = ([id, amt, verb, who, when], big = false) => `<div class="who">M-PESA</div>${id} Confirmed. <span class="hA">Ksh${amt}</span> ${verb} <span class="hW">${who}</span> on <span class="hT">${when}</span>.`;
  let N = {}, ph, cur, END, st1, st2;
  const scene = { dur: 25, cues, cam: [] };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      // ---------- S1 hook (cream): the messages, then the keyboard ----------
      N.bub = SMS.map((s, i) => el(`<div class="bubble glass" style="left:${i % 2 ? 170 : 110}px;top:${330 + i * 290}px;width:800px;font-size:38px">${smsHTML(s)}</div>`));
      N.why = el(`<div class="center kick" style="top:330px;font-size:74px">${words('So why type it all again?')}</div>`);
      N.kb = el(`<div class="ui glass" style="left:60px;top:1120px;width:960px;height:620px;border-radius:56px"></div>`);
      N.inp = el(`<div class="fld" style="top:40px;left:40px;right:40px;font-size:40px"><span class="tx"></span><span class="caret" style="width:4px;height:50px;background:#26813E;margin-left:3px"></span></div>`, N.kb);
      N.keys = []; ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((r, ri) => [...r].forEach((ch, ci) => {
        const w = 80, x = 40 + ri * 44 + ci * 88 + (ri === 2 ? 44 : 0), y = 190 + ri * 120;
        N.keys.push(el(`<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:104px;border-radius:18px;background:rgba(255,255,255,.8);box-shadow:0 3px 0 rgba(0,0,0,.08);display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:700;color:#4C574F">${ch}</div>`, N.kb));
      }));
      el(`<div class="abs" style="left:216px;top:550px;width:528px;height:50px;border-radius:14px;background:rgba(255,255,255,.8)"></div>`, N.kb);
      N.x = el(`<div class="abs" style="left:390px;top:1210px;width:300px;height:300px;border-radius:50%;background:#C9573C;color:#fff;display:flex;align-items:center;justify-content:center;font-family:'Archivo Black';font-size:190px;box-shadow:0 30px 60px rgba(120,40,20,.35)">✕</div>`);
      N.goldWipe = dot(100, C.gold, 540, 1360);
      // ---------- S2 copy, plus, paste (gold) ----------
      N.copyB = el(`<div class="bubble glass" style="left:140px;top:560px;width:800px;font-size:38px">${smsHTML(SMS[0])}</div>`);
      N.menu = el(`<div class="abs" style="left:330px;top:400px;height:110px;border-radius:30px;background:rgba(28,27,23,.88);display:flex;align-items:center;gap:0;padding:0 10px;font-size:38px;font-weight:700;color:#fff;box-shadow:0 20px 40px rgba(0,0,0,.25)"><span style="padding:0 34px;border-right:2px solid rgba(255,255,255,.2)">Copy</span><span style="padding:0 34px;opacity:.6">Forward</span></div>`);
      N.clip = el(`<div class="abs" style="left:0;top:0;height:96px;padding:0 34px;border-radius:999px;background:#1C1B17;color:#F4EFE4;display:flex;align-items:center;gap:14px;font-size:36px;font-weight:800;white-space:nowrap;box-shadow:0 20px 40px rgba(0,0,0,.25)">📋 Copied</div>`);
      N.steps = el(`<div class="center kick" style="top:250px;font-size:64px;white-space:nowrap"></div>`);
      N.stepW = ['Copy.', 'Tap +.', 'Paste.'].map(s => el(`<span class="wm"><span class="w" style="margin:0 14px">${s}</span></span>`, N.steps));
      ph = phone(); await ph.load('s5_fab_sms');
      cur = cursor();
      N.bloom = dot(40, C.deep, 0, 0);
      // ---------- S3 Kibeti reads it (deep green) ----------
      N.orbs3 = orbs([[C.green, 620, 200, 1100], [C.gold, 380, 900, 1250], ['#2E6B47', 500, 820, 600]], .7);
      N.big = el(`<div class="bubble glass dark" style="left:90px;top:330px;width:900px;font-size:46px;color:#F4EFE4">${smsHTML(SMS[0])}</div>`);
      N.big.querySelector('.who').style.color = '#A9BFA0';
      N.rows = [['💰', 'Amount', 'KES 2,500'], ['👤', 'Paid to', 'James Kamau'], ['🕑', 'When', '14 Jun · 2:41 PM']].map(([ic, k, v], i) =>
        el(`<div class="abs glass dark" style="left:110px;top:${880 + i * 175}px;width:860px;height:145px;border-radius:40px;display:flex;align-items:center;padding:0 40px;box-sizing:border-box;gap:26px;color:#F4EFE4"><span style="font-size:54px">${ic}</span><span style="font-size:34px;font-weight:700;color:#A9BFA0;width:170px">${k}</span><span class="v" style="font-size:52px;font-weight:800;margin-left:auto;white-space:nowrap">${v}</span></div>`));
      N.fly = [0, 1, 2].map(() => dot(34, C.gold, 0, 0, 'z-index:5;box-shadow:0 0 30px rgba(233,185,73,.8)'));
      N.whiteWipe = dot(100, C.white, 540, 1300);
      // ---------- S4 pick, save, logged (white) ----------
      N.orbs4 = orbs([[C.green, 520, 300, 700], [C.gold, 460, 820, 1050], [C.terra, 380, 240, 1380], [C.sage, 420, 860, 560]]);
      N.pick = el(`<div class="center kick" style="top:250px;font-size:72px">${words('Personal or business?')}</div>`);
      N.ok = el(`<div class="abs" style="left:390px;top:560px;width:300px;height:300px;border-radius:50%;background:#26813E;color:#fff;display:flex;align-items:center;justify-content:center;font-family:'Archivo Black';font-size:170px;box-shadow:0 30px 70px rgba(23,74,45,.35)">✓</div>`);
      N.rings = [0, 1, 2].map(() => el(`<div class="abs" style="left:390px;top:560px;width:300px;height:300px;border-radius:50%;border:8px solid #26813E;box-sizing:border-box"></div>`));
      N.logged = el(`<div class="center big" style="top:930px;font-size:150px;color:#174A2D">${words('Logged.')}</div>`);
      N.sum = el(`<div class="center" style="top:1130px"><span class="glass" style="display:inline-flex;gap:18px;padding:26px 44px;border-radius:999px;font-size:40px;font-weight:800;color:#174A2D">3 entries · KES 3,600 · 30 seconds</span></div>`);
      N.greenWipe = dot(100, C.green, 540, 710);
      // ---------- S5 end card ----------
      END = storeEnd();

      // ---------- timing ----------
      N.t2 = B(12); N.t3 = B(24); N.t4 = B(36); N.t6 = B(48); scene.dur = +(B(58) + .45).toFixed(2);
      N.ph = B(16) + .1;
      const tapAt = (l, after = 0) => ph.events().find(e => e.k === 'tap' && e.label === l && e.t > after).t;
      // recording time <- video time, keyed to the words: "tap plus" opens the menu, "Paste M-Pesa SMS" opens the paste box
      st1 = timemap([[N.ph, .4], [W(2, 4) + .05, tapAt('#k2-fab') - .02], [W(2, 4) + .7, 3.65], [W(2, 7) - .1, tapAt('Paste M-Pesa SMS') - .02], [W(2, 9) + .1, 9.9], [W(2, 9) + .35, 10.1], [N.t3, 10.6]]);
      st2 = timemap([[N.t4, 12.9], [W(4, 1) + .05, tapAt('🏠 Personal') - .02], [W(4, 3) - .1, tapAt('🏠 Personal', 18) - .02], [W(4, 3) + .2, 19.6], [W(4, 4) + .05, tapAt('Save 3 entries') - .02], [W(4, 5) + .25, 22.1], [N.t6, 22.6]]);
      N.taps1 = ph.events().filter(e => e.k === 'tap' && e.t > 2 && e.t < 7).map(e => ({ ...e, T: st1.inv(e.t) })).filter(e => e.T !== null);
      N.taps2 = ph.events().filter(e => e.k === 'tap' && e.t > 16 && e.t < 22).map(e => ({ ...e, T: st2.inv(e.t) })).filter(e => e.T !== null);
      N.copyT = W(2, 0) + .1;
      // zoom-through target: the paste box (50 % x 72 % of the app screen) with the phone resting at (540, 1060) x1.25
      const PX = 540, PY = 1060, PS = 1.25; N.zx = PX + PS * (13 + .5 * 390 - 208); N.zy = PY + PS * (13 + 44 + .72 * 800 - 435);
      N.hl = [W(0, 5), W(0, 6), W(0, 8)];          // know | where | went: amounts, names, dates light up
      N.read = [W(3, 3), W(3, 6), W(3, 8)].map(t => t - .15);
      scene.cam = [[0, 2.2, 0, -10, 1.06, -1.2], [B(8) - .1, .8, 0, -40, 1.0, 1.0], [B(9), 2.3, 0, -20, 1.06, -.5],
        [N.t2, .01, 0, 30, .97, 1.5], [N.t2 + .05, N.ph - N.t2, 0, -20, 1.05, -.8], [N.ph, .8, 0, -40, 1.0, .5], [N.ph + .8, B(22.5) - N.ph - .8, 0, -60, 1.04, -.4], [B(22.5), N.t3 - B(22.5), 0, 0, 7, 0, N.zx, N.zy],
        [N.t3, .01, 0, 0, .96, 1.4], [N.t3 + .05, N.t4 - N.t3 - .05, 0, -10, 1.06, -.8],
        [N.t4, .01, 0, 30, .97, 1.2], [N.t4 + .05, W(4, 6) - N.t4 - .2, 0, -10, 1.05, -.6], [W(4, 6) - .15, .5, 0, 0, 1.12, 0], [W(4, 6) + .4, N.t6 - W(4, 6) - .4, 0, -20, 1.03, .6],
        [N.t6, 4.5, 0, -10, 1.05, -.6]];

      // ---------- sound ----------
      cue(.1, 'whoosh_soft', -8);
      N.bub.forEach((_, i) => { cue(W(0, i) - .06, 'chime', -12 - i * 2, [-.3, .3, -.1][i]); cue(W(0, i) - .02, ['pop', 'pop2', 'pop'][i], -8, [-.3, .3, -.1][i]); });
      N.hl.forEach((t, i) => cue(t - .03, 'swish', -10, [-.3, .3, 0][i]));
      cue(B(8) - .2, 'whoosh', -6); cue(B(8) - .05, 'whoosh_up', -9);
      for (let k = 0; k < 14; k++) cue(W(1, 2) + k * .075, 'key', -10 + (k % 3), -.2 + (k % 5) * .1);
      cue(W(1, 5) - .03, 'boom', -8); cue(W(1, 5) - .03, 'pop_hi', -5);
      cue(N.t2 - .4, 'whoosh', -4); cue(N.t2 - .03, 'whoosh_up_rev', -9); dip(N.t2 - .3, .3); cue(N.t2, 'boom', -13);
      cue(N.copyT - .5, 'pop_q2', -8); cue(N.copyT, 'click', -2); cue(N.copyT + .15, 'whoosh_soft', -7); cue(N.copyT + .4, 'drop2', -8);
      cue(N.ph, 'whoosh', -5, .3);
      N.taps1.forEach(e => { cue(e.T, 'click', -3); cue(e.T + .05, 'pop', -10); });
      cue(W(2, 9) + .05, 'drop', -6); cue(W(2, 9) + .1, 'ding1', -9);
      cue(B(22.5) - .05, 'whoosh_up', -5); cue(N.t3, 'whoosh_big_rev', -7); dip(B(22.5) + .2, .5); cue(N.t3 - .02, 'boom', -10);
      N.read.forEach((t, i) => { cue(t, 'swish', -8, [-.2, .2, 0][i]); cue(t + .35, ['drop', 'drop2', 'drop3'][i], -6); cue(t + .4, 'pop2', -11); });
      for (let k = 0; k < 8; k++) cue(N.read[0] + .4 + k * .06, 'tick', -16);
      cue(N.t4 - .45, 'whoosh_up', -6); cue(N.t4, 'whoosh_big_rev', -9); dip(N.t4 - .4, .35); cue(N.t4, 'boom', -12);
      ws(N.pick).forEach((_, i) => cue(W(4, i) - .03, 'tick', -13));
      N.taps2.forEach(e => { cue(e.T, 'click', -2); cue(e.T + .05, 'pop2', -11); });
      cue(W(4, 6) - .05, 'boom', -7); cue(W(4, 6) - .02, 'chaching', -4); cue(W(4, 6) + .25, 'chime', -9);
      cue(N.t6 - .4, 'whoosh_up', -5); dip(N.t6 - .4, .3);
      END.cues(cue, N.t6);
      ph.place(PX, PY, PS); await ph.frame(.4);
    },

    render: async t => {
      const b = beat(t);
      field(t < N.t2 ? C.cream : t < N.t3 ? C.gold : t < N.t4 ? C.deep : t < N.t6 ? C.white : C.green, t < N.t2 || (t >= N.t4 && t < N.t6));

      // ===== S1 hook =====
      const s1 = t < N.t2;
      [...N.bub, N.why, N.kb, N.x, N.goldWipe].forEach(n => show(n, s1));
      if (s1) {
        const up = eio(P(t, B(8) - .25, .6));
        N.bub.forEach((n, i) => { const k = back(P(t, W(0, i) - .1, .5), 1.7);
          n.style.opacity = clamp(k * 3) * (1 - up);
          n.style.transform = `translateY(${(1 - k) * 120 - up * (330 + i * 60)}px) scale(${lerp(.8, 1, k) * (1 - up * .35)}) rotate(${(1 - k) * (i % 2 ? 5 : -5) + Math.sin(t * .9 + i) * .5}deg)`;
          ['hA', 'hW', 'hT'].forEach((c, j) => { const s = n.querySelector('.' + c), kh = eo(P(t, N.hl[j] + i * .07, .35)); s.style.background = kh > 0 ? mark(kh, ['rgba(233,185,73,.85)', 'rgba(127,192,143,.7)', 'rgba(201,87,60,.35)'][j]) : 'none'; s.style.fontWeight = kh > 0 ? 800 : ''; }); });
        ws(N.why).forEach((n, i) => { rise(n, t, W(1, i) - .08, .4); n.style.color = i === 5 ? C.terra : ''; });
        const kk = spring(P(t, B(8) - .1, .8)); N.kb.style.opacity = clamp(kk * 3);
        const shake = t > E(1, 5) && t < E(1, 5) + .4 ? Math.sin(t * 70) * 12 * (1 - P(t, E(1, 5), .4)) : 0;
        N.kb.style.transform = `translateY(${(1 - kk) * 800}px) translateX(${shake}px) rotate(${Math.sin(t * .8) * .3}deg)`;
        const typing = t > W(1, 2) && t < E(1, 5), txt = 'Ksh2,500 James Kamau 14/6 2:41', kt = clamp((t - W(1, 2)) / (E(1, 5) - W(1, 2)));
        N.inp.querySelector('.tx').textContent = t < W(1, 2) ? '' : txt.slice(0, Math.round(kt * txt.length));
        N.inp.querySelector('.caret').style.opacity = Math.sin(t * 14) > -.3 ? 1 : 0; N.inp.classList.toggle('on', typing);
        const f = Math.floor(t * 13); N.keys.forEach((k, i) => { const on = typing && ((f * 31 + i * 17) % N.keys.length) < 2; k.style.background = on ? '#26813E' : 'rgba(255,255,255,.8)'; k.style.color = on ? '#fff' : '#4C574F'; k.style.transform = on ? 'translateY(3px)' : ''; });
        const kx = back(P(t, W(1, 5) - .05, .4), 2.4); N.x.style.opacity = clamp(kx * 3); N.x.style.transform = `scale(${kx * (1 + b * .08)}) rotate(${(1 - kx) * -60}deg)`;
        const ko = eio(P(t, N.t2 - .45, .42)); N.why.style.transform = `translateY(${-ko * 900}px) rotate(${-ko * 10}deg)`;
        const kw = eio(P(t, N.t2 - .38, .38)); N.goldWipe.style.transform = `scale(${kw * 50})`; N.goldWipe.style.opacity = kw > 0 ? 1 : 0;
      }

      // ===== S2 copy, plus, paste =====
      const s2 = t >= N.t2 && t < N.t3 + .02;
      [N.copyB, N.menu, N.clip, N.steps].forEach(n => show(n, s2)); show(cur, s2 && t < N.copyT + .6);
      if (s2) {
        // Copy. / Tap +. / Paste. step words, each on its phrase
        N.stepW.forEach((n, i) => { const t0 = [W(2, 0), W(2, 4), W(2, 7)][i]; rise(n.firstChild, t, t0 - .1, .4); n.firstChild.style.color = t > [W(2, 4), W(2, 7), 99][i] - .1 ? 'rgba(28,27,23,.35)' : C.ink; });
        const kb = spring(P(t, N.t2, .7)), ksh = eio(P(t, N.copyT + .05, .45));
        N.copyB.style.opacity = (1 - ksh) * clamp(kb * 3);
        N.copyB.style.transform = `translateY(${(1 - kb) * 300}px) scale(${lerp(.9, 1, kb) * (1 - ksh * .6) * (1 - .04 * Math.sin(Math.PI * P(t, N.copyT - .55, .3)))}) rotate(${Math.sin(t * .9) * .5}deg)`;
        const km = back(P(t, N.copyT - .55, .35), 2); show(N.menu, km > 0 && ksh < 1); N.menu.style.opacity = clamp(km * 3) * (1 - ksh); N.menu.style.transform = `translateY(${(1 - km) * 30}px) scale(${lerp(.7, 1, km)})`;
        cur.go(t, [[N.t2, 1000, 1700], [N.t2 + .3, 1000, 1700], [N.copyT - .1, 440, 455], [N.copyT + .6, 1150, 900]], [N.copyT]);
        // the copied message becomes a chip, waits top-left, then drops into the phone's paste box on "SMS"
        const kc = back(P(t, N.copyT + .1, .45), 1.8), kin = eio(P(t, W(2, 9) - .35, .45));
        show(N.clip, kc > 0 && kin < 1);
        css(N.clip, { left: lerp(lerp(380, 120, eo(P(t, N.copyT + .4, .6))), N.zx - 120, kin) + 'px', top: lerp(lerp(640, 420, eo(P(t, N.copyT + .4, .6))), N.zy - 48, kin) + 'px' });
        N.clip.style.transform = `scale(${kc * (1 - kin * .5)}) rotate(${Math.sin(t * 2) * 3 * (1 - kin)}deg)`;
      }
      const sp1 = t > N.ph - .05 && t < N.t3 + .02, sp2 = t > N.t4 - .05 && t < N.t6 + .02; show(ph.n, sp1 || sp2);
      const kbl = P(t, B(22.5) + .3, N.t3 - B(22.5) - .32); show(N.bloom, sp1 && kbl > 0); css(N.bloom, { left: N.zx + 'px', top: N.zy + 'px' }); N.bloom.style.transform = `scale(${Math.pow(eio(kbl), 1.5) * 12})`;
      let tk = -1, tx = 0, ty = 0;
      if (sp1) {
        const k = spring(P(t, N.ph, .9)); ph.place(540, lerp(2600, 1060, k), 1.25, lerp(-10, 0, k) * (1 - P(t, B(22.5), .3)) + Math.sin(t * .9) * .5 * (1 - P(t, B(22), .4)));
        await ph.frame(st1(t)); for (const e of N.taps1) { const q = (t - e.T + .15) / .6; if (q > 0 && q < 1) { tk = q; tx = e.x; ty = e.y; } }
      }
      if (sp2) {
        const k = spring(P(t, N.t4, .8)), out = eio(P(t, W(4, 6) - .25, .5));
        ph.place(540 + out * 340, lerp(2600, 1080, k) + out * 660, 1.3 * (1 - out * .45), lerp(-14, 0, k) + out * 14 + Math.sin(t * .9) * .5);
        await ph.frame(st2(t)); for (const e of N.taps2) { const q = (t - e.T + .15) / .6; if (q > 0 && q < 1) { tk = q; tx = e.x; ty = e.y; } }
      }
      ph.tap(tk, tx, ty);

      // ===== S3 Kibeti reads it =====
      const s3 = t >= N.t3 && t < N.t4 + .02;
      [N.big, N.whiteWipe, ...N.rows, ...N.fly].forEach(n => show(n, s3)); N.orbs3.drift(t, s3); N.orbs4.drift(t, t >= N.t4 && t < N.t6 + .02);
      if (s3) {
        const kb = spring(P(t, N.t3, .7)); N.big.style.opacity = clamp(kb * 2); N.big.style.transform = `translateY(${(1 - kb) * 200}px) scale(${lerp(1.25, 1, kb)}) rotate(${Math.sin(t * .8) * .4}deg)`;
        ['hA', 'hW', 'hT'].forEach((c, j) => {
          const s = N.big.querySelector('.' + c), kh = eo(P(t, N.read[j], .3)); s.style.background = kh > 0 ? mark(kh) : 'none'; s.style.color = kh > 0 ? C.ink : '';
          // a gold spark carries the highlighted words down into their row
          const r = s.getBoundingClientRect(), wr = PROMO.$w.getBoundingClientRect(), sc = wr.width / 1080;
          const sx = (r.left + r.width / 2 - wr.left) / sc, sy = (r.top + r.height / 2 - wr.top) / sc, ex = 880, ey = 880 + j * 175 + 72;
          const kf = eio(P(t, N.read[j] + .1, .4)); show(N.fly[j], kf > 0 && kf < 1);
          css(N.fly[j], { left: lerp(sx, ex, kf) + 'px', top: lerp(sy, ey, kf) - Math.sin(Math.PI * kf) * 120 + 'px' });
          const kr = back(P(t, N.read[j] + .35, .45), 1.7), row = N.rows[j]; row.style.opacity = clamp(kr * 3);
          row.style.transform = `translateX(${(1 - kr) * (j % 2 ? 300 : -300)}px) scale(${lerp(.9, 1, kr) * (1 + (j === 0 ? b * .015 : 0))})`;
          row.querySelector('.v').style.color = t > N.read[j] + .4 && t < N.read[j] + .9 ? C.gold : '#F4EFE4';
        });
        const kw = eio(P(t, N.t4 - .45, .45)); N.whiteWipe.style.transform = `scale(${kw * 50})`; N.whiteWipe.style.opacity = kw > 0 ? 1 : 0;
      }

      // ===== S4 pick, save, logged =====
      const s4 = t >= N.t4 && t < N.t6 + .05;
      [N.pick, N.ok, N.logged, N.sum, N.greenWipe, ...N.rings].forEach(n => show(n, s4));
      if (s4) {
        const L = W(4, 6);
        ws(N.pick).forEach((n, i) => rise(n, t, W(4, i) - .08, .4, L - .3));
        const ko = spring(P(t, L - .12, .7)); N.ok.style.opacity = clamp(ko * 3); N.ok.style.transform = `scale(${ko * (1 + b * .05)}) rotate(${(1 - ko) * -30}deg)`;
        N.rings.forEach((r, i) => { const k = P(t, L + i * .15, 1.1); show(r, k > 0 && k < 1); r.style.transform = `scale(${1 + eo(k) * 1.6})`; r.style.opacity = (1 - k) * .7; });
        ws(N.logged).forEach(n => { const k = P(t, L - .05, .4); n.style.opacity = clamp(k * 3); n.style.transform = `scale(${lerp(1.7, 1, eo(k))}) rotate(${(1 - eo(k)) * -6}deg)`; });
        const ks = back(P(t, L + .35, .5), 1.6); N.sum.style.opacity = clamp(ks * 2); N.sum.style.transform = `translateY(${(1 - ks) * 60}px)`;
        const kw = eio(P(t, N.t6 - .45, .45)); N.greenWipe.style.transform = `scale(${kw * 50})`; N.greenWipe.style.opacity = kw > 0 ? 1 : 0;
      }

      // ===== S5 end card =====
      END.render(t, N.t6);
      return true;
    },
  }));
})();
