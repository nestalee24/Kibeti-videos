// Render the composition. usage:
//   node render.js <edit.json> stills <outDir> t1 t2 ...        -> PNG stills for review
//   node render.js <edit.json> video <out.mp4> <fromSec> <toSec> -> H.264 segment (no audio)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const [editPath, mode, out, ...rest] = process.argv.slice(2);
(async () => {
  const EDIT = JSON.parse(fs.readFileSync(editPath, 'utf8'));
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] });
  const DSF = +(process.env.DSF || 2);   // 2 => 3840x2160 (4K UHD)
  // 4K: a native 3840x2160 viewport with the 1920x1080 stage scaled up by CSS, so everything is drawn crisply at 4K
  // and the fast capture path works (capturing a 2x device-scale page is ~4x slower).
  const page = await b.newPage({ viewport: { width: 1920 * DSF, height: 1080 * DSF }, deviceScaleFactor: 1 });
  await page.addInitScript(s => { window.STAGE_SCALE = s; document.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style'); st.textContent = `html,body{width:${1920 * s}px!important;height:${1080 * s}px!important}#stage{width:1920px;height:1080px;right:auto;bottom:auto;transform:scale(${s});transform-origin:0 0}` + (window.__NOPAPER ? '#paperBack,#paperFront{display:none}' : ''); document.head.appendChild(st); }); }, DSF);
  await page.addInitScript(e => { window.EDIT = e; }, EDIT);
  if (process.env.NOPAPER) await page.addInitScript(() => { window.__NOPAPER = 1; });
  if (process.env.NOCAPS) await page.addInitScript(() => { window.__NOCAPS = 1; });
  await page.goto('file://' + path.join(__dirname, 'index.html'), { waitUntil: 'load' });
  await page.evaluate(() => window.compReady);
  await page.waitForTimeout(500);
  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const t of rest.map(Number)) {
      await page.evaluate(t => window.renderFrame(t), t);
      await page.screenshot({ path: `${out}/t_${t.toFixed(2)}.jpg`, type: 'jpeg', quality: 88 });
    }
  } else {
    const fps = EDIT.fps || 30; const f0 = Math.round(+rest[0] * fps), f1 = Math.round(+rest[1] * fps);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', process.env.X264_PRESET || 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const cdp = await page.context().newCDPSession(page);
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      await page.evaluate(t => window.renderFrame(t), f / fps);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true, captureBeyondViewport: false });
      const buf = Buffer.from(shot.data, 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - f0) % 300 === 0) console.log(`${path.basename(out)} frame ${f - f0}/${f1 - f0} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
