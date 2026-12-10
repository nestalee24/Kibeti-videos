/* Promo 03: Paste an M-Pesa SMS. "Your M-Pesa messages already know where your money went." Vertical, ~24 s. */
(() => {
  const { el, css, show, P, eo, eio, back, spring, pop, lerp, clamp, phone, beat, snap, vo, timemap, words, rise, float, label, endCard } = PROMO;
  const VS = [0.4, 4.0, 5.9, 11.4, 15.6, 20.6];
  const { W, E } = vo(VS);
  const cues = []; const cue = (t, s, g = 0) => cues.push({ t: +t.toFixed(3), s, g });
  // the three messages pasted in the app recording
  const SMS = [
    ['SJK4T7X22M Confirmed.', 'Ksh1,250.00', 'paid to', 'NAIVAS SUPERMARKET', 'on 1/12/26 at 8:05 AM.'],
    ['SJK5B2LP9O Confirmed.', 'Ksh350.00', 'sent to', 'MAMA OKOTH KIBANDA', 'on 1/12/26 at 10:40 AM.'],
    ['SJK6C8RWIF Confirmed.', 'Ksh2,000.00', 'sent to', 'KPLC PREPAID', 'on 1/12/26 at 11:15 AM.']];
  const bubble = (m, top) => el(`<div class="bubble" style="left:160px;top:${top}px"><div class="who">M-PESA</div>${m[0]} <span class="hl a">${m[1]}</span> ${m[2]} <span class="hl b">${m[3]}</span> <span class="hl c">${m[4]}</span></div>`);

  let N = {}, ph, st1, st2, endc, T0, T;
  const scene = { dur: 24.2, cues, cam: [] };
  PROMO.scene(Object.assign(scene, {
    init: async () => {
      N.label = label('M-PESA SMS');
      // 1 hook: messages arrive like a chat
      N.h = el(`<div class="center kick" style="top:250px;font-size:74px;line-height:1.1">${words('Your M-Pesa messages')}<br>${words('already know.', '', 'color:var(--g)')}</div>`);
      N.b = SMS.map((m, i) => bubble(m, 640 + i * 330));
      // 2 "why type it again?": an input being typed, then crossed out
      N.q = el(`<div class="center kick" style="top:520px;font-size:84px;line-height:1.1">${words('Why type it')}<br>${words('all again?', '', 'color:var(--terra)')}</div>`);
      N.inp = el(`<div class="card" style="left:140px;top:820px;width:800px;height:150px;padding:0 44px;display:flex;align-items:center;font-size:54px;font-weight:700;color:var(--ink)"><span id="typed"></span><span id="caret" style="width:4px;height:60px;background:var(--g);margin-left:4px"></span></div>`);
      N.keys = el(`<div class="abs" style="left:110px;top:1060px;width:860px;height:420px"></div>`);
      'QWERTYUIOP|ASDFGHJKL|ZXCVBNM'.split('|').forEach((row, r) => [...row].forEach((c, i) =>
        el(`<div class="abs" data-k="${c}" style="left:${i * 86 + r * 43}px;top:${r * 130}px;width:74px;height:110px;border-radius:18px;background:#fff;box-shadow:0 6px 0 #DCD3C2;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:40px;color:#5B6B60">${c}</div>`, N.keys)));
      N.x = el(`<svg class="abs" viewBox="0 0 200 200" style="left:340px;top:700px;width:400px;height:400px"><path d="M30 30 L170 170 M170 30 L30 170" stroke="#C9573C" stroke-width="26" stroke-linecap="round" fill="none" pathLength="1" stroke-dasharray="1" /></svg>`);
      // 3 phone: copy, tap +, Paste M-Pesa SMS
      ph = phone(); await ph.load('s5_fab_sms');
      N.chips = ['Copy SMS', 'Tap +', 'Paste'].map((s, i) => el(`<div class="chip"><b>${i + 1}</b>${s}</div>`));
      // 4 Kibeti reads it: amount, who, when
      N.big = bubble(SMS[0], 380); css(N.big, { left: '110px', width: '860px', fontSize: '44px', padding: '40px 44px' });
      N.rows = [['Amount', 'KES 1,250'], ['Paid to', 'Naivas Supermarket'], ['When', '1 Dec · 8:05 AM']].map(([k, v], i) =>
        el(`<div class="card" style="left:110px;top:${930 + i * 170}px;width:860px;height:140px;padding:0 44px;display:flex;align-items:center;justify-content:space-between">
          <span style="font-size:36px;font-weight:700;color:#7A8A7E">${k}</span><span class="big" style="font-size:52px">${v}</span></div>`));
      N.ghost = [0, 1, 2].map(i => el(`<div class="abs" style="height:70px;border-radius:14px;opacity:.85"></div>`));
      // 5 sort and save, logged
      N.stamp = el(`<div class="abs" style="left:240px;top:820px;width:600px;height:230px;border-radius:40px;background:var(--g);color:#fff;display:flex;align-items:center;justify-content:center;gap:26px;font-family:'Archivo Black';font-size:96px;box-shadow:0 26px 60px rgba(23,74,45,.4)"><span style="font-size:80px">✓</span>Logged</div>`);
      N.n3 = el(`<div class="center kick" style="top:1080px;font-size:54px;color:var(--gd)">3 entries · 0 typing</div>`);
      endc = endCard();

      const ev = ph.events(), tapAt = (l, after = 0) => ev.find(e => e.k === 'tap' && e.label === l && e.t > after).t;
      st1 = timemap([[5.7, .4], [W(2, 4) - .2, 1.6], [W(2, 5) - .05, tapAt('#k2-fab') - .02], [W(2, 7) - .55, 4.2], [W(2, 7) - .05, tapAt('Paste M-Pesa SMS') - .02],
                     [W(2, 9) + .3, 8.4], [10.6, tapAt('#smsImportText') - .02], [11.2, 11.6]]);
      st2 = timemap([[15.2, 12.75], [W(4, 1) - .05, tapAt('🏠 Personal') - .02], [W(4, 3) + .1, 17.2], [W(4, 3) + .5, tapAt('🏠 Personal', 18) - .02],
                     [W(4, 5) - .05, tapAt('Save 3 entries') - .02], [W(4, 6) + .1, 22.3], [20.5, 22.6]]);
      N.taps = [...ev.filter(e => e.k === 'tap' && e.t < 11.5).map(e => ({ ...e, T: st1.inv(e.t) })), ...ev.filter(e => e.k === 'tap' && e.t > 12.7).map(e => ({ ...e, T: st2.inv(e.t) }))].filter(e => e.T != null);

      T0 = snap(19.85, .35); T = T0 + .45;
      N.rd = [W(3, 3), W(3, 4), W(3, 8)].map(t => t - .1);       // amount / who / when
      scene.cam = [[0, 3.6, 0, -150, 1.04, -1.2], [snap(3.75), .7, 0, 0, .98, 1.2], [4.6, 1.2, 0, -30, 1.05, -.6],
        [snap(5.7), .9, 0, -20, 1.0, 1], [6.8, 4.2, 0, -30, 1.07, -.8],
        [snap(11.2), .8, 0, 30, .97, -1.4], [12.2, 3, 0, -20, 1.04, .8],
        [snap(15.2), .8, 0, -20, 1.0, 1.2], [16.2, 2.6, 0, -60, 1.07, -.6], [W(4, 6) - .25, .45, 0, 0, 1.02, 0], [T0, 1.0, 0, 0, 1.0, 0], [T + .6, 3.2, 0, -10, 1.04, -.5]];

      // sound
      VS.forEach((t, i) => cue(t, 'vo' + i, 0));
      cue(.3, 'whoosh_soft', -6);
      [.55, 1.35, 2.15].forEach((t, i) => cue(t, i ? 'pop' : 'pop_hi', -5));
      cue(W(0, 4), 'marker', -9);
      cue(3.7, 'whoosh', -6); cue(W(1, 0) - .1, 'pop', -7);
      for (let k = 0; k < 9; k++) cue(4.25 + k * .085, 'key', -9);
      cue(W(1, 5), 'thud', -5); cue(W(1, 5) + .05, 'marker', -6);
      cue(5.6, 'whoosh', -5); cue(5.85, 'whoosh_up', -5);
      N.chips.forEach((c, i) => cue([W(2, 0), W(2, 4), W(2, 7)][i] - .1, 'pop', -6));
      N.taps.forEach(e => cue(e.T, 'tap', -3));
      cue(snap(11.2) - .05, 'whoosh', -5); cue(11.5, 'pop', -6);
      N.rd.forEach((t, i) => { cue(t, 'marker', -8); cue(t + .35, 'pop' + (i === 2 ? '_hi' : ''), -5); });
      cue(snap(15.2) - .05, 'whoosh', -6);
      cue(W(4, 6) - .05, 'chaching', -2); cue(W(4, 6) - .05, 'thud', -6);
      endc.cues(cue, T0, T);
      await ph.frame(.4);
    },
    render: async t => {
      const b = beat(t);
      N.label.style.opacity = P(t, .1, .5) * (1 - P(t, T0 - .1, .3));
      N.label.style.transform = `translateX(-50%) scale(${1 + b * .04})`;
      // 1 hook: bubbles slide in like new messages, amounts glow gold on "already know"
      const out1 = eio(P(t, 3.6, .45));
      show(N.h, t < 4.2);
      [...N.h.querySelectorAll('.w')].forEach((n, i) => rise(n, t, i < 3 ? W(0, [0, 1, 3][i]) - .1 : W(0, 4 + (i - 3)) - .1, .45, 3.55));
      N.b.forEach((n, i) => {
        show(n, t < 4.3); const k = spring(P(t, [.5, 1.3, 2.1][i], .8));
        n.style.opacity = clamp(k * 2) * (1 - out1);
        n.style.transform = `translate(${(1 - k) * (i % 2 ? -500 : 500)}px, ${(1 - k) * 80 - out1 * 200}px) scale(${lerp(.85, 1, k) - out1 * .2}) ${float(t, i, 5)}`;
        n.querySelector('.a').style.background = t > W(0, 4) + i * .12 ? 'var(--gold)' : 'transparent';
      });
      // 2 typing it again, then a big X
      const k2 = spring(P(t, 3.8, .8)), out2 = eio(P(t, 5.55, .4));
      [N.q, N.inp, N.keys].forEach(n => show(n, t > 3.7 && t < 6.1));
      [...N.q.querySelectorAll('.w')].forEach((n, i) => rise(n, t, W(1, [0, 2, 3, 4, 5][i] || 5) - .15, .4, 5.5));
      N.inp.style.transform = `translateY(${(1 - k2) * 900 - out2 * 1300}px) rotate(${Math.sin(t * 9) * .3 * (t > W(1, 5) ? 1 : 0)}deg)`;
      N.keys.style.transform = `translateY(${(1 - k2) * 900 + out2 * 900}px)`;
      const txt = 'Naivas 1250 8:05am', nt = Math.floor(clamp((t - 4.25) / .085, 0, 18));
      N.inp.querySelector('#typed').textContent = txt.slice(0, nt);
      N.inp.querySelector('#caret').style.opacity = Math.sin(t * 12) > 0 ? 1 : .2;
      const kd = N.keys.children; const ch = txt.toUpperCase()[nt - 1];
      for (const k of kd) { const on = t > 4.25 && t < 5.9 && k.dataset.k === ch; k.style.background = on ? 'var(--g)' : '#fff'; k.style.color = on ? '#fff' : '#5B6B60'; k.style.transform = on ? 'translateY(6px)' : ''; }
      const kx = P(t, W(1, 5) - .05, .35); show(N.x, kx > 0 && t < 6.1);
      N.x.querySelector('path').style.strokeDashoffset = 1 - eo(kx);
      N.x.style.transform = `scale(${back(P(t, W(1, 5) - .05, .4), 2)}) translateY(${-out2 * 1300}px)`;
      // 3 phone: copy / + / paste
      const kin = spring(P(t, 5.75, 1.0)), outp = eio(P(t, 11.05, .5));
      const kin2 = spring(P(t, 15.2, .9)), outq = eio(P(t, T0 - .2, .5));
      const on1 = t > 5.6 && t < 11.7, on2 = t > 15 && t < T0 + .4;
      show(ph.n, on1 || on2);
      if (on1) { ph.place(540 + outp * 900, lerp(2600, 1130, kin) + outp * 200, 1.25, lerp(-6, 0, kin) + outp * 25 + Math.sin(t * .9) * .8); await ph.frame(st1(t)); }
      if (on2) { ph.place(540 - (1 - kin2) * 900, 1130 + outq * 300, 1.25, lerp(-20, 0, kin2) + Math.sin(t * .9) * .8); await ph.frame(st2(t)); }
      let tk = 0, tx = 0, ty = 0; for (const e of N.taps) { const k = (t - e.T) / .5; if (k >= 0 && k < 1) { tk = k; tx = e.x; ty = e.y; } }
      ph.tap(tk, tx, ty);
      const ct = [W(2, 0), W(2, 4), W(2, 7)].map(v => v - .1), step = t < ct[1] ? 0 : t < ct[2] ? 1 : 2;
      N.chips.forEach(c => show(c, t > 5.9 && t < 11.5));
      const widths = N.chips.map(c => c.offsetWidth); let x = 540 - (widths.reduce((a, v) => a + v, 0) + 40) / 2;
      N.chips.forEach((c, i) => { pop(c, t, ct[i], .45, 11.0); c.style.left = x + 'px'; c.style.top = '300px'; x += widths[i] + 20;
        c.classList.toggle('on', t >= ct[i] && step === i); c.style.transform += ' ' + float(t, i, 4); });
      // 4 reading the message: each highlighted part flies down into its field
      const k4 = spring(P(t, 11.3, .8)), out4 = eio(P(t, 15.0, .45));
      show(N.big, t > 11.2 && t < 15.6);
      N.big.style.transform = `translateY(${(1 - k4) * -900 - out4 * 1200}px) rotate(${(1 - k4) * -5}deg)`;
      const hl = ['.a', '.b', '.c'].map(s => N.big.querySelector(s)), col = ['var(--gold)', '#BFD9C3', '#F2CDB4'];
      hl.forEach((h, i) => { const k = P(t, N.rd[i], .3); h.style.background = k > 0 ? col[i] : 'transparent'; h.style.boxShadow = k > 0 && k < 1 ? `0 0 0 ${6 * (1 - k)}px ${col[i]}` : 'none'; });
      N.rows.forEach((r, i) => { show(r, t > N.rd[i] && t < 15.6); const k = back(P(t, N.rd[i] + .3, .45), 1.8);
        r.style.opacity = clamp(k * 2); r.style.transform = `scale(${k}) translateY(${out4 * 1200}px) ${float(t, i + 2, 4)}`; });
      N.ghost.forEach((g, i) => { const k = P(t, N.rd[i], .4); show(g, k > 0 && k < 1);
        const a = hl[i].getBoundingClientRect(); g.style.background = col[i];
        css(g, { left: lerp(a.left, 140, eio(k)) + 'px', top: lerp(a.top, 965 + i * 170, eio(k)) + 'px', width: lerp(a.width, 300, eio(k)) + 'px', opacity: 1 - k }); });
      // 5 logged stamp
      const ks = P(t, W(4, 6) - .1, .45); show(N.stamp, ks > 0 && t < T0 + .6); show(N.n3, ks > 0 && t < T0 + .6);
      N.stamp.style.transform = `scale(${lerp(2.2, 1, eo(ks)) * (1 + b * .03)}) rotate(${lerp(-12, -3, eo(ks))}deg)`; N.stamp.style.opacity = clamp(ks * 3);
      pop(N.n3, t, W(4, 6) + .35, .45);
      // 6 end card
      endc.render(t, T0, T, 540, 935);
      return true;
    },
  }));
})();
