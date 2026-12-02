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
  const page = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DSF });
  await page.addInitScript(e => { window.EDIT = e; }, EDIT);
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
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      await page.evaluate(t => window.renderFrame(t), f / fps);
      const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - f0) % 300 === 0) console.log(`${path.basename(out)} frame ${f - f0}/${f1 - f0} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
