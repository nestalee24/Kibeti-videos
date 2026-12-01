// Long-lived browser you can drive over HTTP: POST a JSON array of steps to :7311.
const http = require('http'), fs = require('fs'); const { launch, login, nameUser, APP, locate, tapText, tapSel } = require('./common');
const PROFILE = process.argv[2], SHOTS = process.argv[3];
(async () => {
  const { page } = await launch(PROFILE, { dsf: 1 });
  await page.goto(APP, { waitUntil: 'load' }); await page.waitForTimeout(5000);
  const list = () => page.evaluate(() => [...document.querySelectorAll('button,a,[onclick],input,select,textarea,[role=button]')].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0 && s.visibility != 'hidden' && s.opacity != '0'; })
    .map(e => { const r = e.getBoundingClientRect(); return `${e.tagName}${e.id ? '#' + e.id : ''} @${Math.round(r.x + r.width / 2)},${Math.round(r.y + r.height / 2)} ${(e.placeholder || e.innerText || e.value || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50)}`; }).join('\n'));
  http.createServer(async (req, res) => {
    let body = ''; req.on('data', d => body += d); req.on('end', async () => {
      const out = [];
      try {
        for (const st of JSON.parse(body)) {
          const [k, ...r] = st.split(':'); const v = r.join(':');
          try {
            if (k == 'c') { await page.click(v, { timeout: 5000 }); await page.waitForTimeout(1200); }
            else if (k == 'f') { const i = v.indexOf('=>'); await page.fill(v.slice(0, i), v.slice(i + 2)); }
            else if (k == 't') { const [txt, n] = v.split('#'); const h = await tapText(page, txt, +(n || 0)); await page.mouse.click(h.x, h.y); out.push(`tap ${txt} @${Math.round(h.x)},${Math.round(h.y)}`); await page.waitForTimeout(1200); }
            else if (k == 'b') { const [sel, txt, n] = v.split('|'); const h = await tapSel(page, sel, txt, +(n || 0)); await page.mouse.click(h.x, h.y); out.push(`tap ${v} @${Math.round(h.x)},${Math.round(h.y)}`); await page.waitForTimeout(1200); }
            else if (k == 'scroll') { const [sel, dy] = v.split('|'); await page.evaluate(([sel, dy]) => { const e = document.querySelector(sel); const b = e.closest('.screen-body') || e; b.scrollTop += +dy; }, [sel, dy]); await page.waitForTimeout(500); }
            else if (k == 'w') await page.waitForTimeout(+v);
            else if (k == 's') await page.screenshot({ path: `${SHOTS}/${v}.png` });
            else if (k == 'S') await page.screenshot({ path: `${SHOTS}/${v}.png`, fullPage: true });
            else if (k == 'e') out.push(String(await page.evaluate(v)));
            else if (k == 'l') out.push(await list());
            else if (k == 'login') await login(page);
            else if (k == 'name') await nameUser(page);
            else if (k == 'reload') { await page.goto(APP, { waitUntil: 'load' }); await page.waitForTimeout(5000); }
          } catch (e) { out.push('ERR ' + st + ' ' + e.message.split('\n')[0]); }
        }
      } catch (e) { out.push('BAD ' + e.message); }
      res.end(out.join('\n') + '\n');
    });
  }).listen(7311, () => console.log('ready'));
})();
