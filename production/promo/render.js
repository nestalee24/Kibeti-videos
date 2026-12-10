// Render a promo scene. usage:
//   node render.js <sceneId> stills <outDir> t1 t2 ...
//   node render.js <sceneId> video <out.mp4> [from] [to]      (also writes <out>.cues.json)
// env: SHOTS = folder of app recordings, VOL = lines.json of the voiceover (word timings), BEATS = beats.json of the music
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const [id, mode, out, ...rest] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] });
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE', e.message)); page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  const VOL = process.env.VOL && fs.existsSync(process.env.VOL) ? JSON.parse(fs.readFileSync(process.env.VOL, 'utf8')) : null;
  const BEATS = process.env.BEATS && fs.existsSync(process.env.BEATS) ? JSON.parse(fs.readFileSync(process.env.BEATS, 'utf8')).beats : null;
  await page.addInitScript(([root, vol, beats]) => { window.ROOT = root; window.VOL = vol; window.BEATS = beats; }, ['file://' + process.env.SHOTS, VOL, BEATS]);
  await page.goto('file://' + path.join(__dirname, 'index.html'), { waitUntil: 'load' });
  await page.addScriptTag({ path: path.join(__dirname, 'scenes', id + '.js') });
  await page.evaluate(() => window.compReady);
  await page.waitForTimeout(300);
  const dur = await page.evaluate(() => window.SCENE.dur);
  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const t of rest.map(Number)) { await page.evaluate(t => window.renderFrame(t), t); await page.screenshot({ path: `${out}/${id}_${t.toFixed(2)}.jpg`, type: 'jpeg', quality: 85 }); }
  } else {
    const fps = 30, f0 = Math.round(+(rest[0] || 0) * fps), f1 = Math.round(+(rest[1] || dur) * fps);
    const MB = +(process.env.MB || 1);          // motion blur: MB sub-frames per frame, spread over half a frame (180-degree shutter)
    fs.writeFileSync(out + '.cues.json', JSON.stringify({ dur, cues: await page.evaluate(() => window.SCENE.cues) }));
    const vf = MB > 1 ? ['-vf', `tmix=frames=${MB},select='eq(mod(n\\,${MB})\\,${MB - 1})',setpts=N/${fps}/TB`] : [];
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps * MB), '-c:v', 'mjpeg', '-i', '-', ...vf,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const cdp = await page.context().newCDPSession(page);
    for (let f = f0; f < f1; f++) for (let k = 0; k < MB; k++) {
      await page.evaluate(t => window.renderFrame(t), (f + (MB > 1 ? (k / (MB - 1) - .5) * .5 : 0)) / fps);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true });
      if (!ff.stdin.write(Buffer.from(shot.data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close();
})();
