/* Kibeti feature promo runtime: shared helpers. A scene script (scenes/<id>.js) calls PROMO.scene({...}).
   The renderer injects window.ROOT (folder holding the app recordings) and calls renderFrame(t). */
(function () {
  const $s = document.getElementById('stage');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const P = (t, t0, d) => clamp((t - t0) / d);
  const eo = k => 1 - Math.pow(1 - k, 3);                       // ease out cubic
  const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const back = (k, s = 1.70158) => { k = clamp(k); const c = s + 1; return 1 + c * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
  const spring = k => { k = clamp(k); return 1 - Math.exp(-6.5 * k) * Math.cos(11 * k); };
  const $w = document.createElement('div'); $w.id = 'world'; $s.appendChild($w);     // everything the camera films
  const el = (html, parent = $w) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const n = d.firstElementChild; parent.appendChild(n); return n; };
  const css = (n, o) => { for (const k in o) n.style[k] = o[k]; };
  // show/hide without losing an element's own inline display (flex cards)
  const show = (n, on) => { if (n.dataset.d === undefined) n.dataset.d = n.style.display === 'none' ? '' : n.style.display; n.style.display = on ? n.dataset.d : 'none'; };
  // pop-in for a word/element: scale up with overshoot, small rise
  const pop = (n, t, t0, d = .45, out = null) => {
    const k = P(t, t0, d), ko = out ? P(t, out, .3) : 0;
    n.style.opacity = clamp(k * 3) * (1 - ko);
    n.style.transform = `translateY(${(1 - eo(k)) * 40 - eo(ko) * 40}px) scale(${lerp(.55, 1, back(k, 2.2))})`;
  };

  // background: cream, three soft drifting colour fields, paper grain
  const blobs = [['#CFE0C7', 720, 160, 260], ['#F2CDB4', 640, 820, 1500], ['#E9DDC0', 560, 120, 1180]]
    .map(([c, r, x, y]) => ({ n: el(`<div class="blob" style="width:${r}px;height:${r}px;background:${c}"></div>`, $s), r, x, y }));
  $s.appendChild($w);
  const g = document.getElementById('grain').getContext('2d'); const id = g.createImageData(270, 480);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); css(document.getElementById('grain'), { width: '1080px', height: '1920px', imageRendering: 'pixelated' });
  // blobs sit behind the camera's world: they drift on their own, follow the camera at 35 % (parallax) and breathe on the beat
  const bg = (t, c = { x: 0, y: 0, s: 1, r: 0 }) => blobs.forEach((b, i) => b.n.style.transform =
    `translate(${b.x - b.r / 2 + Math.sin(t * .35 + i * 2) * 70 + c.x * .35}px, ${b.y - b.r / 2 + Math.cos(t * .3 + i) * 60 + c.y * .35}px) scale(${1 + (c.s - 1) * .4 + beat(t) * .05})`);

  // ---- music beat grid (window.BEATS: [{t, d}] in video seconds, d = downbeat) ----
  // beat(t): 0..1 pulse that snaps up on each beat and decays (downbeats twice as strong)
  function beat(t) { const B = window.BEATS || []; let v = 0; for (const b of B) { if (b.t > t) break; const k = Math.exp(-(t - b.t) * 7); v = Math.max(v, k * (b.d ? 1 : .5)); } return v; }
  const nextBeat = (t, down = false) => { for (const b of window.BEATS || []) if (b.t >= t && (!down || b.d)) return b.t; return t; };

  // ---- camera: never still. A slow handheld drift + a slow push, eased moves between poses the scene asks for,
  // and a small zoom kick on every beat of the music. Scene poses: SCENE.cam = [[t, dur, x, y, s, rot], ...]
  function camera(t) {
    const K = (window.SCENE && window.SCENE.cam) || [];
    let x = 0, y = 0, s = 1, r = 0;
    // a key with a focus point [.., fx, fy] is a zoom-through: that world point slides to screen centre while the camera dives in
    for (const [t0, d, X, Y, S, R, fx, fy] of K) {
      const k = eio(P(t, t0, d));
      if (fx === undefined) { x = lerp(x, X, k); y = lerp(y, Y, k); s = lerp(s, S, k); r = lerp(r, R, k); continue; }
      const qx = 540 + x + s * (fx - 540), qy = 960 + y + s * (fy - 960);
      s = s * Math.pow(S / s, k); r = lerp(r, R, k);
      x = lerp(qx, 540, k) - 540 - s * (fx - 540); y = lerp(qy, 960, k) - 960 - s * (fy - 960);
    }
    if (window.SCENE && window.SCENE.still) return { x, y, s, r };   // v3: the camera only moves when the scene asks it to
    const calm = 1 / Math.max(1, s * s * .5);
    x += (Math.sin(t * .53) * 16 + Math.sin(t * 1.31 + 1) * 5) * calm;  y += (Math.cos(t * .41) * 14 + Math.sin(t * 1.17) * 4) * calm;
    r += Math.sin(t * .37 + .5) * .55 * calm;
    const m = 1.035 + .025 * Math.sin(t * .29) + beat(t) * .018;      // breathing + beat kick, about the screen centre
    x *= m; y *= m; s *= m;
    return { x, y, s, r };
  }
  const applyCam = c => { $w.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${c.r}deg) scale(${c.s})`; };

  // ---- kinetic text: split into words; each word slides up out of a mask with a little tilt ----
  const words = (txt, cls = '', style = '') => txt.split(' ').map(w => `<span class="wm"><span class="w ${cls}" style="${style}">${w}</span></span>`).join(' ');
  const rise = (n, t, t0, d = .5, out = null) => {          // n = the .w inside a .wm mask
    const k = eo(P(t, t0, d)), ko = out ? eio(P(t, out, .35)) : 0;
    n.style.transform = `translateY(${(1 - k) * 110 - ko * 110}%) rotate(${(1 - k) * 8}deg)`;
  };
  // a gentle float for anything resting on screen
  const float = (t, seed = 0, a = 10) => `translate(${Math.sin(t * 1.1 + seed) * a * .6}px, ${Math.cos(t * .9 + seed * 1.7) * a}px) rotate(${Math.sin(t * .7 + seed) * a * .08}deg)`;

  // phone with an app recording on its screen
  function phone() {
    const n = el(`<div id="phone"><div id="pshadow"></div><div id="pbody"></div><div id="screen">
      <div id="status"><span>11:40</span><span>▮▮▮</span></div><div id="island"></div><img id="app"><div id="tap"></div><div id="glare"></div></div></div>`);
    const img = n.querySelector('#app'), tap = n.querySelector('#tap'), status = n.querySelector('#status');
    const sc = document.createElement('canvas'); sc.width = 4; sc.height = 1; const sx = sc.getContext('2d');
    let meta = null, dir = null, cur = null;
    return {
      n,
      load: async shot => { dir = `${window.ROOT}/${shot}`; meta = await (await fetch(`${dir}/meta.json`)).json(); return meta; },
      mark: name => meta.events.find(e => e.k === 'mark' && e.name === name).t,
      events: () => meta.events,
      frame: async st => {             // show the recording at its own time st
        let f = meta.frames[0]; for (const fr of meta.frames) { if (fr.t <= st) f = fr; else break; }
        const src = `${dir}/${f.f}`; if (src === cur) return; cur = src;
        await new Promise(r => { img.onload = r; img.onerror = r; img.src = src; });
        try { sx.drawImage(img, 0, 0, img.naturalWidth, 12, 0, 0, 4, 1); const d = sx.getImageData(1, 0, 1, 1).data; status.style.background = `rgb(${d[0]},${d[1]},${d[2]})`;
          status.style.color = (0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2]) < 140 ? '#fff' : '#0b0b0b'; } catch (e) {}
      },
      tap: (k, x, y) => { tap.style.opacity = k > 0 && k < 1 ? (k < .25 ? k * 4 : (1 - k) / .75) : 0; tap.style.left = x + 'px'; tap.style.top = (44 + y) + 'px'; tap.style.transform = `scale(${.6 + k * .9})`; },
      place: (cx, cy, s, rot = 0) => { n.style.transform = `translate(${cx - 208}px, ${cy - 435}px) rotate(${rot}deg) scale(${s})`; },
    };
  }

  // ---- shared brand bits: top label, green wipe, end card ----
  const label = name => el(`<div class="label" style="z-index:40"><img src="assets/kibeti_logo.jpg">KIBETI · ${name}</div>`, $s);   // pinned: outside the camera
  function endCard() {
    const N = {};
    N.wipe = el(`<div id="wipe"></div>`);
    N.rings = [0, 1, 2].map(i => el(`<div class="ring"></div>`));
    N.logo = el(`<img class="abs" src="assets/kibeti_logo.jpg" style="left:420px;top:560px;width:240px;height:240px;border-radius:56px;box-shadow:0 24px 60px rgba(0,0,0,.35)">`);
    N.name = el(`<div class="center" style="top:850px;font-size:130px;font-weight:800;color:#fff;letter-spacing:-4px">Kibeti</div>`);
    N.tag = el(`<div class="center serif" style="top:1010px;font-size:54px;color:var(--paper)">Money, with someone in your corner.</div>`);
    N.cta = el(`<div class="cta" style="top:1200px">Start free <span>→</span></div>`);
    N.url = el(`<div class="center" style="top:1390px;font-size:42px;color:var(--paper);opacity:.9;letter-spacing:.5px">kibeti.mwalimubiashara.com</div>`);
    N.ctap = el(`<div class="abs" style="width:90px;height:90px;border-radius:50%;background:rgba(255,255,255,.35);box-shadow:0 0 0 5px rgba(255,255,255,.9);left:700px;top:1240px;opacity:0"></div>`);
    // T = when the logo lands (voice says "Start free on Kibeti" from about T+.3); wipe grows from (wx, wy) at T0
    N.render = (t, T0, T, wx = 540, wy = 960) => {
      show(N.wipe, t > T0); css(N.wipe, { left: wx + 'px', top: wy + 'px', transform: `scale(${eio(P(t, T0, .7)) * 480})` });
      N.rings.forEach((r, i) => { const k = P(t, T + .1 + i * .18, 1.4); show(r, k > 0 && k < 1); r.style.transform = `scale(${.4 + eo(k) * 3.2})`; r.style.opacity = (1 - k) * .5; });
      const lg = spring(P(t, T, .9)); show(N.logo, t > T - .1);
      N.logo.style.transform = `scale(${lg}) rotate(${(1 - lg) * -12 + Math.sin(t * 1.3) * 2}deg) translateY(${Math.sin(t * 1.6) * 8}px)`; N.logo.style.opacity = clamp(lg * 2);
      [N.name, N.tag, N.url].forEach((n, i) => { show(n, t > T - .3); pop(n, t, T + [.3, .55, 1.3][i], .5); });
      show(N.cta, t > T + .8); const kc2 = back(P(t, T + .95, .5), 2), press = P(t, T + 2.45, .35), pulse = t > T + 1.6 ? 1 + .03 * Math.sin((t - T - 1.6) * 5) : 1;
      N.cta.style.opacity = clamp(P(t, T + .95, .5) * 3);
      N.cta.style.transform = `translateX(-50%) scale(${kc2 * pulse * (1 - .06 * Math.sin(Math.PI * press))})`;
      const ktap = P(t, T + 2.4, .6); N.ctap.style.opacity = ktap > 0 && ktap < 1 ? 1 - ktap : 0; N.ctap.style.transform = `scale(${.5 + ktap})`;
    };
    N.cues = (cue, T0, T) => { cue(T0, 'whoosh_big', -3); cue(T - .15, 'whoosh_soft', -6); cue(T + .05, 'chime', -3); cue(T + .95, 'pop', -5); cue(T + 2.45, 'tap', -2); };
    return N;
  }

  // voiceover word times: W(line, wordIndex) / E(line) = when that word starts / the line ends, in video seconds
  const vo = VS => ({ W: (l, i) => VS[l] + window.VOL[l].words[i].t, E: l => { const w = window.VOL[l].words; return VS[l] + w[w.length - 1].e; } });
  // ---- music-first timing ----
  // B(n): time of beat n, counted from the first downbeat of the music in the video (fractions allowed: B(4.5))
  const grid = () => {
    const bs = window.BEATS || [], i0 = Math.max(0, bs.findIndex(b => b.d));
    const T = bs.slice(i0).map(b => b.t), per = T.length > 1 ? (T[T.length - 1] - T[0]) / (T.length - 1) : .625;
    const at = k => k < 0 ? T[0] + k * per : k < T.length ? T[k] : T[T.length - 1] + (k - T.length + 1) * per;
    const B = n => { const k = Math.floor(n); return at(k) + (n - k) * (at(k + 1) - at(k)); }; B.per = per; return B;
  };
  // voiceover phrases placed on the music: each entry [line, firstWord, lastWord, time the first word should start].
  // Returns W(line, word) in video time plus the audio cues (slices of the line's wav, cut in the middle of the pauses).
  const voPlace = (list, cue) => {
    const L = window.VOL, ent = list.map(([l, w0, w1, at]) => {
      const ws = L[l].words, prevE = w0 > 0 ? ws[w0 - 1].e : 0, nextT = w1 < ws.length - 1 ? ws[w1 + 1].t : ws[w1].e + .3;
      // cut in the middle of the pauses either side (Whisper's word edges can run late, so never trim close to a word)
      const a0 = w0 > 0 ? (prevE + ws[w0].t) / 2 : 0, a1 = w1 < ws.length - 1 ? (ws[w1].e + nextT) / 2 : ws[w1].e + .35;
      return { l, w0, w1, at, a0, a1, off: at - ws[w0].t };
    });
    ent.forEach(e => cue && cue({ t: +(e.at - (L[e.l].words[e.w0].t - e.a0)).toFixed(3), s: 'vo' + e.l, g: 0, a0: +e.a0.toFixed(3), a1: +e.a1.toFixed(3) }));
    const W = (l, i) => { const e = ent.find(e => e.l === l && i >= e.w0 && i <= e.w1); return L[l].words[i].t + e.off; };
    const E = (l, i) => { const e = ent.find(e => e.l === l && i >= e.w0 && i <= e.w1); return L[l].words[i].e + e.off; };
    return { W, E };
  };

  // piecewise-linear map from video time to recording time: [[videoT, recT], ...]; .inv maps back (for tap sounds)
  const timemap = M => { const f = t => { if (t <= M[0][0]) return M[0][1]; for (let i = 1; i < M.length; i++) if (t <= M[i][0]) { const [a, b] = [M[i - 1], M[i]]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); } return M[M.length - 1][1]; };
    f.inv = s => { for (let i = 1; i < M.length; i++) if (s <= M[i][1] && s >= M[i - 1][1] && M[i][1] > M[i - 1][1]) { const [a, b] = [M[i - 1], M[i]]; return lerp(a[0], b[0], (s - a[1]) / (b[1] - a[1])); } return null; }; return f; };
  // the nearest beat to t (within win s), for snapping camera moves and transitions onto the music
  const snap = (t, win = .3, down = false) => { let best = t, bd = win; for (const b of window.BEATS || []) { if (down && !b.d) continue; const d = Math.abs(b.t - t); if (d < bd) { bd = d; best = b.t; } } return best; };

  // ---- colour field behind everything (Fresco-style scene colours). Swap it only while a wipe covers the screen.
  const $f = document.createElement('div'); $f.id = 'field'; $s.insertBefore($f, $s.firstChild);
  const field = (c, blobsOn = true) => { $f.style.background = c; blobs.forEach(b => b.n.style.display = blobsOn ? '' : 'none'); };

  // ---- odometer: digit columns that roll (slot-machine style). fmt like '000,000'; lead = hide leading zeros
  function odometer(parent, fmt, cls = 'big', style = '') {
    const n = el(`<div class="odo ${cls}" style="${style}"></div>`, parent);
    const cols = [...fmt].map(ch => ch === '0' ? (() => { const c = el(`<span class="oc"><span class="os">${'01234567890'.split('').map(d => `<i>${d}</i>`).join('')}</span></span>`, n); return { c, s: c.firstChild }; })()
      : { c: el(`<span class="ox">${ch}</span>`, n), sep: true });
    const digits = cols.filter(c => !c.sep), places = digits.length;
    n.set = v => {
      let p = places - 1; const mag = Math.max(1, Math.floor(Math.log10(Math.max(1, v))) + 1);
      cols.forEach((c, i) => {
        if (c.sep) { const nextDigit = cols.slice(i + 1).filter(x => !x.sep).length; c.c.style.opacity = nextDigit < mag ? 1 : 0; c.c.style.display = nextDigit < mag ? '' : 'none'; return; }
        // true odometer: a column turns only while every column to its right is rolling over from 9 to 0
        const u = Math.pow(10, p), d = Math.floor(v / u) % 10, rem = v - Math.floor(v / u) * u;
        const pos = d + (p === 0 ? v - Math.floor(v) : Math.max(0, rem - (u - 1)));
        c.s.style.transform = `translateY(${-pos / 11 * 100}%)`;
        const vis = p < mag; c.c.style.display = vis ? '' : 'none'; p--;
      });
    };
    return n;
  }

  // ---- cursor (Google-Vids style): an arrow that glides between points and clicks with a ripple
  function cursor() {
    const n = el(`<div class="cur"><svg viewBox="0 0 40 48" width="64" height="77"><path d="M4 2 L4 38 L13 29.5 L19.5 44 L26 41 L19.6 27 L32 27 Z" fill="#1C1B17" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg><div class="rip"></div></div>`);
    const rip = n.querySelector('.rip');
    // path: [[t, x, y], ...] (eased between), clicks: [t, ...]
    n.go = (t, path, clicks = []) => {
      let x = path[0][1], y = path[0][2];
      for (let i = 1; i < path.length; i++) { const [t0] = path[i - 1], [t1, X, Y] = path[i]; if (t >= t0) { const k = eio(P(t, t0, t1 - t0)); x = lerp(path[i - 1][1], X, k); y = lerp(path[i - 1][2], Y, k); } }
      let press = 0, r = -1; for (const c of clicks) { const k = (t - c) / .45; if (k >= 0 && k < 1) { r = k; press = Math.sin(Math.PI * clamp(k * 3)); } }
      n.style.transform = `translate(${x}px, ${y}px) scale(${1 - press * .18})`;
      rip.style.opacity = r >= 0 ? (1 - r) * .9 : 0; rip.style.transform = `scale(${.2 + eo(clamp(r)) * 1.4})`;
    };
    return n;
  }

  // blurred colour orbs behind a scene (glass panels frost them); drift(t, on) moves them
  const orbs = (list, op = 1) => {
    const os = list.map(([c, d, x, y]) => { const n = el(`<div class="dot orb" style="width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px;left:${x}px;top:${y}px;background:${c};opacity:${op}"></div>`); $w.insertBefore(n, $w.firstChild); return n; });
    os.drift = (t, on) => os.forEach((o, i) => { show(o, on); if (on) o.style.transform = `translate(${Math.sin(t * .5 + i * 2) * 90}px, ${Math.cos(t * .4 + i) * 110}px) scale(${1 + .1 * Math.sin(t * .7 + i) + beat(t) * .04})`; });
    return os;
  };

  // end card v2 (green field): four brand dots fly together, logo springs in, "Kibeti", store badges, "DOWNLOAD NOW".
  // render(t, t6) with t6 = the downbeat the green field arrives on; the voice says "Download Kibeti now." about a beat later
  function storeEnd() {
    const N = {}, dot = (d, c) => el(`<div class="dot" style="width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px;background:${c}"></div>`);
    N.orbs = orbs([['#E9B949', 420, 300, 760], ['#7FC08F', 520, 820, 1250], ['#174A2D', 560, 760, 420]], .55);
    N.logo = el(`<img class="abs" src="assets/kibeti_logo.jpg" style="left:400px;top:600px;width:280px;height:280px;border-radius:66px;box-shadow:0 30px 70px rgba(0,0,0,.35)">`);
    N.name = el(`<div class="center" style="top:930px;font-size:110px;font-weight:800;color:#fff;letter-spacing:-3px">Kibeti</div>`);
    N.badges = [
      `<svg width="44" height="48" viewBox="0 0 44 48"><path d="M3 2 L26 24 L3 46 Q1 45 1 42 V6 Q1 3 3 2Z" fill="#34A853"/><path d="M3 2 L33 19 L26 24Z" fill="#FBBC04"/><path d="M3 46 L33 29 L26 24Z" fill="#EA4335"/><path d="M33 19 L42 24 L33 29 L26 24Z" fill="#4285F4"/></svg><span><small>GET IT ON</small>Google Play</span>`,
      `<svg width="46" height="46" viewBox="0 0 46 46"><rect width="46" height="46" rx="11" fill="#1A8CFF"/><path d="M23 9 L13 32 M23 9 L33 32 M10 27 H36" stroke="#fff" stroke-width="4.2" stroke-linecap="round" fill="none"/></svg><span><small>Download on the</small>App Store</span>`]
      .map((h, i) => el(`<div class="badge glass dark" style="left:${i ? 556 : 160}px;top:1130px">${h}</div>`));
    N.dl = el(`<div class="center" style="top:1290px;font-size:34px;font-weight:700;letter-spacing:6px;color:rgba(244,239,228,.8)">DOWNLOAD NOW</div>`);
    N.conv = ['#E9B949', '#F4EFE4', '#C9573C', '#A9BFA0'].map(c => dot(90, c));
    N.render = (t, t6) => {
      const on = t >= t6 - .05; N.orbs.drift(t, on);
      [N.logo, N.name, N.dl, ...N.badges, ...N.conv].forEach(n => show(n, on)); if (!on) return;
      const T = t6 + .45;
      N.conv.forEach((d, i) => { const k = eio(P(t, t6, .5)); const a = i * Math.PI / 2 + .6;
        css(d, { left: 540 + Math.cos(a) * 700 * (1 - k) + 'px', top: 740 + Math.sin(a) * 700 * (1 - k) + 'px' }); d.style.transform = `scale(${1 - P(t, T - .05, .15)})`; });
      const lg = spring(P(t, T, .9)); N.logo.style.opacity = clamp(lg * 2);
      N.logo.style.transform = `scale(${lg}) rotate(${(1 - lg) * -14 + Math.sin(t * 1.3) * 1.5}deg) translateY(${Math.sin(t * 1.6) * 6}px)`;
      const kn = eo(P(t, T + .45, .5)); N.name.style.opacity = kn; N.name.style.transform = `translateY(${(1 - kn) * 50}px)`;
      N.badges.forEach((g, i) => { const k = back(P(t, T + .85 + i * .15, .5), 1.8); g.style.opacity = clamp(k * 2); g.style.transform = `translateY(${(1 - k) * 60}px) scale(${.9 + .1 * k})`; });
      const kd = P(t, T + 1.35, .5); N.dl.style.opacity = eo(kd) * .9; N.dl.style.letterSpacing = lerp(16, 6, eo(kd)) + 'px';
    };
    N.cues = (cue, t6) => { cue(t6 + .2, 'whoosh_soft', -8); cue(t6 + .45, 'chime', -5); cue(t6 + 1.2, 'pop', -7); cue(t6 + 1.35, 'pop2', -7); cue(t6 + 1.85, 'tick', -8); };
    return N;
  }

  // a stage word that counts up a number, KES style
  const money = v => 'KES ' + Math.round(v).toLocaleString('en-US');

  window.PROMO = { orbs, storeEnd, $s, $w, clamp, lerp, P, eo, eio, back, spring, el, css, show, pop, bg, phone, money, beat, nextBeat, snap, grid, voPlace, field, odometer, cursor, vo, timemap, camera, words, rise, float, label, endCard,
    scene: def => { window.SCENE = def; window.compReady = (async () => { await document.fonts.ready; if (def.init) await def.init(); return true; })(); } };
  window.renderFrame = async t => { const c = camera(t); if (window.SCENE.still) { blobs.forEach(b => b.n.style.display = 'none'); document.getElementById('grain').style.display = 'none'; } else bg(t, c); await window.SCENE.render(t); applyCam(c); return true; };
})();
