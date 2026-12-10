/* Promo 02: Take-home pay. "Eighty thousand a month? ... 57,877." Vertical, ~26 s, camera always moving. */
(() => {
  const { el, css, show, P, eo, eio, back, spring, pop, lerp, clamp, phone, money, beat, snap, vo, timemap, words, rise, float, label, endCard } = PROMO;
  const VS = [0.4, 2.3, 4.7, 11.0, 15.6, 22.0];
  const { W, E } = vo(VS);
  const cues = []; const cue = (t, s, g = 0) => cues.push({ t: +t.toFixed(3), s, g });
  // what each deduction takes from KES 80,000 (approximate split of the app's 22,123 gap, used only for bar widths)
  const CUT = [['PAYE', 14067], ['NSSF', 4320], ['SHIF', 2200], ['Housing Levy', 1200]];
  const gap = 80000 - 57877, sum = CUT.reduce((a, c) => a + c[1], 0); CUT.forEach(c => c[1] *= gap / sum);

  let N = {}, ph, st, endc, T0, T, wipeT;
  const scene = { dur: 25.8, cues, cam: [] };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      N.label = label('TAKE-HOME PAY');
      // 1 hook: the salary everyone quotes
      N.num = el(`<div class="center big" style="top:780px;font-size:128px">KES 0</div>`);
      N.mo = el(`<div class="center serif" style="top:950px;font-size:96px;color:var(--g);font-style:italic">${words('a month?')}</div>`);
      // 2 what actually lands: an account card with a scrambled amount
      N.acct = el(`<div class="card" style="left:150px;top:1100px;width:780px;height:300px;padding:44px 50px">
        <div style="font-weight:800;font-size:30px;letter-spacing:3px;color:#7A8A7E">YOUR ACCOUNT · PAYDAY</div>
        <div class="big" style="font-size:96px;margin-top:30px;color:var(--ink)"><span id="scr">KES ??,???</span></div></div>`);
      N.neq = el(`<div class="abs big" style="left:470px;top:960px;width:140px;text-align:center;font-size:140px;color:var(--terra)">≠</div>`);
      // 3 the bar and its four bites
      N.barT = el(`<div class="abs kick" style="left:100px;top:760px;font-size:44px;color:#5B6B60">Gross pay</div>`);
      N.bar = el(`<div class="abs" style="left:100px;top:830px;width:880px;height:190px;border-radius:30px;background:var(--g);overflow:hidden"></div>`);
      N.barL = el(`<div class="abs big" style="left:140px;top:878px;font-size:86px;color:#fff">KES 80,000</div>`);
      N.bites = []; let x = 980;
      CUT.forEach(([name, v], i) => {
        const w = 880 * v / 80000; x -= w;
        N.bites.push({ x, w, seg: el(`<div class="abs" style="left:${x}px;top:830px;width:${w}px;height:190px;background:var(--terra);border-left:4px solid var(--cream)"></div>`),
          tag: el(`<div class="chip" style="left:0;top:0">${name}</div>`) });
      });
      N.left = el(`<div class="abs kick" style="left:100px;top:1060px;font-size:52px;color:var(--gd)">What's left?</div>`);
      // 4 the phone does the maths
      ph = phone(); await ph.load('s4_onboard');
      N.cap1 = el(`<div class="center kick" style="top:300px;font-size:72px">${words('Gross pay in.')}</div>`);
      N.cap2 = el(`<div class="center kick" style="top:395px;font-size:72px;color:var(--g)">${words('Real pay out.')}</div>`);
      N.ring = el(`<div class="abs" style="border:6px solid var(--gold);border-radius:22px;box-sizing:border-box"></div>`);
      // 5 the reveal
      N.rv = el(`<div class="center" style="top:700px"><span style="position:relative;display:inline-block;padding:0 30px">
        <i class="marker" style="left:0;top:40px;width:100%;height:140px"></i><span class="big" id="rvn" style="font-size:128px">KES 80,000</span></span></div>`);
      N.rvs = el(`<div class="center serif" style="top:920px;font-size:84px;color:var(--g);font-style:italic">your real take-home</div>`);
      N.ticks = CUT.map(([n]) => el(`<div class="chip on" style="font-size:30px;padding:12px 24px 12px 12px"><b style="width:40px;height:40px;font-size:22px">✓</b>${n}</div>`));
      N.work = el(`<div class="center kick" style="top:1330px;font-size:52px;color:var(--ink)">${words("Now you know what you're working with.")}</div>`);
      N.sparks = [[160, 640, 1], [880, 620, .8], [930, 900, .6], [120, 960, .7]].map(([x, y, s]) => el(`<svg class="spark" viewBox="0 0 60 60" style="left:${x}px;top:${y}px;width:${60 * s}px;height:${60 * s}px"><path d="M30 2 L35 25 L58 30 L35 35 L30 58 L25 35 L2 30 L25 25Z" fill="#E9B949"/></svg>`));
      endc = endCard();

      // recording time <- video time, keyed to the voice ("Type your gross pay ... works out ... take-home")
      const tap = l => ph.events().find(e => e.k === 'tap' && e.label === l).t;
      st = timemap([[10.6, 3.8], [W(3, 2) - .1, tap('#kj-qw-hs') - .02], [W(3, 5), 5.5], [W(3, 5) + .15, tap('#kj-qw-hh') - .02], [W(3, 8) - .35, 7.45],
                    [W(3, 8) - .05, tap('#kj-qw-go')], [W(3, 11), 9.35], [15.7, 9.6]]);
      N.taps = ph.events().filter(e => e.k === 'tap' && e.t > 4 && e.t < 9).map(e => ({ ...e, T: st.inv(e.t) }));
      N.types = ph.events().filter(e => e.k === 'type' && e.t > 4 && e.t < 8).map(e => ({ T0: st.inv(e.t), T1: st.inv(ph.events().find(x => x.k === 'typed' && x.t > e.t).t), n: e.n }));

      // timing anchors (snapped to the music where there is room)
      wipeT = snap(21.3, .35); T0 = wipeT; T = wipeT + .45;
      N.biteT = [W(2, 0), W(2, 2), W(2, 3), W(2, 6)].map(t => t - .05);
      N.revT = W(4, 0) - .05;
      // camera: [start, dur, x, y, scale, rot]
      const rowY = 900;   // where the take-home row sits on screen (phone at 540,1080 x1.2; row ~236 px into the app)
      scene.cam = [[0, 2.2, 0, -20, 1.07, -1.2], [snap(2.2), .8, 0, -100, .95, 1.4], [snap(4.6), .9, 0, 20, .97, -.8], [5.6, 4.8, -10, 0, 1.04, .6],
        [snap(10.5), .9, 0, -30, 1.0, 1.5], [11.6, 2.6, 0, -40, 1.08, -1], [snap(14.0), .9, 0, (960 - rowY) * 1.55, 1.55, 0],
        [snap(N.revT - .25, .2), .5, 0, 40, 1.08, -1.5], [16.2, 4.8, 0, 0, .97, 1], [T0, 1.0, 0, 0, 1.0, 0], [T + .6, 3.5, 0, -10, 1.04, -.6]];

      // sound
      VS.forEach((t, i) => cue(t, 'vo' + i, 0));
      cue(.3, 'whoosh_soft', -6);
      for (let k = 0; k < 9; k++) cue(.45 + k * .09, 'tick', -13 + k * .5);
      cue(1.3, 'pop_hi', -3); cue(W(0, 2) - .05, 'pop', -6);
      cue(2.2, 'whoosh', -6); cue(W(1, 0) + .1, 'pop', -6); cue(W(1, 5), 'thud', -5);
      cue(4.55, 'whoosh_up', -5);
      N.biteT.forEach((t, i) => { cue(t, 'pop', -5); cue(t + .18, 'thud', -9 - i); });
      cue(W(2, 9), 'marker', -8);
      cue(10.5, 'whoosh', -5); cue(10.75, 'whoosh_up', -5);
      N.taps.forEach(e => cue(e.T, 'tap', -3));
      N.types.forEach(e => { for (let k = 0; k < e.n; k++) cue(e.T0 + (e.T1 - e.T0) * k / Math.max(1, e.n - 1), 'key', -10); });
      cue(W(3, 2), 'pop', -8); cue(W(3, 11), 'pop_hi', -7);
      cue(snap(14.0) + .1, 'whoosh_soft', -7); cue(14.5, 'marker', -8);
      cue(N.revT - .3, 'whoosh_big', -6); for (let k = 0; k < 10; k++) cue(N.revT + k * .08, 'tick', -12 + k * .4); cue(N.revT + .85, 'chaching', -2);
      N.ticks.forEach((_, i) => cue(W(4, 2) - .2 + i * .14, 'note' + i, -8));
      endc.cues(cue, T0, T);
      await ph.frame(3.8);
    },
    render: async t => {
      const b = beat(t);
      N.label.style.opacity = P(t, .1, .5) * (1 - P(t, T0 - .1, .3));
      N.label.style.transform = `translateX(-50%) scale(${1 + b * .04})`;
      // 1 hook
      const out1 = eio(P(t, 2.15, .45));
      show(N.num, t < 4.8);
      const kc = eo(P(t, .4, .95)); N.num.textContent = money(80000 * kc);
      N.num.style.opacity = P(t, .35, .15);
      const ns = lerp(1, .62, out1);
      N.num.style.transform = `translateY(${(1 - eo(P(t, .35, .4))) * 60 - out1 * 320}px) scale(${ns * (1 + .06 * Math.sin(Math.PI * P(t, 1.3, .35)))})`;
      N.num.style.color = t > W(1, 5) ? 'var(--terra)' : '';
      N.num.style.textDecoration = t > W(1, 5) + .1 ? 'line-through' : 'none';
      [...N.mo.querySelectorAll('.w')].forEach((n, i) => rise(n, t, W(0, 2 + i) - .1, .45, 2.15)); show(N.mo, t < 2.8);
      // 2 account card with scrambling digits
      const kin2 = spring(P(t, W(1, 0), .8)), out2 = eio(P(t, 4.45, .4));
      show(N.acct, t > 2.2 && t < 5); show(N.neq, t > 2.2 && t < 5);
      N.acct.style.transform = `translateY(${(1 - kin2) * 700 + out2 * 900}px) rotate(${(1 - kin2) * 6 + Math.sin(t * 1.4) * .8}deg)`;
      const scr = N.acct.querySelector('#scr'); const r = n => Math.floor((Math.sin(t * 37 + n * 13) * .5 + .5) * 10);
      scr.textContent = t > W(1, 2) ? `KES ${r(1)}${r(2)},${r(3)}${r(4)}${r(5)}` : 'KES ??,???';
      scr.style.color = t > W(1, 2) ? 'var(--terra)' : '';
      const kq = back(P(t, W(1, 5), .45), 2.5); N.neq.style.transform = `scale(${kq * (1 - out2)}) rotate(${(1 - kq) * -40}deg)`;
      // 3 the bar loses four bites
      const kb = eo(P(t, 4.6, .6)), out3 = eio(P(t, 10.4, .5));
      [N.bar, N.barL, N.barT, N.left].forEach(n => show(n, t > 4.5 && t < 11));
      N.bar.style.transform = `scaleX(${kb})`; N.bar.style.transformOrigin = '0 50%';
      [N.bar, N.barL, N.barT, N.left].forEach(n => n.style.marginTop = -out3 * 1200 + 'px');
      N.barT.style.opacity = N.barL.style.opacity = P(t, 4.8, .3);
      N.bites.forEach((bt, i) => {
        const k = P(t, N.biteT[i], .6), on = t > 4.5 && t < 11;
        show(bt.seg, on && kb > .99); show(bt.tag, on && t > N.biteT[i] - .1);
        // the segment flushes red when its name is said, then flies off the end of the bar
        bt.seg.style.opacity = k > 0 ? 1 : 0;
        bt.seg.style.transform = `translate(${eio(P(t, N.biteT[i] + .25, .55)) * 320}px, ${eio(P(t, N.biteT[i] + .25, .55)) * (120 + i * 60) - out3 * 1200}px) rotate(${eio(P(t, N.biteT[i] + .25, .55)) * (25 + i * 10)}deg)`;
        bt.seg.style.opacity = k > 0 ? 1 - P(t, N.biteT[i] + .6, .3) : 0;
        const kt = back(P(t, N.biteT[i] - .1, .5), 2);
        css(bt.tag, { left: Math.min(860, bt.x + bt.w / 2) - 90 + 'px', top: 640 - i * 0 + 'px' });
        bt.tag.style.left = [580, 430, 260, 100][i] + 'px'; bt.tag.style.top = (1180 + [0, 110, 0, 110][i]) + 'px';
        bt.tag.classList.add('hot');
        bt.tag.style.background = 'var(--terra)'; bt.tag.style.color = '#fff';
        bt.tag.style.opacity = clamp(kt * 2);
        bt.tag.style.transform = `scale(${kt}) translateY(${-out3 * 1200}px) ${float(t, i, 6)}`;
      });
      // the bar's right edge follows the bites
      let gone = 0; N.bites.forEach((bt, i) => { if (t > N.biteT[i] + .25) gone += bt.w * eio(P(t, N.biteT[i] + .25, .4)); });
      N.bar.style.width = (880 - gone) + 'px';
      const kl = back(P(t, W(2, 9), .5), 2); N.left.style.opacity = clamp(kl * 2); N.left.style.transform = `scale(${kl})`; N.left.style.transformOrigin = '0 50%';
      // 4 phone
      const kin = spring(P(t, 10.55, 1.0)), outp = eio(P(t, N.revT - .3, .6));
      show(ph.n, t > 10.4 && t < N.revT + .4);
      ph.place(540 - outp * 900, lerp(2600, 1080, kin) + outp * 300, lerp(1.4, 1.2, kin), lerp(6, 0, kin) - outp * 25 + Math.sin(t * .9) * .8);
      if (t > 10.4 && t < N.revT + .4) await ph.frame(st(t));
      let tk = 0, tx = 0, ty = 0; for (const e of N.taps) { const k = (t - e.T) / .5; if (k >= 0 && k < 1) { tk = k; tx = e.x; ty = e.y; } }
      ph.tap(tk, tx, ty);
      show(N.cap1, t > 10.8 && t < N.revT); show(N.cap2, t > 10.8 && t < N.revT);
      [...N.cap1.querySelectorAll('.w')].forEach((n, i) => rise(n, t, W(3, 0) + i * .12, .45, N.revT - .4));
      [...N.cap2.querySelectorAll('.w')].forEach((n, i) => rise(n, t, W(3, 11) - .1 + i * .12, .45, N.revT - .4));
      // gold ring around the take-home row on the phone
      const kr = P(t, 14.3, .5); show(N.ring, kr > 0 && t < N.revT);
      css(N.ring, { left: (540 - 195 * 1.2) + 'px', top: (1080 - 435 * 1.2 + (13 + 44 + 212) * 1.2) + 'px', width: 390 * 1.2 + 'px', height: 60 * 1.2 + 'px' });
      N.ring.style.opacity = clamp(kr * 2) * (1 - P(t, N.revT - .3, .3)); N.ring.style.transform = `scale(${lerp(1.3, 1, eo(kr))})`;
      // 5 reveal: counts down from 80,000 to 57,877
      const kv = P(t, N.revT, .9), rv = N.rv.querySelector('#rvn');
      show(N.rv, t > N.revT - .1 && t < T0 + .8); show(N.rvs, t > N.revT && t < T0 + .8);
      rv.textContent = money(lerp(80000, 57877, eo(kv)));
      rv.style.color = kv >= 1 ? 'var(--gd)' : 'var(--ink)';
      const land = P(t, N.revT + .85, .5);
      N.rv.style.transform = `scale(${back(P(t, N.revT - .1, .5), 1.8) * (1 + .1 * Math.sin(Math.PI * land) * (1 - land)) * (1 + b * .03)})`;
      N.rv.querySelector('.marker').style.transform = `scaleX(${eio(P(t, N.revT + .85, .4))})`;
      pop(N.rvs, t, N.revT + .6, .5);
      N.ticks.forEach((c, i) => { show(c, t > W(4, 2) - .3 && t < T0 + .8); pop(c, t, W(4, 2) - .2 + i * .14, .45);
        c.style.left = [70, 270, 470, 670][i] + 'px'; c.style.top = 1120 + 'px'; c.style.transform += ' ' + float(t, i + 3, 5); });
      [...N.work.querySelectorAll('.w')].forEach((n, i) => rise(n, t, W(4, 2) + i * .13, .45)); show(N.work, t > W(4, 2) - .2 && t < T0 + .8);
      N.sparks.forEach((s, i) => { const k = P(t, N.revT + .85 + i * .07, .7); show(s, k > 0 && k < 1); s.style.opacity = Math.sin(Math.PI * k); s.style.transform = `scale(${.3 + back(k) * .9}) rotate(${k * 120}deg)`; });
      // 6 end card, the green wipe growing from the take-home number
      endc.render(t, T0, T, 540, 790);
      return true;
    },
  }));
})();
