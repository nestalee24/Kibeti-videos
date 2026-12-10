/* Promo 02 (v2): Take-home pay. Music first (80.7 BPM), colour fields, glass UI, a cursor-driven pay form and a
   zoom-through into the real app's take-home figure. "Eighty thousand a month? ... 57,877 ... Download Kibeti now."  ~29 s */
(() => {
  const { el, css, show, P, eo, eio, back, spring, lerp, clamp, phone, beat, grid, voPlace, words, rise, field, odometer, cursor, orbs, storeEnd } = PROMO;
  // Scenes in beats (cuts on the second beat of a bar, the backbeat): hook 0-6 | the cuts 6-14 | the form 14-22 | the reveal 22-32 | end 32-38
  const B = grid();
  const cues = []; const cue = (t, s, g = 0, p = 0) => cues.push({ t: +t.toFixed(3), s, g, p });
  const dip = (t, d = .35) => cues.push({ t: +t.toFixed(3), s: 'dip', g: 0, d });
  const C = { cream: '#F4EFE4', white: '#F7F4EC', gold: '#E9B949', green: '#26813E', deep: '#174A2D', terra: '#C9573C', ink: '#1C1B17', sage: '#A9BFA0' };
  const dot = (d, c, x, y, z = '') => el(`<div class="dot" style="width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px;left:${x}px;top:${y}px;background:${c};${z}"></div>`);
  const ws = n => [...n.querySelectorAll('.w')];

  const { W, E } = voPlace([
    [0, 0, 3, B(0)],                                   // Eighty thousand a month?
    [1, 0, 6, B(3)],                                   // That's not what lands in your account.
    [2, 0, 1, B(6.5)], [2, 2, 2, B(8)], [2, 3, 3, B(9)], [2, 4, 7, B(10)], [2, 8, 12, B(12)],   // PAYE | NSSF | SHIF | and the Housing Levy | all take their cut first.
    [3, 0, 5, B(14.5)], [3, 6, 13, B(17)],             // Type your gross pay into Kibeti, | and it works out your real take-home.
    [4, 0, 3, B(22) + .05], [4, 4, 11, B(26)],          // 57,877. | Now you know what you're really working with.
    [5, 0, 2, B(33)],                                  // Download Kibeti now.
  ], c => cues.push(c));
  // what each deduction takes from 80,000 (PAYE is the rest of the app's 22,123 gap); widths on the bar are exaggerated a little for the small ones
  const CUT = [['PAYE', 158], ['NSSF', 64], ['SHIF', 44], ['Housing Levy', 34]];
  let N = {}, ph, cur, END;
  const scene = { dur: 29, cues, cam: [] };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      // ---------- S1 hook (cream): the payslip, then the account ----------
      N.k1 = el(`<div class="center kick" style="top:260px;font-size:70px">${words('That\'s not what lands.')}</div>`);
      N.slip = el(`<div class="ui glass" style="left:150px;top:560px;width:780px;height:560px"></div>`);
      el(`<div class="abs" style="left:56px;top:48px;font-size:28px;font-weight:800;letter-spacing:5px;color:#6B776E">PAYSLIP · NOVEMBER</div>`, N.slip);
      el(`<div class="abs" style="left:56px;top:122px;font-size:36px;font-weight:700;color:#4C574F">Gross pay</div>`, N.slip);
      N.slipNum = el(`<div class="abs" style="left:40px;top:180px;white-space:nowrap"><span class="kick" style="font-size:60px;color:#6B776E;margin-right:18px;vertical-align:top;line-height:190px">KES</span></div>`, N.slip);
      N.n1 = odometer(N.slipNum, '00,000', 'big', 'font-size:190px;color:#1C1B17;letter-spacing:-4px;display:inline-flex');
      N.mo = el(`<div class="abs serif" style="left:56px;top:400px;font-size:88px;font-style:italic;color:#26813E">${words('a month?')}</div>`, N.slip);
      N.neq = el(`<div class="abs big" style="left:440px;top:930px;width:200px;text-align:center;font-size:170px;color:#C9573C">≠</div>`);
      N.acct = el(`<div class="ui glass" style="left:150px;top:1180px;width:780px;height:300px"></div>`);
      el(`<div class="abs" style="left:56px;top:46px;font-size:28px;font-weight:800;letter-spacing:5px;color:#6B776E">YOUR ACCOUNT · PAYDAY</div>`, N.acct);
      N.scr = el(`<div class="abs big" style="left:52px;top:120px;font-size:110px;color:#1C1B17">KES ??,???</div>`, N.acct);
      N.terraWipe = dot(100, C.terra, 540, 1030);
      // ---------- S2 the cuts (terracotta) ----------
      N.gp = el(`<div class="abs kick" style="left:100px;top:560px;font-size:48px;color:#F4EFE4">${words('Gross pay')}</div>`);
      const keep = 880 - CUT.reduce((a, c) => a + c[1], 0);
      N.bar = el(`<div class="abs" style="left:100px;top:640px;width:${keep}px;height:200px;border-radius:32px 0 0 32px;background:#F4EFE4;transform-origin:0 50%"></div>`);
      N.barL = el(`<div class="abs big" style="left:144px;top:692px;font-size:92px;color:#1C1B17">KES 80,000</div>`);
      let x = 980;
      N.cuts = CUT.map(([name, w], i) => {
        x -= w; const last = i === 0;
        const chunk = el(`<div class="abs" style="left:${x}px;top:640px;width:${w}px;height:200px;z-index:3;background:#F4EFE4;border-left:4px solid #C9573C;box-sizing:border-box;border-radius:${last ? '0 32px 32px 0' : '0'}"></div>`);
        const col = i % 2, row = Math.floor(i / 2);
        const chip = el(`<div class="abs" style="background:rgba(28,27,23,.82);box-shadow:0 18px 40px rgba(0,0,0,.25);left:${100 + col * 450}px;top:${960 + row * 150}px;width:430px;height:120px;border-radius:999px;display:flex;align-items:center;gap:20px;padding:0 26px;box-sizing:border-box;font-size:40px;font-weight:800;color:#F4EFE4;white-space:nowrap"><b style="width:66px;height:66px;flex:none"></b>${name}</div>`);
        return { x, w, chunk, chip, cx: 100 + col * 450 + 26 + 33, cy: 960 + row * 150 + 60 };
      });
      N.firstTxt = el(`<div class="center kick" style="top:1310px;font-size:66px;color:#F4EFE4">${words('All take their cut first.')}</div>`);
      N.q = el(`<div class="abs big" style="left:${100 + keep - 60}px;top:680px;width:120px;height:120px;margin:0;border-radius:50%;background:#E9B949;color:#1C1B17;font-size:80px;display:flex;align-items:center;justify-content:center">?</div>`);
      N.whiteWipe = dot(100, C.white, 100 + keep, 740);
      // ---------- S3 the form (white, glass, cursor) ----------
      N.orbs3 = orbs([[C.green, 520, 300, 700], [C.gold, 460, 820, 1050], [C.terra, 380, 240, 1380], [C.sage, 420, 860, 560]]);
      N.tell = el(`<div class="center kick" style="top:330px;font-size:74px">${words('Type your gross pay.')}</div>`);
      N.card = el(`<div class="ui glass" style="left:110px;top:520px;width:860px;height:720px"></div>`);
      el(`<div class="abs" style="left:54px;top:46px;font-size:46px;font-weight:800;color:#1C1B17">💼 Your pay</div>`, N.card);
      el(`<div class="flab" style="top:150px">Gross salary per month</div>`, N.card);
      N.f1 = el(`<div class="fld" style="top:196px"><span style="color:#8A948C;margin-right:14px">KES</span><span class="tx"></span><span class="caret" style="width:4px;height:52px;background:#26813E;margin-left:3px;opacity:0"></span></div>`, N.card);
      el(`<div class="flab" style="top:340px">Kibeti takes off</div>`, N.card);
      N.opts = el(`<div class="abs" style="left:50px;top:386px;white-space:nowrap">${['PAYE', 'NSSF', 'SHIF', 'Housing'].map(o => `<span class="opt">${o}</span>`).join('')}</div>`, N.card);
      N.btn = el(`<div class="abs" style="left:50px;top:540px;width:760px;height:130px;border-radius:999px;background:#26813E;color:#fff;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:800">Work out my take-home</div>`, N.card);
      ph = phone(); await ph.load('s4_onboard');
      cur = cursor();
      // ---------- S4 the reveal (deep green) ----------
      N.orbs4 = orbs([[C.green, 620, 200, 1100], [C.gold, 380, 900, 1250], ['#2E6B47', 500, 820, 700]], .7);
      N.real = el(`<div class="center serif" style="top:440px;font-size:86px;font-style:italic;color:#E9B949">${words('your real take-home')}</div>`);
      N.pane = el(`<div class="abs glass dark" style="left:110px;top:600px;width:860px;height:420px;border-radius:56px"></div>`);
      N.kes4 = el(`<div class="center kick" style="top:640px;font-size:56px;letter-spacing:6px;color:#A9BFA0">KES</div>`);
      N.box4 = el(`<div class="center" style="top:720px"></div>`);
      N.n4 = odometer(N.box4, '00,000', 'big', 'font-size:220px;color:#F4EFE4;letter-spacing:-4px');
      N.stack = el(`<div class="abs" style="left:100px;top:1090px;width:880px;height:70px;border-radius:35px;background:rgba(244,239,228,.12);overflow:hidden"></div>`);
      N.sg = el(`<div class="abs" style="left:0;top:0;height:70px;width:0;background:#7FC08F;border-radius:35px 0 0 35px"></div>`, N.stack);
      N.st = el(`<div class="abs" style="top:0;height:70px;width:0;background:#C9573C"></div>`, N.stack);
      N.stL = el(`<div class="abs" style="left:100px;top:1180px;width:880px;display:flex;justify-content:space-between;font-size:30px;font-weight:700;color:#A9BFA0"><span>Take-home · 72%</span><span style="color:#E8A08C">PAYE · NSSF · SHIF · Levy</span></div>`);
      N.know = el(`<div class="center kick" style="top:1330px;font-size:60px;line-height:1.2;color:#F4EFE4;padding:0 80px;box-sizing:border-box">${words('Now you know what you\'re really working with.')}</div>`);
      N.sparks = [[190, 600, 1], [890, 580, .8], [930, 960, .6], [140, 990, .7]].map(([x, y, s]) => el(`<svg class="spark" viewBox="0 0 60 60" style="left:${x}px;top:${y}px;width:${70 * s}px;height:${70 * s}px"><path d="M30 2 L35 25 L58 30 L35 35 L30 58 L25 35 L2 30 L25 25Z" fill="#E9B949"/></svg>`));
      N.greenWipe = dot(100, C.green, 540, 830);
      N.bloom = dot(40, C.deep, 0, 0);
      // ---------- S5 end card ----------
      END = storeEnd();

      // where the app shows "KES 57,877" (zoom-through target): the phone rests at (540, 1000) x1.3; the figure sits at 79 % x 29.5 % of the app screen
      const PX = 540, PY = 1000, PS = 1.3;
      N.zx = PX + PS * (13 + .82 * 390 - 208); N.zy = PY + PS * (13 + 44 + .295 * 800 - 435);

      // ---------- timing ----------
      N.t2 = B(6); N.t3 = B(14); N.t4 = B(22); N.t6 = B(32); N.ph = B(19) + .1; scene.dur = +(B(38) + .45).toFixed(2);
      N.bite = [W(2, 0), W(2, 2), W(2, 3), W(2, 6)].map(t => t - .05);
      N.click = [W(3, 0) - .35, W(3, 8) - .1];
      N.type = [W(3, 2), W(3, 5)];
      N.roll = [W(4, 0) - .05, E(4, 3)];
      scene.cam = [[0, 2.3, 0, -10, 1.06, -1.2], [B(3) - .1, .7, 0, 30, 1.0, 1.2], [B(4), 1.5, 0, 0, 1.05, -.6],
        [N.t2, .01, 0, 30, .97, 1.5], [N.t2 + .05, B(12) - N.t2, 0, -20, 1.04, -.8], [B(12), 1.6, 0, -50, 1.1, .8],
        [N.t3, .01, 0, 40, .95, 1.2], [N.t3 + .05, N.ph - N.t3, 0, -10, 1.04, -.8], [N.ph + .1, .6, 0, 0, 1.0, 0], [B(20), N.t4 - B(20), 0, 0, 8, 0, N.zx, N.zy],
        [N.t4, .01, 0, 0, .96, 1.4], [N.t4 + .05, N.roll[1] - N.t4, 0, -10, 1.06, -.8], [N.roll[1], .5, 0, 20, 1.1, .6], [N.roll[1] + .5, N.t6 - N.roll[1] - .5, 0, -30, 1.02, -.4],
        [N.t6, 3.7, 0, -10, 1.05, -.6]];

      // ---------- sound ----------
      cue(.12, 'whoosh_soft', -8); cue(.25, 'pop', -9);
      for (let k = 0; k < 10; k++) cue(W(0, 0) - .02 + k * .06, 'tick', -16 + k * .4); cue(E(0, 1), 'drop2', -7);
      cue(W(0, 2) - .04, 'pop2', -10); cue(W(0, 3) - .04, 'pop_hi', -8);
      cue(B(3) - .2, 'whoosh', -6); ws(N.k1).forEach((_, i) => cue(W(1, i) - .03, 'tick', -13));
      cue(W(1, 1) - .02, 'boom', -11); cue(W(1, 1), 'drop', -7);
      cue(W(1, 3) - .1, 'whoosh_up', -7, .2); for (let k = 0; k < 10; k++) cue(W(1, 3) + .1 + k * .1, 'key', -16, .2);
      cue(N.t2 - .4, 'whoosh', -4); cue(N.t2 - .03, 'whoosh_up_rev', -9); dip(N.t2 - .3, .3); cue(N.t2, 'boom', -13);
      cue(N.t2 + .1, 'swish', -8, -.4);
      N.bite.forEach((t, i) => { cue(t - .12, 'whoosh_low', -8, (i % 2 ? .3 : -.3)); cue(t, ['pop', 'pop2', 'pop_q2', 'pop'][i], -6, (i % 2 ? .3 : -.3)); cue(t + .32, ['drop', 'drop2', 'drop3', 'drop'][i], -7, (i % 2 ? .3 : -.3)); });
      ws(N.firstTxt).forEach((_, i) => cue(W(2, 8 + i) - .03, 'tick', -13));
      cue(W(2, 12) + .02, 'boom', -9); cue(W(2, 12) - .08, 'pop_hi', -6);
      cue(N.t3 - .45, 'whoosh_up', -5); cue(N.t3, 'whoosh_big_rev', -8); dip(N.t3 - .5, .45); cue(N.t3 + .02, 'boom', -12);
      ws(N.tell).forEach((_, i) => cue(W(3, i) - .04, 'pop2', -12));
      N.click.forEach((t, i) => cue(t, 'click', -2, [-.1, .1][i]));
      for (let k = 0; k < 6; k++) cue(N.type[0] + (N.type[1] - N.type[0]) * k / 5, 'key', -9);
      [0, 1, 2, 3].forEach(i => cue(N.click[1] + .25 + i * .13, 'tick', -10, -.4 + i * .27)); cue(W(3, 11), 'ding', -5);
      cue(N.ph + .1, 'whoosh', -5, .3); cue(B(20) - .05, 'whoosh_up', -5); cue(N.t4, 'whoosh_big_rev', -7); dip(B(20) + .2, .5); cue(N.t4 - .02, 'boom', -10);
      for (let k = 0; k < 18; k++) cue(N.roll[0] + k * (N.roll[1] - N.roll[0]) / 18, 'tick', -17 + k * .3);
      cue(N.roll[1] + .02, 'chaching', -4); cue(N.roll[1] + .05, 'boom', -11);
      ws(N.know).forEach((_, i) => i % 2 || cue(W(4, 4 + i) - .03, 'tick', -14));
      cue(N.t6 - .4, 'whoosh_up', -5); dip(N.t6 - .4, .3);
      END.cues(cue, N.t6);
      ph.place(PX, PY, PS); await ph.frame(9.6);
    },

    render: async t => {
      const b = beat(t);
      field(t < N.t2 ? C.cream : t < N.t3 ? C.terra : t < N.t4 ? C.white : t < N.t6 ? C.deep : C.green, t < N.t2 || (t >= N.t3 && t < N.t4));

      // ===== S1 hook =====
      const s1 = t < N.t2;
      [N.k1, N.slip, N.neq, N.acct, N.terraWipe].forEach(n => show(n, s1));
      if (s1) {
        const ks = spring(P(t, .02, .8)), up = eio(P(t, B(3) - .15, .7));
        N.slip.style.transform = `translateY(${(1 - ks) * 700 - up * 120}px) rotate(${(1 - ks) * 8 + up * -2 + Math.sin(t * .9) * .4}deg) scale(${lerp(.9, 1, ks) * (1 - up * .2)})`;
        N.n1.set(80000 * eio(P(t, W(0, 0) - .05, E(0, 1) - W(0, 0) + .1)));
        ws(N.mo).forEach((n, i) => rise(n, t, W(0, 2 + i) - .08, .4));
        ws(N.k1).forEach((n, i) => { rise(n, t, W(1, i) - .08, .4); n.style.color = i === 1 ? C.terra : ''; });
        const kq = back(P(t, W(1, 1) - .05, .45), 2.4); N.neq.style.opacity = clamp(kq * 3); N.neq.style.transform = `scale(${kq}) rotate(${(1 - kq) * -40 + Math.sin(t * 3) * 3}deg)`;
        const ka = spring(P(t, W(1, 3) - .1, .8)); N.acct.style.opacity = clamp(ka * 3);
        N.acct.style.transform = `translateY(${(1 - ka) * 500}px) rotate(${(1 - ka) * -6 + Math.sin(t * .8 + 1) * .4}deg)`;
        const f = Math.floor(t * 16), r = k => ((f * 7919 + k * 104729) % 10);
        N.scr.textContent = t < W(1, 3) ? 'KES ??,???' : `KES ${r(1)}${r(2)},${r(3)}${r(4)}${r(5)}`;
        const ko = eio(P(t, N.t2 - .45, .42)); [N.k1].forEach(n => n.style.transform = `translateY(${-ko * 900}px) rotate(${-ko * 10}deg)`);
        const kw = eio(P(t, N.t2 - .45, .45)); N.terraWipe.style.transform = `scale(${kw * 45})`; N.terraWipe.style.opacity = kw > 0 ? 1 : 0;
      }

      // ===== S2 the cuts =====
      const s2 = t >= N.t2 && t < N.t3 + .05;
      [N.gp, N.bar, N.barL, N.firstTxt, N.q, N.whiteWipe, ...N.cuts.map(c => c.chunk), ...N.cuts.map(c => c.chip)].forEach(n => show(n, s2));
      if (s2) {
        ws(N.gp).forEach((n, i) => rise(n, t, N.t2 + .05 + i * .08, .4));
        const kb = eio(P(t, N.t2, .5)), shake = t > W(2, 8) && t < E(2, 12) ? Math.sin(t * 60) * 3 * (1 - P(t, W(2, 8), 1.4)) : 0;
        N.bar.style.transform = `scaleX(${kb}) translateX(${shake}px)`; N.barL.style.opacity = P(t, N.t2 + .3, .3); N.barL.style.transform = `translateX(${shake}px)`;
        N.cuts.forEach((c, i) => {
          const tb = N.bite[i], kc = P(t, tb + .05, .55), e = eio(kc), appear = P(t, N.t2 + .15 + (3 - i) * .06, .3);
          // the chunk is bitten off the bar and flies into its chip, becoming the chip's dot
          const x0 = c.x, y0 = 640, x1 = c.cx - 33, y1 = c.cy - 33;
          css(c.chunk, { left: lerp(x0, x1, e) + shake + 'px', top: lerp(y0, y1, e) - Math.sin(Math.PI * e) * 160 + 'px', width: lerp(c.w, 66, e) + 'px', height: lerp(200, 66, e) + 'px',
            borderRadius: e > 0 ? lerp(0, 33, e) + 'px' : (i === 0 ? '0 32px 32px 0' : '0'), background: t > tb ? C.gold : C.cream, borderLeftWidth: e > 0 ? '0' : '4px' });
          c.chunk.style.transform = `scaleX(${i === 0 ? 1 : 1}) rotate(${Math.sin(Math.PI * e) * 30}deg)`; c.chunk.style.opacity = t < N.t2 + .15 ? 0 : appear;
          const kp = back(P(t, tb - .05, .45), 1.8), jig = t > W(2, 8 + i) ? Math.sin((t - W(2, 8 + i)) * 18) * 6 * (1 - P(t, W(2, 8 + i), .6)) : 0;
          c.chip.style.opacity = clamp(kp * 3); c.chip.style.transform = `translateY(${(1 - kp) * -220 + jig}px) rotate(${(1 - kp) * (i % 2 ? 8 : -8)}deg)`;
        });
        ws(N.firstTxt).forEach((n, i) => rise(n, t, W(2, 8 + i) - .08, .35));
        const kq = back(P(t, W(2, 12) - .1, .45), 2.6); N.q.style.opacity = clamp(kq * 3); N.q.style.transform = `scale(${kq * (1 + b * .12)}) rotate(${(1 - kq) * 90}deg)`;
        const kw = eio(P(t, N.t3 - .38, .38)); N.whiteWipe.style.transform = `scale(${kw * 50})`; N.whiteWipe.style.opacity = kw > 0 ? 1 : 0;
      }

      // ===== S3 the form =====
      const s3 = t >= N.t3 && t < N.t4 + .02, cardOut = N.ph + .05;
      [N.tell, N.card].forEach(n => show(n, s3 && t < cardOut + .7));
      N.orbs3.drift(t, s3 && t < cardOut + .9); N.orbs4.drift(t, t >= N.t4 && t < N.t6 + .02); show(cur, s3 && t < cardOut + .3);
      if (s3) {
        ws(N.tell).forEach((n, i) => rise(n, t, W(3, i) - .08, .4, cardOut));
        const kc = spring(P(t, N.t3, .8)), out = eio(P(t, cardOut, .55));
        N.card.style.transform = `translateY(${(1 - kc) * 500 + out * 120}px) scale(${lerp(.86, 1, kc) * (1 - out * .7)}) rotate(${(1 - kc) * 4 + Math.sin(t * .8) * .4}deg)`;
        N.card.style.opacity = 1 - P(t, cardOut + .3, .3);
        const [a, b2] = N.type, k = clamp((t - a) / (b2 - a)), txt = '80,000';
        N.f1.querySelector('.tx').textContent = txt.slice(0, Math.round(k * txt.length));
        N.f1.querySelector('.caret').style.opacity = t > a - .3 && t < b2 + .5 && Math.sin(t * 14) > -.3 ? 1 : 0; N.f1.classList.toggle('on', t > N.click[0] && t < N.click[1]);
        [...N.opts.children].forEach((o, i) => o.classList.toggle('on', t > N.click[1] + .25 + i * .13));
        const kb = P(t, N.click[1], .35); N.btn.style.transform = `scale(${1 - .06 * Math.sin(Math.PI * kb)})`;
        N.btn.innerHTML = t > W(3, 11) ? '✓&nbsp; KES 57,877 a month' : t > N.click[1] + .1 ? 'Working it out…' : 'Work out my take-home';
        N.btn.style.background = t > W(3, 11) ? '#174A2D' : '#26813E';
        const X = 110, Y = 520;
        cur.go(t, [[N.t3, 1000, 1800], [N.t3 + .5, 1000, 1800], [N.click[0] - .1, X + 460, Y + 250], [N.type[1] + .2, X + 500, Y + 300], [N.click[1] - .2, X + 560, Y + 610], [N.click[1] + .5, X + 600, Y + 640], [cardOut + .3, 1150, 1500]], N.click);
      }
      // the real app result rises, then the camera dives into "KES 57,877"
      const sp = t > N.ph - .05 && t < N.t4 + .02; show(ph.n, sp);
      const kbl = P(t, B(20) + .3, N.t4 - B(20) - .32); show(N.bloom, sp && kbl > 0); css(N.bloom, { left: N.zx + 'px', top: N.zy + 'px' }); N.bloom.style.transform = `scale(${Math.pow(eio(kbl), 1.5) * 12})`;
      if (sp) { const k = spring(P(t, N.ph, .9)); ph.place(540, lerp(2500, 1000, k), 1.3, lerp(12, 0, k) * (1 - P(t, B(20), .3))); ph.tap(0, 0, 0); }

      // ===== S4 the reveal =====
      const s4 = t >= N.t4 && t < N.t6 + .05;
      [N.real, N.pane, N.kes4, N.box4, N.stack, N.stL, N.know, N.greenWipe, ...N.sparks].forEach(n => show(n, s4));
      if (s4) {
        ws(N.real).forEach((n, i) => rise(n, t, N.t4 + .15 + i * .1, .45));
        const kn = spring(P(t, N.t4, .7));
        [N.pane, N.kes4, N.box4].forEach(n => { n.style.opacity = clamp(kn * 2); n.style.transform = `translateY(${(1 - kn) * 120}px) scale(${lerp(1.3, 1, kn) * (1 + b * .015)})`; });
        const [r0, r1] = N.roll; N.n4.set(57877 * eo(P(t, r0, r1 - r0)));
        const land = P(t, r1, .5); N.box4.style.transform += ` scale(${1 + .1 * Math.sin(Math.PI * land) * (1 - land)})`; N.n4.style.color = t > r1 ? C.gold : C.cream;
        N.sparks.forEach((s, i) => { const k = P(t, r1 + i * .06, .8); show(s, s4 && k > 0 && k < 1); s.style.transform = `scale(${Math.sin(Math.PI * k) * 1.4}) rotate(${k * 120}deg)`; });
        const kg = eio(P(t, r1 - .2, .7)), kt = eio(P(t, r1 + .2, .5));
        N.sg.style.width = kg * 636 + 'px'; N.st.style.left = 636 + 'px'; N.st.style.width = kt * 244 + 'px';
        N.stack.style.opacity = P(t, r0, .4); N.stL.style.opacity = P(t, r1 + .3, .4); N.stL.style.transform = `translateY(${(1 - eo(P(t, r1 + .3, .4))) * 20}px)`;
        ws(N.know).forEach((n, i) => rise(n, t, W(4, 4 + i) - .08, .35));
        const kw = eio(P(t, N.t6 - .45, .45)); N.greenWipe.style.transform = `scale(${kw * 50})`; N.greenWipe.style.opacity = kw > 0 ? 1 : 0;
      }

      // ===== S5 end card =====
      END.render(t, N.t6);
      return true;
    },
  }));
})();
