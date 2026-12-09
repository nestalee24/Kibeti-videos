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
  const el = (html, parent = $s) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const n = d.firstElementChild; parent.appendChild(n); return n; };
  const css = (n, o) => { for (const k in o) n.style[k] = o[k]; };
  // pop-in for a word/element: scale up with overshoot, small rise
  const pop = (n, t, t0, d = .45, out = null) => {
    const k = P(t, t0, d), ko = out ? P(t, out, .3) : 0;
    n.style.opacity = clamp(k * 3) * (1 - ko);
    n.style.transform = `translateY(${(1 - eo(k)) * 40 - eo(ko) * 40}px) scale(${lerp(.55, 1, back(k, 2.2))})`;
  };

  // background: cream, three soft drifting colour fields, paper grain
  const blobs = [['#CFE0C7', 720, 160, 260], ['#F2CDB4', 640, 820, 1500], ['#E9DDC0', 560, 120, 1180]]
    .map(([c, r, x, y]) => ({ n: el(`<div class="blob" style="width:${r}px;height:${r}px;background:${c}"></div>`), r, x, y }));
  const g = document.getElementById('grain').getContext('2d'); const id = g.createImageData(270, 480);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); css(document.getElementById('grain'), { width: '1080px', height: '1920px', imageRendering: 'pixelated' });
  const bg = t => blobs.forEach((b, i) => b.n.style.transform = `translate(${b.x - b.r / 2 + Math.sin(t * .35 + i * 2) * 60}px, ${b.y - b.r / 2 + Math.cos(t * .3 + i) * 50}px)`);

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

  // a stage word that counts up a number, KES style
  const money = v => 'KES ' + Math.round(v).toLocaleString('en-US');

  window.PROMO = { $s, clamp, lerp, P, eo, eio, back, spring, el, css, pop, bg, phone, money,
    scene: def => { window.SCENE = def; window.compReady = (async () => { await document.fonts.ready; if (def.init) await def.init(); return true; })(); } };
  window.renderFrame = async t => { bg(t); await window.SCENE.render(t); return true; };
})();
