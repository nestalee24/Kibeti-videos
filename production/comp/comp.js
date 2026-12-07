/* Kibeti video compositor runtime. window.EDIT is injected by the renderer; renderFrame(t) draws time t (seconds). */
(() => {
  const $ = id => document.getElementById(id);
  const E = () => window.EDIT;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const PH = { w: 416, h: 870, sx: 13, sy: 13 + 44 };            // app (0,0) inside phone
  const app = $('app'), app2 = $('app2'), phone = $('phone'), hand = $('hand'), ripple = $('ripple');

  // ---------- background bokeh + grain (deterministic) ----------
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bok = [];
  const palette = ['#CFE3C9', '#F3D58B', '#E8C7A0', '#BFD9C3', '#F6E2B3', '#D8E9D0'];
  for (let i = 0; i < 14; i++) {
    const d = document.createElement('div'); d.className = 'bokeh';
    const r = 140 + rnd() * 260; d.style.width = d.style.height = r + 'px'; d.style.background = palette[i % palette.length];
    $('bokehs').appendChild(d); bok.push({ d, x: rnd() * 1920, y: rnd() * 1080, r, sp: 0.15 + rnd() * 0.35, ph: rnd() * 6.28, ax: 40 + rnd() * 80 });
  }
  const g = $('grain').getContext('2d'); const gi = g.createImageData(480, 270);
  for (let i = 0; i < gi.data.length; i += 4) { const v = 110 + rnd() * 145; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = 255; }
  g.putImageData(gi, 0, 0);

  // ---------- clip time mapping ----------
  // map: [[T, c], ...] timeline time T shows clip time c; plays 1x after each anchor, freezes before the next.
  function clipTime(cl, t) {
    const m = cl.map; let i = 0;
    while (i + 1 < m.length && t >= m[i + 1][0]) i++;
    const rt = m[i][2] || cl.rate || 1;
    let c = m[i][1] + (t - m[i][0]) * rt;
    if (i + 1 < m.length) c = Math.min(c, m[i + 1][1]);
    return clamp(c, 0, cl.dur);
  }
  // timeline time at which clip time c is shown (first time)
  function timeOf(cl, c) {
    const m = cl.map;
    for (let i = 0; i < m.length; i++) {
      const T = m[i][0], c0 = m[i][1], rt = m[i][2] || cl.rate || 1;
      const segEnd = i + 1 < m.length ? Math.min(m[i + 1][1], c0 + (m[i + 1][0] - T) * rt) : Infinity;
      if (c >= c0 && c <= segEnd) return T + (c - c0) / rt;
      if (i + 1 < m.length && c > segEnd && c < m[i + 1][1]) return m[i + 1][0];
    }
    return m[0][0] + (c - m[0][1]) / (m[0][2] || cl.rate || 1);
  }
  function frameAt(cl, c) {
    const fr = cl.frames; let lo = 0, hi = fr.length - 1;
    if (c <= fr[0].t) return fr[0].f;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (fr[mid].t <= c) lo = mid; else hi = mid - 1; }
    return fr[lo].f;
  }

  // ---------- camera ----------
  function camAt(t) {
    const K = E().cam; let i = 0;
    while (i + 1 < K.length && t >= K[i + 1].t) i++;
    const a = K[i], b = K[i + 1] || a;
    const k = b === a ? 0 : (b.ease === 'linear' ? clamp((t - a.t) / (b.t - a.t), 0, 1) : ease(clamp((t - a.t) / (b.t - a.t), 0, 1)));
    const o = {}; for (const p of ['x', 'y', 's', 'rx', 'ry', 'rz']) o[p] = lerp(a[p] ?? 0, b[p] ?? 0, k);
    o.x += 5 * Math.sin(t * 0.27) + 2 * Math.sin(t * 0.61); o.y += 4 * Math.sin(t * 0.33 + 1);
    o.rz += 0.35 * Math.sin(t * 0.21); o.ry += 0.6 * Math.sin(t * 0.17 + 2); o.rx += 0.4 * Math.sin(t * 0.23 + 4);
    return o;
  }

  // ---------- hand ----------
  function handEvents(t) {
    // gather events of clips near t, converted to timeline times
    const ev = [];
    for (const cl of E().clips) {
      if (cl.noHand || t < cl.t0 - 2 || t > cl.t1 + 2) continue;
      for (const e of cl.events) {
        if (e.k === 'tap') { const T = timeOf(cl, e.t); if (T >= cl.t0 - 0.05 && T <= cl.t1) ev.push({ k: 'tap', T, x: e.x, y: e.y }); }
        if (e.k === 'swipe') { const T = timeOf(cl, e.t); if (T >= cl.t0 && T <= cl.t1) ev.push({ k: 'swipe', T, T1: T + e.dur, x: e.x, x1: e.x1 ?? e.x, y: e.y0, y1: e.y1 }); }
      }
    }
    for (const h of E().handPoses || []) ev.push(h);
    return ev.sort((a, b) => a.T - b.T);
  }
  const REST = { x: 330, y: 1150 };
  function handAt(t) {
    const ev = handEvents(t);
    if (!ev.length) return { ...REST, p: 0, r: 0 };
    // previous and next events
    let prev = null, next = null;
    for (const e of ev) { if (e.T <= t) prev = e; else { next = e; break; } }
    const endOf = e => e.k === 'swipe' ? e.T1 : e.T + 0.18;
    const posEnd = e => e.k === 'swipe' ? { x: e.x1 ?? e.x, y: e.y1 } : { x: e.x, y: e.y };
    const posStart = e => ({ x: e.x, y: e.y });
    const pressAt = e => (e.k === 'tap' ? (t >= e.T && t < e.T + 0.16 ? Math.sin((t - e.T) / 0.16 * Math.PI) : 0) : (t >= e.T && t <= e.T1 ? 1 : 0));
    // inside an event
    if (prev && t <= endOf(prev)) {
      if (prev.k === 'swipe') { const k = ease(clamp((t - prev.T) / (prev.T1 - prev.T), 0, 1)); return { x: lerp(prev.x, prev.x1 ?? prev.x, k), y: lerp(prev.y, prev.y1, k), p: 0.6, r: 0 }; }
      return { ...posStart(prev), p: pressAt(prev), r: 0 };
    }
    const from = prev ? { ...posEnd(prev), T: endOf(prev) } : null;
    const to = next ? { ...posStart(next), T: next.T } : null;
    const APPROACH = 0.42, LEAVE = 0.5, GAP = 1.7;
    if (from && to && to.T - from.T < GAP) { const k = ease(clamp((t - from.T) / (to.T - from.T), 0, 1)); return { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) - Math.sin(k * Math.PI) * 22, p: 0, r: 0 }; }
    if (to && t >= to.T - APPROACH) { const k = easeOut(clamp((t - (to.T - APPROACH)) / APPROACH, 0, 1)); return { x: lerp(to.x + 60, to.x, k), y: lerp(to.y + 420, to.y, k), p: 0, r: 0 }; }
    if (from && t <= from.T + LEAVE) { const k = ease(clamp((t - from.T) / LEAVE, 0, 1)); return { x: lerp(from.x, from.x + 80, k), y: lerp(from.y, from.y + 520, k), p: 0, r: 0 }; }
    return { ...REST, p: 0, r: 0 };
  }

  function setText(id, s) { const el = $(id); if (el.__s !== s) { el.innerHTML = s; el.__s = s; } }
  function windowed(list, t) { for (const it of list || []) if (t >= it.t0 - 0.6 && t <= it.t1 + 0.6) return it; return null; }
  function inOut(it, t, d = 0.5) { if (!it) return 0; return clamp(Math.min((t - it.t0) / d, (it.t1 - t) / d), 0, 1); }

  const sampler = document.createElement('canvas'); sampler.width = 4; sampler.height = 1; const sctx = sampler.getContext('2d', { willReadFrequently: true });
  async function setImg(img, src) {
    if (img.__src === src) return;
    img.__src = src; img.src = src;
    try { await img.decode(); } catch (e) {}
  }

  window.renderFrame = async function (t) {
    const ED = E();
    // background
    for (const b of bok) { b.d.style.transform = `translate(${b.x + Math.sin(t * b.sp * 0.3 + b.ph) * b.ax - b.r / 2}px, ${b.y + Math.cos(t * b.sp * 0.25 + b.ph) * b.ax * 0.6 - b.r / 2}px)`; }
    $('grain').style.transform = `translate(${(Math.floor(t * 30) * 37) % 9 - 4}px, ${(Math.floor(t * 30) * 53) % 7 - 3}px) scale(4.1)`;
    $('grain').style.transformOrigin = '0 0';

    // clips
    const act = ED.clips.filter(c => t >= c.t0 && t < c.t1);
    const A = act[0], B = act[1];
    const jobs = [];
    if (A) jobs.push(setImg(app, ED.root + A.dir + '/' + frameAt(A, clipTime(A, t))));
    if (B) { jobs.push(setImg(app2, ED.root + B.dir + '/' + frameAt(B, clipTime(B, t)))); app2.style.opacity = clamp((t - B.t0) / Math.max(0.05, A.t1 - B.t0), 0, 1); }
    else app2.style.opacity = 0;
    await Promise.all(jobs);
    // status bar colour follows the top of the app
    try { const src = B && +app2.style.opacity > 0.5 ? app2 : app; sctx.drawImage(src, 0, 0, src.naturalWidth || 975, 12, 0, 0, 4, 1); const d = sctx.getImageData(1, 0, 1, 1).data;
      $('status').style.background = `rgb(${d[0]},${d[1]},${d[2]})`; const L = 0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2]; $('status').style.color = L < 140 ? '#fff' : '#0b0b0b'; } catch (e) {}

    // camera
    const c = camAt(t);
    phone.style.transform = `translate(${c.x - PH.w / 2}px, ${c.y - PH.h / 2}px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) rotateZ(${c.rz}deg) scale(${c.s})`;
    $('shadow').style.transform = `translate(${26 - c.ry * 2}px, ${34 + c.rx * 2}px)`;

    // hand
    const showHand = ED.clips.some(cl => !cl.noHand && t >= cl.t0 && t < cl.t1) || (ED.handPoses || []).some(h => Math.abs(h.T - t) < 2);
    const h = showHand ? handAt(t) : { ...REST, p: 0 };
    const tilt = -10 + (h.x - 195) * 0.035;
    hand.style.transform = `translate(${PH.sx + h.x}px, ${PH.sy + h.y}px) rotate(${tilt}deg) scale(${(0.62 - h.p * 0.025)})`;
    hand.style.opacity = h.y > 1100 ? 0 : 1;
    // ripple on taps
    let rip = 0, rx = 0, ry = 0;
    for (const e of handEvents(t)) if (e.k === 'tap' && t >= e.T && t < e.T + 0.5) { rip = (t - e.T) / 0.5; rx = e.x; ry = e.y; }
    ripple.style.opacity = rip ? (1 - rip) * 0.9 : 0;
    ripple.style.transform = `translate(${rx}px, ${ry + 44}px) scale(${0.4 + rip * 1.4})`;

    // highlights (rings on UI elements, app coords)
    const hl = windowed(ED.highlights, t); const hlEl = $('hl');
    if (hl) { const k = inOut(hl, t, 0.35); if (hlEl.__id !== hl) { hlEl.innerHTML = hl.rects.map(r => `<div class="ring" style="left:${r[0]}px;top:${r[1] + 44}px;width:${r[2]}px;height:${r[3]}px"></div>`).join(''); hlEl.__id = hl; }
      [...hlEl.children].forEach((d, i) => { const dl = hl.delays ? hl.delays[i] : i * (hl.stagger || 0); const ki = clamp((t - hl.t0 - dl) / 0.35, 0, 1) * clamp((hl.t1 - t) / 0.35, 0, 1); d.style.opacity = ki; d.style.transform = `scale(${1.15 - 0.15 * easeOut(ki)})`; }); }
    else { hlEl.innerHTML = ''; hlEl.__id = null; }

    // title card
    const cd = windowed(ED.cards, t); const ck = inOut(cd, t, 0.55);
    if (cd) { setText('cardNum', cd.num); setText('cardTitle', cd.title); setText('cardSub', cd.sub || ''); }
    $('card').style.opacity = ck; $('card').style.transform = `translateY(${(cd ? cd.y : 380) + (1 - easeOut(ck)) * 40}px)`;
    // callout
    const co = windowed(ED.callouts, t); const cok = inOut(co, t, 0.45);
    if (co) { setText('calloutText', co.text); setText('calloutSub', co.sub || ''); }
    $('callout').style.opacity = cok; $('callout').style.transform = `translate(${(1 - easeOut(cok)) * -30}px, ${co ? co.y : 420}px)`;
    // welcome
    const w = ED.welcome; const wk = w ? inOut(w, t, 0.6) : 0;
    $('welcome').style.opacity = wk; $('welcome').style.transform = `translateY(${(w ? w.y : 90) + (1 - easeOut(wk)) * 30}px) scale(${1 + 0.02 * clamp((t - (w ? w.t0 : 0)) / 3, 0, 1)})`;
    // end card
    const en = ED.end; const ek = en ? clamp((t - en.t0) / 0.9, 0, 1) : 0;
    $('end').style.opacity = ek; $('end').style.transform = `scale(${1.04 - 0.04 * easeOut(ek)})`;
    // papercut + doodle layer (paper.js)
    if (window.renderPaper) {
      const toScreen = (x, y, w, hh) => ({ x: c.x + (13 + x - PH.w / 2) * c.s, y: c.y + (13 + y - PH.h / 2) * c.s, w: w * c.s, h: hh * c.s });
      const pill = document.querySelector('#callout .pill'); let cb = null;
      if (co && cok > 0.02) { const r = pill.getBoundingClientRect(), SS = window.STAGE_SCALE || 1; cb = { x: r.left / SS, y: r.top / SS, w: r.width / SS, h: r.height / SS }; }
      window.renderPaper(t, ED, { camX: c.x, highlight: hl, callout: co, calloutBox: cb, toScreen, phoneBox: { x: c.x - (PH.w / 2) * c.s } });
    }
    // captions (skipped when window.__NOCAPS) and mid-scene chapter labels
    const cap = window.__NOCAPS ? null : (ED.captions || []).find(c => t >= c.t0 && t < c.t1);
    const capEl = $('caps'), box = $('capBox');
    if (cap) {
      if (box.__c !== cap) { box.innerHTML = cap.words.map(w => `<span class="w">${w.w.replace(/</g, '&lt;')}</span>`).join(''); box.__c = cap; }
      const on = cap.words.findIndex((w, i) => t >= w.t && t < (cap.words[i + 1] ? cap.words[i + 1].t : w.e + 0.25));
      [...box.children].forEach((sp, i) => sp.classList.toggle('on', i === on));
      const k = clamp((t - cap.t0) / 0.12, 0, 1) * clamp((cap.t1 - t) / 0.12, 0, 1); capEl.style.opacity = k; capEl.style.transform = `translateY(${(1 - easeOut(clamp((t - cap.t0) / 0.12, 0, 1))) * 8}px)`;
    } else capEl.style.opacity = 0;
    const ch = (ED.chapters || []).find(c => c.tag && t >= c.t && t < c.t + 4.6);
    if (ch) { setText('chapT', ch.title); const k = clamp((t - ch.t) / 0.4, 0, 1) * clamp((ch.t + 4.6 - t) / 0.4, 0, 1); $('chap').style.opacity = k; $('chap').style.transform = `translateX(${(1 - easeOut(k)) * -30}px)`; }
    else $('chap').style.opacity = 0;
    // fades
    let fo = 0; for (const f of ED.fades || []) if (t >= f.t0 && t <= f.t1) fo = lerp(f.from, f.to, ease((t - f.t0) / (f.t1 - f.t0)));
    $('fade').style.opacity = fo;
    return true;
  };
  window.compReady = document.fonts.ready.then(() => true);
})();
