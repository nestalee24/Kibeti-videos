// Records a shot of the real Kibeti app: CDP screencast frames (3x) + a log of taps, swipes and marks.
// usage: node recorder.js <profileDir> <shotsFile.js> <shotName> <outDir>
const fs = require('fs'), path = require('path');
const { launch, login, nameUser, APP, tapText, tapSel } = require('./common');
const [profile, shotsFile, shotName, outDir] = process.argv.slice(2);
const SHOTS = require(path.resolve(shotsFile));
(async () => {
  const spec = SHOTS[shotName]; if (!spec) throw new Error('no shot ' + shotName);
  fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir + '/f', { recursive: true });
  const DSF = 2.5; const { ctx, page } = await launch(profile, { dsf: DSF });
  const W = 390, H = 800; await page.setViewportSize({ width: W, height: H });
  if (spec.prep) await spec.prep(page);
  else { await page.goto(APP, { waitUntil: 'load' }); await page.waitForTimeout(4500); }
  const cdp = await ctx.newCDPSession(page);
  const frames = []; let n = 0; const log = []; let t0 = null;
  const now = () => Date.now() / 1000;
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    const f = `f/${String(n++).padStart(6, '0')}.jpg`; fs.writeFileSync(`${outDir}/${f}`, Buffer.from(data, 'base64'));
    frames.push({ f, t: metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const settle = ms => page.waitForTimeout(ms);
  const api = {
    page, login: () => login(page), name: () => nameUser(page),
    wait: ms => settle(ms),
    mark: name => log.push({ k: 'mark', name, t: now() }),
    // finger arrives (approach), presses, releases
    async tap(target, opts = {}) {
      const h = typeof target === 'string' ? await tapText(page, target, opts.nth || 0)
        : await tapSel(page, target.sel, target.text, target.nth || 0);
      log.push({ k: 'tap', x: h.x, y: h.y, t: now() + (opts.approach ?? 0.45), label: typeof target === 'string' ? target : (target.text || target.sel) });
      await settle((opts.approach ?? 0.45) * 1000);
      await page.mouse.move(h.x, h.y); await page.mouse.down(); await settle(90); await page.mouse.up();
      await settle(opts.after ?? 900); return h;
    },
    async type(sel, text, opts = {}) {
      const loc = page.locator(sel).filter({ visible: true }).first(); const b = await loc.boundingBox();
      if (!opts.focused) { await api.tap({ sel }, { after: 250 }); }
      if (opts.clear !== false) { await loc.fill(''); }
      log.push({ k: 'type', t: now(), x: b.x + b.width / 2, y: b.y + b.height / 2, n: text.length });
      for (const ch of text) { await page.keyboard.type(ch); await settle(opts.cps ? 1000 / opts.cps : 85 + Math.random() * 90); }
      log.push({ k: 'typed', t: now() }); await settle(opts.after ?? 500);
    },
    // smooth finger swipe that scrolls the active screen by dy px over dur ms
    async scroll(dy, dur = 900, sel) {
      const box = await page.evaluate(([dy, sel]) => {
        const el = sel ? document.querySelector(sel) : null;
        const scrollable = e => e && e.scrollHeight > e.clientHeight + 10 && /(auto|scroll)/.test(getComputedStyle(e).overflowY);
        let s = null;
        if (el) { s = el; while (s && !scrollable(s)) s = s.parentElement; }
        if (!s) { for (const y of [400, 300, 520, 220]) { let h = document.elementFromPoint(195, y); while (h && !scrollable(h)) h = h.parentElement; if (h) { s = h; break; } } }
        if (!s) s = document.scrollingElement;
        window.__kbScroll = s; const r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
      }, [dy, sel || null]);
      const fy = box.y + Math.min(box.h * 0.3, 180) * Math.sign(dy);
      log.push({ k: 'swipe', t: now(), dur: dur / 1000, x: box.x + 30, y0: fy, y1: fy - Math.sign(dy) * Math.min(Math.abs(dy) * 0.6, 260) });
      await page.evaluate(([dy, dur]) => new Promise(res => { const s = window.__kbScroll, a = s.scrollTop, st = performance.now();
        const f = now => { const k = Math.min((now - st) / dur, 1), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; s.scrollTop = a + dy * e; k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }), [dy, dur]);
      await settle(350);
    },
    eval: (fn, arg) => page.evaluate(fn, arg),
    // record an element's on-screen rectangle for compositor highlights (no tap)
    async rect(name, target) {
      const loc = typeof target === 'string' ? page.locator('button,[onclick],[role=button],.k2-row,div').filter({ visible: true }).filter({ hasText: target }).last()
        : page.locator(target.sel).filter({ visible: true }).nth(target.nth || 0);
      const b = await loc.boundingBox().catch(() => null);
      if (b) log.push({ k: 'rect', name, t: now(), x: b.x, y: b.y, w: b.width, h: b.height });
    },
    // rectangle of the smallest visible on-top element whose text matches exactly (trimmed)
    async rectText(name, txt) {
      const r = await page.evaluate(txt => {
        const c = [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && b.top >= 0 && b.bottom <= innerHeight && e.innerText && e.innerText.replace(/\s+/g, ' ').trim().endsWith(txt); });
        const ok = c.filter(e => { const b = e.getBoundingClientRect(); const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return h && (e === h || e.contains(h)); });
        ok.sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height);
        let e = ok[0]; if (!e) return null; while (e.parentElement && e.parentElement.innerText.replace(/\s+/g, ' ').trim().endsWith(txt) && e.parentElement.getBoundingClientRect().height < 70) e = e.parentElement;
        const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height };
      }, txt);
      if (r) log.push({ k: 'rect', name, t: now(), ...r });
    },
    async tapIf(target, opts) { try { return await api.tap(target, opts); } catch (e) { return null; } },
    // tap a <select>, then choose a value (native pickers are not drawn in headless Chrome)
    async select(sel, value, opts = {}) {
      await api.tap({ sel }, { after: 350 });
      await page.locator(sel).filter({ visible: true }).first().selectOption(value); await settle(opts.after ?? 700);
    },
    // drag a range input's thumb from its current value to `to` (0..1) over dur ms
    async drag(sel, to, dur = 1200) {
      const loc = page.locator(sel).filter({ visible: true }).first(); await loc.scrollIntoViewIfNeeded();
      const b = await loc.boundingBox();
      const cur = await loc.evaluate(e => (e.value - (e.min || 0)) / ((e.max || 100) - (e.min || 0)));
      const pad = 12, x0 = b.x + pad + (b.width - 2 * pad) * cur, x1 = b.x + pad + (b.width - 2 * pad) * to, y = b.y + b.height / 2;
      log.push({ k: 'tap', x: x0, y, t: now() + 0.45, label: 'drag-start' });
      await settle(450); await page.mouse.move(x0, y); await page.mouse.down();
      log.push({ k: 'swipe', t: now(), dur: dur / 1000, x: x0, x1, y0: y, y1: y });
      const n = Math.max(8, Math.round(dur / 40));
      for (let i = 1; i <= n; i++) { const k = i / n, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; await page.mouse.move(x0 + (x1 - x0) * e, y); await settle(dur / n); }
      await page.mouse.up(); await settle(600);
    },
  };
  if (spec.setup) await spec.setup(api);          // off-camera steps
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: Math.round(W * DSF), maxHeight: Math.round(H * DSF), everyNthFrame: 1 });
  await settle(400); t0 = now(); log.push({ k: 'mark', name: 'start', t: t0 });
  try { await spec.run(api); } catch (e) { await page.screenshot({ path: outDir + '/FAIL.png' }); throw e; }
  log.push({ k: 'mark', name: 'end', t: now() });
  await settle(300); await cdp.send('Page.stopScreencast');
  const base = frames.length ? Math.min(t0, frames[0].t) : t0;
  const meta = { shot: shotName, w: W, h: H, dsf: DSF, frames: frames.map(f => ({ f: f.f, t: +(f.t - base).toFixed(4) })),
    events: log.map(e => ({ ...e, t: +(e.t - base).toFixed(4) })) };
  fs.writeFileSync(`${outDir}/meta.json`, JSON.stringify(meta));
  console.log(shotName, 'frames', frames.length, 'dur', meta.events.at(-1).t.toFixed(2));
  await ctx.close();
})().catch(e => { console.error('FAIL', shotName, e.message); process.exit(1); });
