/* Promo 01: Savings goals. "Saving for school fees? ... KES 288 a day." 29 s, vertical. */
(() => {
  const { el, css, P, eo, eio, back, spring, pop, lerp, clamp, phone, money } = PROMO;
  const DUR = 29.5;
  // voiceover line starts (s); word times inside each line come from window.VOL (lines.json) when present
  const VS = [0.4, 2.5, 7.3, 14.0, 23.2, 25.7];
  const FALLBACK = { 0: { Saving: 0, for: .58, school: .86, 'fees?': 1.14 }, 1: { one: 2.2, can: 2.7 }, 2: { 'for,': 2.0, much: 3.34, 'when.': 4.42 },
    3: { eight: 1.89, two: 4.32, three: 6.47, 'day.': 7.59 }, 4: { Big: .06, Small: .89 }, 5: { Start: .06 } };
  const W = (line, word) => { const L = (window.VOL || [])[line]; const w = L && L.words.find(x => x.w === word); return VS[line] + (w ? w.t : FALLBACK[line][word]); };
  const cues = []; const cue = (t, s, g = 0) => cues.push({ t: +t.toFixed(3), s, g });

  let N = {}, ph, map;
  PROMO.scene({
    dur: DUR, cues,
    init: async () => {
      N.label = el(`<div class="label"><img src="assets/kibeti_logo.jpg">KIBETI · SAVINGS GOALS</div>`);
      // 1 hook
      N.h1 = el(`<div class="center kick" style="top:700px;font-size:96px">${['Saving', 'for'].map(w => `<span class="w">${w}</span>`).join(' ')}</div>`);
      N.h2 = el(`<div class="center" style="top:830px"><span style="position:relative;display:inline-block;padding:0 26px">
        <i class="marker" style="left:0;top:18px;width:100%;height:120px"></i><span class="big" style="font-size:136px"><span class="w">school</span> <span class="w">fees?</span></span></span></div>`);
      // 2 the number
      N.num = el(`<div class="center big" style="top:720px;font-size:124px">KES 0</div>`);
      N.yr = el(`<div class="center serif" style="top:900px;font-size:80px;color:var(--g);font-style:italic">in one year</div>`);
      N.lot = el(`<div class="center kick" style="top:1030px;font-size:66px;color:#5B6B60">can feel like a lot.</div>`);
      // 3 phone + steps
      ph = phone(); await ph.load('s3_guest');
      N.chips = ['What for', 'How much', 'By when'].map((s, i) => el(`<div class="chip"><b>${i + 1}</b>${s}</div>`));
      // 4 the breakdown
      N.pills = [['KES 8,757', 'a month'], ['KES 2,014', 'a week'], ['KES 288', 'a day']].map(([n, u], i) =>
        el(`<div class="pill${i === 2 ? ' hot' : ''}" style="top:${1220 + i * 165}px"><span class="n">${n}</span><span class="u">${u}</span></div>`));
      N.sparks = [[-40, -30, 1], [880, -40, .8], [900, 120, .6]].map(([x, y, s]) => el(`<svg class="spark" viewBox="0 0 60 60" style="left:${110 + x}px;top:${1550 + y}px"><path d="M30 2 L35 25 L58 30 L35 35 L30 58 L25 35 L2 30 L25 25Z" fill="#E9B949"/></svg>`));
      // 5 statement
      N.wipe = el(`<div id="wipe"></div>`);
      N.s1 = el(`<div class="center big" style="top:640px;font-size:150px;color:var(--paper)">Big goal.</div>`);
      N.s2 = el(`<div class="center big" style="top:810px;font-size:150px;color:var(--gold)">Small steps.</div>`);
      N.steps = [0, 1, 2, 3].map(i => el(`<div class="step" style="left:${210 + i * 170}px;height:${150 + i * 130}px;bottom:300px;background:${i === 3 ? 'var(--gold)' : 'var(--g)'}"></div>`));
      // 6 CTA
      N.logo = el(`<img class="abs" src="assets/kibeti_logo.jpg" style="left:420px;top:560px;width:240px;height:240px;border-radius:56px;box-shadow:0 24px 60px rgba(0,0,0,.35)">`);
      N.name = el(`<div class="center" style="top:850px;font-size:130px;font-weight:800;color:#fff;letter-spacing:-4px">Kibeti</div>`);
      N.tag = el(`<div class="center serif" style="top:1010px;font-size:54px;color:var(--paper)">Money, with someone in your corner.</div>`);
      N.cta = el(`<div class="cta" style="top:1200px">Start free <span>→</span></div>`);
      N.url = el(`<div class="center" style="top:1390px;font-size:42px;color:var(--paper);opacity:.9;letter-spacing:.5px">kibeti.mwalimubiashara.com</div>`);
      N.ctap = el(`<div class="abs" style="width:90px;height:90px;border-radius:50%;background:rgba(255,255,255,.35);box-shadow:0 0 0 5px rgba(255,255,255,.9);left:700px;top:1240px;opacity:0"></div>`);

      // recording time <- video time, keyed to the voiceover (what for / how much / by when)
      const tap = l => ph.events().find(e => e.k === 'tap' && e.label === l).t;
      map = [[7.9, 10.95], [W(2, 'for,') - .25, tap('School fees') - .05], [W(2, 'much') - .4, 13.40], [W(2, 'much') + .55, 14.35],
             [W(2, 'when.') - .1, tap('1 year')], [12.5, 16.41], [13.1, 17.40], [13.8, tap('#kbgs-go')], [14.6, 19.45], [22.75, 21.9]];
      const st = t => { if (t <= map[0][0]) return map[0][1]; for (let i = 1; i < map.length; i++) if (t <= map[i][0]) { const [a, b] = [map[i - 1], map[i]]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); } return map[map.length - 1][1]; };
      const inv = s => { for (let i = 1; i < map.length; i++) if (s <= map[i][1]) { const [a, b] = [map[i - 1], map[i]]; return lerp(a[0], b[0], (s - a[1]) / (b[1] - a[1])); } return null; };
      N.st = st;
      N.taps = ph.events().filter(e => e.k === 'tap' && e.t > 11 && e.t < 19).map(e => ({ ...e, T: inv(e.t) }));
      N.types = ph.events().filter(e => e.k === 'type' && e.t > 11 && e.t < 19).map(e => ({ T0: inv(e.t), T1: inv(ph.events().find(x => x.k === 'typed' && x.t > e.t).t), n: e.n }));

      // sound cues
      VS.forEach((t, i) => cue(t, 'vo' + i, 0));
      cue(.35, 'whoosh_soft', -6);
      ['Saving', 'for', 'school', 'fees?'].forEach((w, i) => cue(W(0, w), i < 2 ? 'pop' : 'pop_hi', -4));
      cue(W(0, 'school') + .05, 'marker', -8);
      cue(2.3, 'whoosh', -6);
      for (let k = 0; k < 12; k++) cue(2.65 + k * .1, 'tick', -12 + k * .4);
      cue(3.9, 'pop_hi', -3); cue(W(1, 'one') - .05, 'pop', -6); cue(W(1, 'can'), 'pop', -8); cue(W(1, 'can') + .75, 'thud', -6);
      cue(6.8, 'whoosh', -5); cue(7.25, 'whoosh_up', -4);
      N.chips.forEach((c, i) => cue([W(2, 'for,') - .3, W(2, 'much') - .3, W(2, 'when.') - .25][i], 'pop', -6));
      N.taps.forEach(e => cue(e.T, 'tap', -3));
      N.types.forEach(e => { for (let k = 0; k < e.n; k++) cue(e.T0 + (e.T1 - e.T0) * k / Math.max(1, e.n - 1), 'key', -10); });
      cue(14.5, 'whoosh_soft', -6);
      [W(3, 'eight'), W(3, 'two'), W(3, 'three')].forEach((t, i) => cue(t - .08, i === 2 ? 'pop_hi' : 'pop', -4));
      cue(W(3, 'three') + .1, 'chaching', -2);
      cue(22.9, 'whoosh_big', -3);
      cue(W(4, 'Big'), 'pop', -5); cue(W(4, 'Small'), 'pop_hi', -5);
      [0, 1, 2, 3].forEach(i => cue(24.3 + i * .2, 'note' + i, -6));
      cue(25.2, 'whoosh_soft', -6); cue(25.4, 'chime', -3); cue(26.3, 'pop', -5); cue(27.8, 'tap', -2);
      await ph.frame(10.95);
    },
    render: async t => {
      const show = (n, on) => n.style.display = on ? '' : 'none';
      // label
      N.label.style.opacity = P(t, .1, .5) * (1 - P(t, 22.75, .3));
      // 1 hook
      const out1 = P(t, 2.25, .35);
      [...N.h1.querySelectorAll('.w'), ...N.h2.querySelectorAll('.w')].forEach((n, i) => pop(n, t, W(0, ['Saving', 'for', 'school', 'fees?'][i]) - .05));
      N.h2.querySelector('.marker').style.transform = `scaleX(${eio(P(t, W(0, 'school'), .4))})`;
      [N.h1, N.h2].forEach(n => { show(n, t < 2.7); n.style.transform = `translateY(${-eo(out1) * 160}px)`; n.style.opacity = 1 - out1; });
      // 2 number
      show(N.num, t > 2.3 && t < 7.4); show(N.yr, t > 2.3 && t < 7.4); show(N.lot, t > 2.3 && t < 7.4);
      const kc = P(t, 2.6, 1.25), out2 = P(t, 6.8, .4);
      N.num.textContent = money(120000 * eo(kc));
      const thud = P(t, W(1, 'can') + .75, .5);
      N.num.style.opacity = P(t, 2.45, .2) * (1 - out2);
      N.num.style.transform = `translateY(${(1 - eo(P(t, 2.45, .35))) * 50 - eo(out2) * 200}px) scale(${1 + .12 * Math.sin(Math.PI * thud) * (1 - thud)}, ${1 - .1 * Math.sin(Math.PI * thud)})`;
      N.num.style.color = thud > 0 && thud < 1 ? '#C9573C' : '';
      pop(N.yr, t, W(1, 'one') - .1); pop(N.lot, t, W(1, 'can'));
      [N.yr, N.lot].forEach(n => { n.style.opacity = +n.style.opacity * (1 - out2); n.style.marginTop = -eo(out2) * 200 + 'px'; });
      // 3/4 phone
      const kin = spring(P(t, 7.25, 1.0)), up = eio(P(t, 14.5, .8));
      show(ph.n, t > 7.1 && t < 23.75);
      ph.place(540, lerp(2500, 1100, kin) + lerp(0, -350, up), lerp(1.38, .9, up), lerp(4, 0, kin));
      if (t > 7.1 && t < 23.75) await ph.frame(N.st(t));
      let tk = 0, tx = 0, ty = 0; for (const e of N.taps) { const k = (t - e.T) / .5; if (k >= 0 && k < 1) { tk = k; tx = e.x; ty = e.y; } }
      ph.tap(tk, tx, ty);
      // chips: appear with the voice, light up as the demo reaches each step
      const ct = [W(2, 'for,') - .3, W(2, 'much') - .3, W(2, 'when.') - .25];
      const step = t < W(2, 'much') - .4 ? 0 : t < W(2, 'when.') - .1 ? 1 : 2;
      let x = 540 - (290 + 320 + 290 + 40) / 2; const widths = [290, 320, 290];
      N.chips.forEach((c, i) => { show(c, t > 7.5 && t < 15); pop(c, t, ct[i], .45, 14.3); c.style.left = x + 'px'; c.style.top = '250px'; x += widths[i] + 20;
        c.classList.toggle('on', t >= ct[i] && step === i); });
      // 4 pills
      const pt = [W(3, 'eight'), W(3, 'two'), W(3, 'three')].map(v => v - .1);
      N.pills.forEach((p, i) => { show(p, t > 15 && t < 23.75); pop(p, t, pt[i], .5); });
      N.sparks.forEach((s, i) => { const k = P(t, pt[2] + .15 + i * .08, .6); show(s, t > pt[2] && t < 23.75); s.style.opacity = Math.sin(Math.PI * clamp(k * 1.4)) ; s.style.transform = `scale(${.3 + back(k) * .9}) rotate(${k * 90}deg)`; });
      // 5 statement: green circle grows out of the KES 288 pill
      const kw = eio(P(t, 22.85, .7)); show(N.wipe, t > 22.75);
      css(N.wipe, { left: '540px', top: '1596px', transform: `scale(${kw * 480})` });
      const out5 = P(t, 25.15, .35);
      [N.s1, N.s2].forEach((n, i) => { show(n, t > 22.95 && t < 25.65); pop(n, t, W(4, i ? 'Small' : 'Big') - .05, .5); n.style.opacity = +n.style.opacity * (1 - out5); n.style.marginTop = -eo(out5) * 150 + 'px'; });
      N.steps.forEach((s, i) => { show(s, t > 23 && t < 25.65); const k = back(P(t, 24.25 + i * .2, .45), 1.6); s.style.transform = `scaleY(${k})`; s.style.transformOrigin = '50% 100%'; s.style.opacity = 1 - out5; });
      // 6 CTA
      const lg = spring(P(t, 25.35, .9)); show(N.logo, t > 25.25);
      N.logo.style.transform = `scale(${lg}) rotate(${(1 - lg) * -12}deg)`; N.logo.style.opacity = clamp(lg * 2);
      [N.name, N.tag, N.url].forEach((n, i) => { show(n, t > 25); pop(n, t, [25.65, 25.9, 26.65][i], .5); });
      show(N.cta, t > 26.15); const kc2 = back(P(t, 26.3, .5), 2), press = P(t, 27.8, .35), pulse = t > 26.95 ? 1 + .03 * Math.sin((t - 26.95) * 5) : 1;
      N.cta.style.opacity = clamp(P(t, 26.3, .5) * 3);
      N.cta.style.transform = `translateX(-50%) scale(${kc2 * pulse * (1 - .06 * Math.sin(Math.PI * press))})`;
      const ktap = P(t, 27.75, .6); N.ctap.style.opacity = ktap > 0 && ktap < 1 ? 1 - ktap : 0; N.ctap.style.transform = `scale(${.5 + ktap})`;
      // last frames: soft fade to the brand green
      return true;
    },
  });
})();
