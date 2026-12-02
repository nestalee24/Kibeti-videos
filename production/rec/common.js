// Shared browser setup for exploring and recording the Kibeti app.
const { chromium } = require('playwright');
const APP = 'file:///home/user/Kibeti-videos/src/kibeti.html';
async function launch(profileDir, { dsf = 4 } = {}) {
  const ctx = await chromium.launchPersistentContext(profileDir, {
    args: [`--force-device-scale-factor=${dsf}`],   // makes CDP screencast frames full device resolution
    viewport: { width: 390, height: 844 }, deviceScaleFactor: dsf, isMobile: true, hasTouch: true,
    timezoneId: 'Africa/Nairobi', locale: 'en-KE',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  // Morning in Nairobi so the app greets "Good morning"; time keeps flowing.
  await page.clock.install({ time: new Date('2026-12-01T11:40:00+03:00') });
  await page.addInitScript(() => {
    // Hide the developer-only testing link so it never appears on camera.
    const st = document.createElement('style'); st.textContent = '#kbtest-clear,button.tst[data-a=test]{display:none!important} .kb-msg:has(.kbw-dots){display:none!important}';
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
  });
  return { ctx, page };
}
async function login(page) {
  const pw = await page.evaluate(() => SINGLE_LOGIN_PASSWORD);
  await page.evaluate(pw => { document.getElementById('pwd-input').value = pw; checkPwd(); }, pw);
  await page.waitForTimeout(3500);
  await nameUser(page);
}
async function nameUser(page) {
  await page.evaluate(() => { try { _currentUser.name = 'Wanjiru Kamau'; _currentUser.initials = 'WK'; REP_NAME = 'Wanjiru Kamau'; } catch (e) {} });
}
module.exports = { launch, login, nameUser, APP };
// Find the centre of the smallest visible, clickable element whose text contains `txt` (nth match, top-to-bottom).
async function locate(page, txt, nth = 0, mark = false) {
  return page.evaluate(([txt, nth, mark]) => {
    const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!(r.width > 2 && r.height > 2 && r.right > 0 && r.left < innerWidth && s.visibility != 'hidden' && +s.opacity > 0.05 && e.offsetParent !== null)) return false; const sc = e.closest('.screen'); if (sc && !sc.classList.contains('active')) return false; for (let k = e; k; k = k.parentElement) { const ks = getComputedStyle(k); if (ks.display === 'none' || +ks.opacity < 0.05) return false; } return true; };
    const top = (e, x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h) || h.contains(e)); };
    const c = [...document.querySelectorAll('button,a,[onclick],[role=button],label,input,select,textarea,div,span,li')]
      .filter(e => vis(e) && (e.innerText || e.value || e.placeholder || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').includes(txt));
    const minimal = c.filter(e => !c.some(o => o !== e && e.contains(o)));
    const hits = minimal.map(e => { let k = e; while (k && !(k.matches('button,a,[onclick],[role=button],label,input,select,textarea') || getComputedStyle(k).cursor === 'pointer')) k = k.parentElement; return k || e; })
      .filter((e, i, a) => a.indexOf(e) === i)
      .map(e => { const r = e.getBoundingClientRect(); const x = Math.max(r.left + 4, Math.min(r.right - 4, r.left + r.width / 2)), y = Math.max(Math.max(r.top, 0) + 4, Math.min(Math.min(r.bottom, innerHeight) - 4, r.top + r.height / 2)); return { e, x, y, ok: r.bottom > 0 && r.top < innerHeight && top(e, x, y) && y > 64 && y < 760 || top(e, x, y) && (e.closest('#k2-tabbar,.k2-tabbar,nav') || e.id.startsWith('k2-')) }; })
      .sort((a, b) => (b.ok - a.ok) || a.y - b.y || a.x - b.x);
    const h = hits.filter(h => h.ok)[nth] || hits[nth];
    if (!h) return null;
    if (mark) { document.querySelectorAll('[data-kbtap]').forEach(x => x.removeAttribute('data-kbtap')); h.e.setAttribute('data-kbtap', '1'); }
    return { x: h.x, y: h.y, ok: h.ok };
  }, [txt, nth, mark]);
}
module.exports.locate = locate;

// Tap by visible text: scroll into view smoothly if needed, then click centre. Returns tap point.
async function tapText(page, txt, nth = 0) {
  let h = await locate(page, txt, nth, true);
  if (!h) throw new Error('not found: ' + txt);
  if (!h.ok) {
    await page.evaluate(() => document.querySelector('[data-kbtap]').scrollIntoView({ block: 'center', behavior: 'smooth' }));
    await page.waitForTimeout(900);
    h = await page.evaluate(() => { const e = document.querySelector('[data-kbtap]'); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  }
  return h;
}
module.exports.tapText = tapText;

// Tap the nth visible element matching a CSS selector (optionally filtered by text). Scrolls into view if needed.
async function tapSel(page, sel, text, nth = 0) {
  let all = page.locator(sel).filter({ visible: true }); if (text) all = all.filter({ hasText: text });
  await all.first().waitFor({ state: 'visible', timeout: 5000 });
  // prefer matches that are horizontally on screen (carousels duplicate their buttons off-screen)
  const n = await all.count(); const on = [];
  for (let i = 0; i < n; i++) { const bb = await all.nth(i).boundingBox(); if (bb && bb.x + bb.width / 2 > 0 && bb.x + bb.width / 2 < 390) on.push(i); }
  const loc = all.nth(on.length > nth ? on[nth] : nth);
  let b = await loc.boundingBox();
  if (!b || b.y + b.height / 2 < 64 || b.y + b.height / 2 > 760) {
    await loc.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await page.waitForTimeout(900); b = await loc.boundingBox();
  }
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
module.exports.tapSel = tapSel;
