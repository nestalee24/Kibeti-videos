/* Papercut + doodle layer for the Kibeti film.
   - papercut (0xs4n4tg/papercut-explainer style DNA): everything is paper with grain, an irregular cut edge and a
     soft drop shadow; taped banners in heavy caps; torn caption tags in a soft serif; paper "boil" on twos;
     a mid-action hook on frame 0 (no fade-in); motion carried out of the hook.
   - anidoodle (alexgreensh/anidoodle): marker doodles that are drawn on stroke by stroke, never faded in;
     something visibly moves every second.
   All motion is a pure function of t (seconds), so every frame renders identically. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const easeInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const back = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };   // overshoot
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const boil = (t, amp = 1.2, k = 0) => { const f = Math.floor(t * 15) + k * 7; return [((f * 37) % 7 - 3) / 3 * amp, ((f * 53) % 5 - 2) / 2 * amp, ((f * 29) % 5 - 2) * 0.12 * amp]; };

  // wobbly cut edge: a rounded rect whose corners and sides wobble slightly (seeded, static)
  function cutRect(w, h, r = 10, wob = 2.2) {
    const pts = []; const n = 7;
    const side = (x0, y0, x1, y1) => { for (let i = 0; i < n; i++) { const k = i / n; pts.push([lerp(x0, x1, k) + (rnd() - 0.5) * wob, lerp(y0, y1, k) + (rnd() - 0.5) * wob]); } };
    side(r, 0, w - r, 0); side(w, r, w, h - r); side(w - r, h, r, h); side(0, h - r, 0, r);
    return 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L') + ' Z';
  }
  function tornEdge(w, h, teeth = 26, depth = 7) {
    let d = `M0,${depth}`; for (let i = 1; i <= teeth; i++) d += ` L${(w * i / teeth).toFixed(1)},${(rnd() * depth).toFixed(1)}`;
    d += ` L${w},${h - depth}`; for (let i = teeth - 1; i >= 0; i--) d += ` L${(w * i / teeth).toFixed(1)},${(h - rnd() * depth).toFixed(1)}`;
    return d + ' Z';
  }
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };

  // ---------- defs: paper grain + drop shadow ----------
  function defs(svg) {
    const d = el('defs', {}, svg);
    d.innerHTML = `
      <filter id="pshadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="5" dy="9" stdDeviation="6" flood-color="#3a2a12" flood-opacity=".28"/></filter>
      <filter id="pshadowS" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="3" dy="5" stdDeviation="3.5" flood-color="#3a2a12" flood-opacity=".26"/></filter>
      <filter id="grainF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/>
        <feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .10"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="multiply"/></filter>
      <filter id="marker" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="1" seed="2" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="3"/></filter>`;
  }

  // ---------- paper props (built from stacked cut pieces, no outlines) ----------
  function prop(svg, kind) {
    const g = el('g', { filter: 'url(#pshadow)' }, svg); const inner = el('g', {}, g);
    const P = (d, fill, extra = {}) => el('path', { d, fill, ...extra }, inner);
    const T = (x, y, s, txt, fill, w = 800, fam = "'Archivo Black'", anchor = 'start') => { const e = el('text', { x, y, 'font-size': s, fill, 'font-weight': w, 'font-family': fam, 'text-anchor': anchor }, inner); e.textContent = txt; return e; };
    if (kind === 'sms') {             // an M-Pesa confirmation slip
      P(cutRect(330, 150, 16), '#F4EEDF'); P(cutRect(330, 40, 16), '#2E8B57');
      T(18, 28, 20, 'M-PESA', '#F4EEDF'); T(312, 28, 15, '08:05', '#DDEFE3', 700, "'DM Sans'", 'end');
      T(18, 74, 19, 'Confirmed. Ksh1,250.00', '#1C1B17', 700, "'DM Sans'"); T(18, 100, 17, 'paid to NAIVAS', '#4a463d', 500, "'DM Sans'");
      P(cutRect(150, 26, 12), '#E9B949', { transform: 'translate(168,112)' }); T(243, 131, 15, 'Logged ✓', '#1C1B17', 800, "'DM Sans'", 'middle');
    } else if (kind === 'goal') {     // school-fees goal card
      P(cutRect(290, 200, 18), '#1F6B3A'); P(cutRect(290, 70, 18), '#2A7E47');
      T(20, 44, 24, '🎓  School fees', '#F4EEDF', 700, "'DM Sans'");
      T(20, 108, 38, 'KES 8,757', '#F4EEDF'); T(20, 136, 17, 'a month · 13% saved', '#CFE6D6', 500, "'DM Sans'");
      P(cutRect(250, 16, 8), '#0F4A27', { transform: 'translate(20,158)' }); P(cutRect(70, 16, 8), '#E9B949', { transform: 'translate(20,158)' });
    } else if (kind === 'coins') {    // a stack of shilling coins
      for (let i = 0; i < 5; i++) { P(`M0,${120 - i * 18} a70,22 0 1,0 140,0 v-14 a70,22 0 1,0 -140,0 Z`, i % 2 ? '#C9962E' : '#D8A93C'); P(`M0,${106 - i * 18} a70,22 0 1,0 140,0 a70,22 0 1,0 -140,0 Z`, '#E9C25A'); }
      T(70, 22, 24, 'KSh', '#8A6418', 800, "'Archivo Black'", 'middle');
    } else if (kind === 'house') {    // a plot with a small house
      P(cutRect(220, 60, 10), '#7E9A5A', { transform: 'translate(0,150)' }); P('M30,160 L30,90 L110,40 L190,90 L190,160 Z', '#E8DCC2');
      P('M18,96 L110,30 L202,96 L190,104 L110,50 L30,104 Z', '#C9573C'); P(cutRect(40, 60, 6), '#7F5231', { transform: 'translate(90,100)' });
      P(cutRect(36, 32, 5), '#8EC3D8', { transform: 'translate(42,104)' }); P(cutRect(36, 32, 5), '#8EC3D8', { transform: 'translate(142,104)' });
    } else if (kind === 'chart') {    // a rising sales chart card
      P(cutRect(250, 170, 16), '#F4EEDF'); [40, 62, 54, 88, 120].forEach((h, i) => P(cutRect(28, h, 5), i === 4 ? '#2E8B57' : '#9FBF95', { transform: `translate(${26 + i * 42},${148 - h})` }));
      T(22, 30, 18, 'Sales this month', '#1C1B17', 700, "'DM Sans'");
    } else if (kind === 'note') {     // a folded shilling note
      P(cutRect(260, 120, 10), '#4C8F6A'); P(cutRect(240, 100, 8), '#5FA27B', { transform: 'translate(10,10)' });
      el('circle', { cx: 130, cy: 60, r: 30, fill: '#3E7A58' }, inner); T(130, 70, 26, '1000', '#E9F2EA', 800, "'Archivo Black'", 'middle');
    }
    return { g, inner };
  }

  // ---------- build the layer ----------
  let built = false, bgShapes = [], hookProps = [], bannerG, doodle, wipe, wipeEdge;
  function build() {
    if (built) return; built = true;
    const back = document.getElementById('paperBack'), front = document.getElementById('paperFront');
    defs(back); defs(front);
    // background: kraft paper with a soft vignette + muted cut-paper shapes drifting in parallax
    el('rect', { x: 0, y: 0, width: 1920, height: 1080, fill: '#EADFC9' }, back);
    // paper grain: generated once into an image (a live SVG noise filter would be re-rasterised every frame)
    const cv = document.createElement('canvas'); cv.width = 960; cv.height = 540; const cx = cv.getContext('2d'); const im = cx.createImageData(960, 540);
    for (let i = 0; i < im.data.length; i += 4) { const v = 120 + rnd() * 110; im.data[i] = v; im.data[i + 1] = v * .96; im.data[i + 2] = v * .88; im.data[i + 3] = 22; }
    cx.putImageData(im, 0, 0);
    el('image', { href: cv.toDataURL('image/png'), x: 0, y: 0, width: 1920, height: 1080, preserveAspectRatio: 'none', style: 'image-rendering:auto' }, back);
    const pal = ['#C9B48C', '#A9B99A', '#D9A779', '#C7C9A5', '#B8A27C', '#D6BE93'];
    for (let i = 0; i < 11; i++) {
      const w = 160 + rnd() * 260, h = w * (0.5 + rnd() * 0.6);
      const g = el('g', { opacity: .55 }, back);
      const dd = i % 3 === 0 ? `M0,${h / 2} a${w / 2},${h / 2} 0 1,0 ${w},0 a${w / 2},${h / 2} 0 1,0 -${w},0 Z` : cutRect(w, h, 26, 5);
      el('path', { d: dd, fill: '#5a4320', opacity: .22, transform: 'translate(5,8)' }, g);     // crisp offset shadow (cheap to redraw)
      el('path', { d: dd, fill: pal[i % pal.length] }, g);
      bgShapes.push({ g, x: rnd() * 1920 - 100, y: rnd() * 1080 - 80, rot: rnd() * 40 - 20, sp: .2 + rnd() * .5, ph: rnd() * 6.3, depth: .3 + rnd() * .7 });
    }
    // hook props, each already in flight on frame 0
    const kinds = [['sms', -520, 280, 250, 200, -8], ['goal', 2300, 120, 1430, 170, 7], ['coins', 120, 1300, 330, 690, -4],
                   ['house', 2200, 1200, 1500, 640, 5], ['chart', -500, 900, 560, 470, 4], ['note', 1100, -400, 1330, 420, -12]];
    kinds.forEach(([k, fx, fy, tx, ty, rot], i) => { const p = prop(back, k); hookProps.push({ ...p, fx, fy, tx, ty, rot, i }); });
    // taped "Welcome to Kibeti!" banner
    bannerG = el('g', { filter: 'url(#pshadow)' }, front);
    const b = el('g', {}, bannerG);
    el('path', { d: tornEdge(1040, 150, 40, 9), fill: '#F3EADA' }, b);
    el('path', { d: cutRect(120, 40, 4, 1.5), fill: '#D8C79A', opacity: .85, transform: 'translate(-40,-14) rotate(-18)' }, b);
    el('path', { d: cutRect(120, 40, 4, 1.5), fill: '#D8C79A', opacity: .85, transform: 'translate(960,-10) rotate(16)' }, b);
    const tx = el('text', { x: 520, y: 104, 'text-anchor': 'middle', 'font-size': 84, 'font-family': "'Archivo Black'", fill: '#1C1B17', 'letter-spacing': -1 }, b);
    tx.innerHTML = 'WELCOME TO <tspan fill="#1F7A3E">KIBETI!</tspan>';
    // marker doodle group (draw-on strokes), and the paper-tear wipe
    doodle = el('g', { fill: 'none', stroke: '#E0533A', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: 'url(#marker)' }, front);
    wipe = el('g', { filter: 'url(#pshadow)' }, front);
    wipeEdge = el('path', { d: tornEdge(2400, 1300, 60, 26), fill: '#E3D5B8' }, wipe);
    el('path', { d: tornEdge(2400, 1300, 60, 26), fill: '#EADFC9', transform: 'translate(0,14)' }, wipe);
  }

  // hand-drawn ellipse around a rect (wobbly, two passes like a real marker)
  function markerEllipse(x, y, w, h, s = 0) {
    seed = 101 + s * 13; const cx = x + w / 2, cy = y + h / 2, rx = w / 2 + 14, ry = h / 2 + 12; let d = '';
    for (let i = 0; i <= 64; i++) { const a = -2.4 + (i / 64) * Math.PI * 2.18, j = 1 + (rnd() - .5) * .05; d += (i ? ' L' : 'M') + (cx + Math.cos(a) * rx * j).toFixed(1) + ',' + (cy + Math.sin(a) * ry * j).toFixed(1); }
    return d;
  }
  function underline(x, y, w, s = 0) { seed = 301 + s * 7; let d = `M${x},${y}`; for (let i = 1; i <= 10; i++) d += ` L${(x + w * i / 10).toFixed(1)},${(y + (rnd() - .5) * 6 + i * .6).toFixed(1)}`; return d; }
  function arrow(x0, y0, x1, y1) { const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 60; const a = Math.atan2(y1 - my, x1 - mx);
    const h1 = [x1 - Math.cos(a - .5) * 26, y1 - Math.sin(a - .5) * 26], h2 = [x1 - Math.cos(a + .5) * 26, y1 - Math.sin(a + .5) * 26];
    return `M${x0},${y0} Q${mx},${my} ${x1},${y1} M${h1[0].toFixed(1)},${h1[1].toFixed(1)} L${x1},${y1} L${h2[0].toFixed(1)},${h2[1].toFixed(1)}`; }

  function setDraw(p, k) { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L * (1 - clamp(k, 0, 1)); }

  // ---------- per-frame ----------
  window.renderPaper = function (t, ED, ctx) {
    build();
    // background shapes drift (parallax against the camera)
    for (const s of bgShapes) {
      const [bx, by] = boil(t, .6, s.ph * 3);
      s.g.setAttribute('transform', `translate(${(s.x + Math.sin(t * s.sp * .3 + s.ph) * 40 * s.depth - (ctx.camX - 960) * .05 * s.depth + bx).toFixed(1)},${(s.y + Math.cos(t * s.sp * .25 + s.ph) * 26 * s.depth + by).toFixed(1)}) rotate(${(s.rot + Math.sin(t * .2 + s.ph) * 3).toFixed(2)})`);
    }
    // hook props: mid-flight at t=0, settle by ~1.1 s with a little overshoot, float, then leave from 7.6 s
    const H = ED.hook || { out0: 7.6, out1: 8.8 };
    for (const p of hookProps) {
      const d0 = -0.35 + p.i * 0.07;                    // negative start: already moving on frame 0
      const k = clamp((t - d0) / (1.25 + p.i * 0.05), 0, 1), e = back(k);
      const ko = clamp((t - H.out0 - p.i * 0.06) / (H.out1 - H.out0), 0, 1), eo = ko * ko;
      const [bx, by, br] = boil(t, 1.3, p.i);
      const fl = Math.sin(t * 1.1 + p.i) * 6;
      const x = lerp(p.fx, p.tx, e) + lerp(0, (p.tx < 960 ? -900 : 900), eo) + bx;
      const y = lerp(p.fy, p.ty, e) + fl + lerp(0, -200, eo) + by;
      const r = lerp(p.rot * 4, p.rot, e) + br + eo * p.rot * 2;
      p.g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${r.toFixed(2)})`);
      p.g.style.opacity = t > H.out1 + 0.5 ? 0 : 1;
    }
    // banner: stamps in on frame 0, holds, lifts away with the push
    const W = ED.welcome || { t0: 0, t1: 2.8 };
    const kb = clamp((t - W.t0 + 0.12) / 0.45, 0, 1), ko = clamp((t - W.t1) / 0.5, 0, 1);
    const [bx, by, br] = boil(t, 1, 9);
    const sc = (0.6 + 0.4 * back(kb)) * (1 - 0.15 * ko);
    bannerG.setAttribute('transform', `translate(${440 + bx},${(60 - ko * 260 + by).toFixed(1)}) rotate(${(-2.2 + br - ko * 4).toFixed(2)}) scale(${sc.toFixed(3)})`);
    bannerG.style.opacity = kb > 0 && ko < 1 ? 1 : 0;
    bannerG.style.transformOrigin = '520px 75px';

    // doodles: marker circles around highlighted UI (screen coords from ctx.toScreen) + underline under the callout
    doodle.innerHTML = '';
    const hl = ctx.highlight;
    if (hl) hl.rects.forEach((r, i) => {
      const dl = hl.delays ? hl.delays[i] : i * (hl.stagger || 0); const k = clamp((t - hl.t0 - dl) / 0.45, 0, 1), out = clamp((hl.t1 - t) / 0.3, 0, 1);
      if (k <= 0 || out <= 0) return;
      const q = ctx.toScreen(r[0], r[1] + 44, r[2], r[3]);
      const p = el('path', { d: markerEllipse(q.x, q.y, q.w, q.h, i), opacity: out, stroke: i % 2 ? '#E0533A' : '#E9A23B' }, doodle); setDraw(p, easeOut(k));
    });
    const co = ctx.callout;
    if (co && ctx.calloutBox) {
      const k = clamp((t - co.t0 - 0.35) / 0.5, 0, 1), out = clamp((co.t1 - t) / 0.3, 0, 1);
      if (k > 0 && out > 0) { const b = ctx.calloutBox;
        const u = el('path', { d: underline(b.x + 18, b.y + b.h + 12, Math.min(b.w - 30, 520), 3), opacity: out, stroke: '#E0533A', 'stroke-width': 6 }, doodle); setDraw(u, easeOut(k));
        if (ctx.phoneBox && co.arrow !== false) { const k2 = clamp((t - co.t0 - 0.7) / 0.55, 0, 1);
          const a = el('path', { d: arrow(b.x + b.w + 30, b.y + b.h / 2, ctx.phoneBox.x - 24, b.y + b.h / 2 + 40), opacity: out * .9, stroke: '#2D2A24', 'stroke-width': 5 }, doodle); setDraw(a, easeInOut(k2)); } }
    }
    // paper-tear wipe at scene changes: a torn sheet sweeps across in 0.75 s
    let wx = 3000;
    for (const s of ED.wipes || []) { const k = (t - s) / 0.75; if (k > 0 && k < 1) wx = lerp(2000, -2600, easeInOut(k)); }
    wipe.setAttribute('transform', `translate(${wx.toFixed(1)},-110) rotate(-4)`);
  };
})();
