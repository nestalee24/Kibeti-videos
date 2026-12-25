// Shot specifications for the Kibeti walkthrough video.
// from: profile snapshot to start from ('fresh' = brand-new user) · save: snapshot name to store afterwards
// prep(page): off-camera set-up · run(a): on-camera actions (recorded) · marks sync with the narration in the edit.
const { APP, login, nameUser } = require('./common');

const SMS = [
  'SJK4T7XQ2M Confirmed. Ksh1,250.00 paid to NAIVAS SUPERMARKET. on 1/12/26 at 8:05 AM.New M-PESA balance is Ksh23,480.00. Transaction cost, Ksh0.00.',
  'SJK5B2LP9D Confirmed. Ksh350.00 paid to MAMA OKOTH KIBANDA. on 1/12/26 at 10:40 AM.New M-PESA balance is Ksh24,730.00. Transaction cost, Ksh0.00.',
  'SJK6C8RW1F Confirmed. Ksh2,000.00 sent to KPLC PREPAID for account 54012345678 on 1/12/26 at 11:15 AM New M-PESA balance is Ksh21,480.00. Transaction cost, Ksh0.00.',
].join('\n');

const closeSheets = page => page.evaluate(() => document.querySelectorAll('.kb-trap-x').forEach(x => x.offsetParent && x.click()));
async function open(page, { doLogin = true } = {}) {
  await page.goto(APP, { waitUntil: 'load' }); await page.waitForTimeout(4500);
  if (doLogin) {
    await login(page); await page.waitForTimeout(1200);
    for (const txt of ['Roll over to December', 'Skip, let’s get started']) {
      const b = page.locator('button').filter({ visible: true }).filter({ hasText: txt });
      if (await b.count()) { await b.first().click(); await page.waitForTimeout(900); }
    }
    await closeSheets(page);
    await page.evaluate(() => { try { const u = JSON.parse(localStorage.getItem('kibeti_user') || '{}'); u.businessName = 'Wanjiru’s Bakes & Catering'; localStorage.setItem('kibeti_user', JSON.stringify(u)); } catch (e) {} });
    await nameUser(page); await page.evaluate(() => document.getElementById('k2-tab-money').click()); await page.waitForTimeout(400);
    await page.evaluate(() => document.getElementById('k2-tab-today').click()); await page.waitForTimeout(1200);
  }
}
const home = page => open(page);
// on-camera navigation: bottom tab, then a hub row
async function nav(a, tab, row, { more = false } = {}) {
  await a.tap({ sel: '#k2-tab-' + tab }, { after: 900 });
  if (more) await a.tap({ sel: '.screen.active .k2-hubmore' }, { after: 700 });
  if (row) await a.tap(row, { after: 1500 });
}
// off-camera navigation
async function go(page, tab, row, more = false) {
  await page.evaluate(t => document.getElementById('k2-tab-' + t).click(), tab); await page.waitForTimeout(800);
  if (more) { await page.evaluate(() => { const m = document.querySelector('.screen.active .k2-hubmore'); if (m && /Show everything/i.test(m.innerText)) m.click(); }); await page.waitForTimeout(600); }
  if (row) { await page.locator('.screen.active button').filter({ hasText: row }).first().click(); await page.waitForTimeout(1500); }
}
// off-camera: log in on 1 January without answering the new month's prompt
async function xmonth(page) {
  const enter = async () => { await page.goto(APP, { waitUntil: 'load' }); await page.waitForTimeout(4500); await login(page); };
  // the demo subscription started on 1 December: renew it (as any active subscriber would have) and close the first-run tour
  await enter(); await page.evaluate(() => _subSet('start', new Date('2026-12-28T09:00:00+03:00').toISOString()));
  const skip = page.locator('button').filter({ visible: true }).filter({ hasText: 'Skip for now' }); if (await skip.count()) await skip.first().click();
  await page.waitForTimeout(600); await enter(); await page.waitForTimeout(3500);
  if (await skip.count()) { await skip.first().click(); await page.waitForTimeout(600); }
  await page.evaluate(() => { window.kbFirst10Active = () => false; const o = document.getElementById('monthRolloverOverlay'); if (o) o.remove(); }); await closeSheets(page); await nameUser(page);
  await page.evaluate(() => document.getElementById('k2-tab-money').click()); await page.waitForTimeout(400); await page.evaluate(() => document.getElementById('k2-tab-today').click()); await page.waitForTimeout(2500);
}
const SMS3 = "SLC4T7XQ2M Confirmed. Ksh14,000.00 paid to JOYLAND APARTMENTS. on 3/12/26 at 9:05 AM.New M-PESA balance is Ksh31,480.00. Transaction cost, Ksh0.00.\n\nSLC5B2LP9D Confirmed. Ksh2,350.00 paid to NAIVAS SUPERMARKET. on 4/12/26 at 6:40 PM.New M-PESA balance is Ksh29,130.00. Transaction cost, Ksh0.00.\n\nSLC6C8RW1F Confirmed. Ksh1,000.00 sent to KPLC PREPAID for account 54012345678 on 5/12/26 at 11:15 AM New M-PESA balance is Ksh28,130.00. Transaction cost, Ksh0.00.\n\nAirtel Money: TID 7731942. You have paid Ksh 120.00 to SUPER METRO SACCO on 06/12/26 at 07:45. New balance is Ksh 3,480.00.\n\nKCB: Your account 1203****58 has been debited KES 1,850.00 at JAVA HOUSE on 07/12/2026 at 1:20 PM. Ref KC8812345.\n\nEquity Bank: Your account 0170****821 has been debited with KES 3,000.00 to ZURI SAVINGS on 08/12/2026. Ref EQ8812345.";
// the shopping list: [name, the guess made at home, the shelf price at Naivas, quantity]
const SHOP_LIST_SRC = [['Jogoo maize meal 2kg', 170, 189], ['Fresh Fri cooking oil 1L', 350, 385], ['Brookside milk 500ml', 60, 65, 2], ['Supaloaf bread 600g', 65, 75],
  ['Kabras sugar 2kg', 290, 330], ['Blue Band 500g', 240, 265], ['Ketepa tea leaves 250g', 140, 160], ['Royco Mchuzi Mix 200g', 100, 120], ['Pishori rice 2kg', 380, 540]];
const SHOP_ITEMS_SRC = [['6161100380016', 'Jogoo maize meal 2kg', 189], ['6161101560103', 'Fresh Fri cooking oil 1L', 385], ['6164001230011', 'Brookside milk 500ml', 65], ['6161102370015', 'Supaloaf white bread 600g', 75], ['6161107200020', 'Kabras sugar 2kg', 330], ['6161103990017', 'Ketepa tea leaves 250g', 160], ['6161104440014', 'Blue Band 500g', 265], ['6161106660011', 'Royco Mchuzi Mix 200g', 120], ['6161105550019', 'Pishori rice 2kg', 540]];
const SMS_PAYEES = () => { const m = { 'joyland apartments': ['Home & Shelter', 'Rent / mortgage payment'], 'kplc prepaid': ['Home & Shelter', 'Electricity (KPLC tokens / bill)'], 'naivas supermarket': ['Food & Groceries', 'Unga, rice, sugar & household shopping'], 'java house': ['Food & Groceries', 'Eating out & takeaways'], 'super metro sacco': ['Transport & Mobility', 'Matatu / PSV fares'], 'zuri savings': ['Finance & Savings', 'Savings (bank account)'] }; Object.keys(m).forEach(k => kbRememberPayee(k, 'personal', m[k][0], m[k][1])); };
const sheetInputs = 'xpath=//button[@id="kbAskYes"]/ancestor::div[count(.//input)>=1][1]//input';

module.exports = {
  SMS,
  // ---------------- Scene 1 ----------------
  s1_splash: {
    from: 'fresh',
    prep: async page => { await page.goto('about:blank'); },
    run: async a => { a.mark('load'); await a.page.goto(APP, { waitUntil: 'load' }); await a.wait(6500); },
  },
  s1_tour: {
    from: 'base', prep: home,
    run: async a => {
      await a.wait(800); await a.tap({ sel: '#k2-tab-money' }, { after: 1400 }); a.mark('money');
      for (const r of ['Left to spend', 'Saved', 'Invested', 'Owed']) await a.rect('tile_' + r, { sel: '.screen.active button', nth: ['Left to spend', 'Saved', 'Invested', 'Owed'].indexOf(r) + 1 });
      for (const t of ['today', 'money', 'biz', 'you']) await a.rect('nav_' + t, { sel: '#k2-tab-' + t });
      await a.rect('nav_fab', { sel: '#k2-fab' });
      await a.wait(3500); a.mark('pull');
      await a.tap('My Savings', { after: 2200 });
      await a.scroll(260, 1100); await a.wait(1200);
      await a.tap({ sel: '#k2-tab-biz' }, { after: 2000 });
    },
  },
  // ---------------- Scene 2 ----------------
  s2_karibu: {
    from: 'fresh',
    prep: async page => { await open(page, { doLogin: false }); await login(page); await page.waitForTimeout(1500); },
    run: async a => {
      await a.wait(2500); a.mark('ring');
      await a.rect('ring', { sel: 'text=Make' }); await a.wait(5000); a.mark('badges');
      await a.wait(4000); await a.scroll(330, 1600); a.mark('earn'); await a.wait(4000);
    },
  },
  // ---------------- Scene 3 ----------------
  s3_guest: {
    from: 'fresh', prep: async page => { await open(page, { doLogin: false }); },
    run: async a => {
      await a.wait(1500); await a.tap({ sel: '#kbe-guest' }, { after: 900 });
      await a.type('#kbe-gn', 'Wanjiru'); await a.tap({ sel: '#kbe-gs' }, { after: 1500 });
      a.mark('grid'); await a.wait(3000);
      a.mark('school'); await a.tap('School fees', { after: 1100 });
      await a.type('#kbgs-t', '120000'); await a.tap({ sel: '#kbgs button', text: '1 year' }, { after: 500 });
      await a.type('#kbgs-s', '15000', { after: 600 });
      a.mark('save'); await a.tap({ sel: '#kbgs-go' }, { after: 3500 });
      a.mark('add'); await a.tap('Add another goal', { after: 1200 });
      await a.tap('Emergency fund', { after: 1100 });
      await a.type('#kbgs-t', '50000'); await a.tap({ sel: '#kbgs button', text: '6 months' }, { after: 500 });
      await a.tap({ sel: '#kbgs-go' }, { after: 2200 });
      await a.tapIf({ sel: 'button', text: 'Not now' }, { after: 3500 });
    },
  },
  // ---------------- Scene 4 ----------------
  s4_onboard: {
    from: 'fresh',
    prep: async page => { await open(page, { doLogin: false }); await login(page); await page.waitForTimeout(1500); },
    run: async a => {
      await a.wait(1200); a.mark('earn');
      await a.rect('earn_opts', { sel: 'text=How do you earn money?' });
      await a.tap('Employed + Side Hustle', { after: 1500 });
      a.mark('salary'); await a.type('#kj-qw-hs', '80000'); await a.type('#kj-qw-hh', '15000', { after: 400 });
      await a.tap({ sel: '#kj-qw-go' }, { after: 2600 });
      a.mark('slide'); await a.scroll(330, 1300); await a.wait(600);
      await a.drag('#kj-h-when', 0.62, 1300); await a.drag('#kj-h-grow', 0.40, 1300); await a.wait(1500);
      a.mark('help'); await a.tap({ sel: 'button', text: 'Continue →' }, { after: 1300 });
      await a.tap('Understand where my money goes', { after: 500 }); await a.tap('Save more consistently', { after: 500 });
      await a.tap('Build or grow my business', { after: 700 });
      await a.tap({ sel: 'button', text: 'Next, which' }, { after: 1300 });
      await a.tap('This one', { after: 1500 });
      a.mark('coach'); await a.wait(3500);
      a.mark('beti'); await a.tap('Beti, Warm', { after: 1500 });
      await a.tapIf({ sel: 'button', text: 'check-in time' }, { after: 1200 });
      a.mark('time'); await a.tap('7:00 AM', { after: 900 });
      await a.tap({ sel: 'button', text: 'Lock it in' }, { after: 1800 });
      await a.tapIf('Yes, that’s right', { after: 3000 });
    },
  },
  // ---------------- Scene 5 ----------------
  s5_home: {
    from: 'base', prep: home,
    run: async a => {
      await a.wait(2500); await a.rect('first5', { sel: 'text=Your first 5 minutes' }); await a.wait(3500);
      a.mark('run'); await a.tap('Do your first Money Run', { after: 3000 }); await a.wait(3000);
    },
  },
  s5_fab_sms: {
    from: 'base', save: 'a5', prep: home,
    run: async a => {
      await a.wait(1200);
      await a.tap({ sel: '#k2-fab' }, { after: 1200 }); a.mark('menu');
      for (const r of ['Save to a goal', 'Add an investment', 'Log a sale', 'I received money', 'I spent money', 'Paste M-Pesa SMS']) await a.rectText('fab_' + r, r);
      await a.wait(2300);
      a.mark('paste'); await a.tap('Paste M-Pesa SMS', { after: 1100 });
      await a.tap({ sel: '#smsImportText' }, { after: 400 });
      await a.page.locator('#smsImportText').fill(SMS); await a.wait(900);
      await a.tap({ sel: '#smsImportBtn' }, { after: 1800 });
      await a.scroll(260, 1100); await a.wait(400);
      await a.tap({ sel: 'button', text: '🏠 Personal', nth: 1 }, { after: 600 });
      await a.scroll(260, 1000); await a.wait(300);
      await a.tap({ sel: 'button', text: '🏠 Personal', nth: 2 }, { after: 700 });
      await a.tap({ sel: 'button', text: 'Save 3 entries' }, { after: 2200 });
    },
  },
  // ---------------- Scene 6 ----------------
  s6_hub: {
    from: 'a5', prep: home,
    run: async a => { await a.wait(600); await a.tap({ sel: '#k2-tab-money' }, { after: 2500 }); await a.scroll(420, 1600); await a.wait(1500); await a.scroll(-420, 1400); await a.wait(1000); },
  },
  s6_quick: {
    from: 'a5', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.wait(500); await a.tap('Quick answers', { after: 1500 });
      for (const r of ['Debt-free date', 'Quick net worth', 'Retirement check', 'Cash for the week']) await a.rect('qa_' + r, r);
      await a.wait(9000);
    },
  },
  s6_budget: {
    from: 'a5', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.tap('Spending plan', { after: 2000 }); await a.scroll(260, 1300); await a.wait(800);
      await a.tap('Home & Shelter', { after: 1300 }); await a.tapIf({ sel: 'button', text: 'Got it' }, { after: 600 });
      await a.type('.screen.active input[type="text"], .screen.active input:not([type])', '9500', { after: 1800 });
    },
  },
  s6_track: {
    from: 'a5', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.tap('Track spending', { after: 2200 }); await a.scroll(300, 1200); await a.wait(600);
      await a.tap({ sel: 'button', text: 'Log it now' }, { after: 1100 });
      await a.type('#qlAmount', '150', { after: 300 });
      await a.tap({ sel: '#qlDescBtn' }, { after: 900 }); await a.tap('Transport & Mobility', { after: 700 });
      await a.tap('Matatu / PSV fares', { after: 700 }); await a.tap({ sel: 'button:text-is("Save")' }, { after: 1500 });
      await a.tap({ sel: '#k2-tab-money' }, { after: 2600 });
    },
  },
  s6_bills: {
    from: 'a5', save: 'a6b',
    prep: async page => {
      await home(page); await go(page, 'money', 'Bills and renewals');
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Add a bill or renewal' }).first().click(); await page.waitForTimeout(800);
      await page.selectOption('#billName', 'Rent / mortgage payment'); await page.fill('#billAmount', '9500'); await page.fill('#billDueDay', '5');
      await page.locator('button:text-is("Save")').filter({ visible: true }).first().click(); await page.waitForTimeout(1200);
      const nn = page.locator('button').filter({ visible: true }).filter({ hasText: 'Not now' }); if (await nn.count()) await nn.first().click();
      await page.waitForTimeout(600); await go(page, 'today');
    },
    run: async a => {
      await nav(a, 'money', 'Bills and renewals'); await a.wait(1200);
      await a.tap('Add a bill or renewal', { after: 900 });
      await a.tap({ sel: '#billName' }, { after: 1000 });
      await a.tap('Home & Shelter', { after: 900 });
      await a.tap('Home internet (fibre / router)', { after: 1000 });
      await a.type('#billAmount', '2999'); await a.type('#billDueDay', '10', { after: 500 });
      await a.tap({ sel: 'button:text-is("Save")' }, { after: 1500 });
      await a.tapIf('Not now', { after: 1500 }); await a.wait(1500);
    },
  },
  s6_goals: {
    from: 'a6b', save: 'a6g', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.tap('My Savings', { after: 2000 });
      await a.tap({ sel: 'button', text: '+ Add', nth: 1 }, { after: 1000 });
      await a.type(sheetInputs, '5000', { after: 400 });
      await a.tap({ sel: '#kbAskYes' }, { after: 2500 }); await a.scroll(300, 1300); await a.wait(1500);
    },
  },
  // Promo 01: top up School Fees (20,000 / 120,000) with 100,000 → "Goal Funded!" celebration card.
  s6_goalfunded: {
    from: 'a6g', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.tap('My Savings', { after: 1800 });
      await a.wait(600);
      await a.tap({ sel: 'button', text: '+ Add', nth: 1 }, { after: 1000 });
      await a.type(sheetInputs, '100000', { after: 500 });
      a.mark('funded');
      await a.tap({ sel: '#kbAskYes' }, { after: 5500 });
    },
  },
  // Promo 04: Auto Budget: age 23-29, gross 60,000 -> taxes, take-home, recommended split by category -> review.
  s6_autobudget: {
    from: 'a5', prep: async page => {
      await home(page); await go(page, 'money');
      await page.evaluate(() => { switchTab('expenses'); }); await page.waitForTimeout(600);
      await page.evaluate(() => { switchExpTab('autobudget'); }); await page.waitForTimeout(900);
      await page.evaluate(() => { const r = document.getElementById('ab-results'); if (r) r.style.display = 'none'; const c = document.getElementById('ab-cta'); if (c) c.style.display = ''; });
      await page.locator('.ab-age-btn[data-ai="1"]').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
      await page.mouse.wheel(0, -260); await page.waitForTimeout(800);
    },
    run: async a => {
      await a.wait(900);
      a.mark('age');
      await a.tap({ sel: '.ab-age-btn[data-ai="1"]' }, { after: 900 });
      a.mark('build');
      await a.tap({ sel: 'button', text: 'Use this and build my budget' }, { after: 1800 });
      await a.scroll(420, 1400); await a.wait(900);
      a.mark('plan');
      await a.scroll(520, 1800); await a.wait(1200);
      await a.scroll(520, 1800); await a.wait(1200);
      a.mark('next');
      await a.tap({ sel: 'button', text: 'Next: review and edit my budget' }, { after: 3000 });
      a.mark('apply');
      await a.tap({ sel: 'button', text: 'Apply to my personal budget' }, { after: 3500 });
    },
  },
  // Promo 03 (v4): paste M-Pesa, Airtel and bank SMS -> Kibeti sorts them into the Auto Budget -> over / under plan.
  s5_smspaste: {
    from: 'a5', prep: async page => {
      await home(page);
      await page.evaluate(SMS_PAYEES);
      await page.evaluate(async () => { localStorage.setItem(STMT_TXNS_KEY, '[]'); if (window.storage) await window.storage.set(STMT_TXNS_KEY, '[]', false).catch(() => {}); }); await page.waitForTimeout(500);
      await home(page);
      await page.evaluate(() => switchTab('expenses')); await page.waitForTimeout(700);
      await page.evaluate(() => switchExpTab('autobudget')); await page.waitForTimeout(900);
      await page.evaluate(() => document.querySelector('.ab-age-btn[data-ai="1"]').click()); await page.waitForTimeout(400);
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Use this and build my budget' }).first().click(); await page.waitForTimeout(1500);
      await page.evaluate(() => _abApply()); await page.waitForTimeout(1500);
      await page.locator('#abBtnApply').click(); await page.waitForTimeout(6000);
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Track spending' }).first().click(); await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelectorAll('.screen.active .screen-body').forEach(b => b.scrollTop = 0)); await page.waitForTimeout(600);
    },
    run: async a => {
      await a.wait(700);
      await a.tap('Paste M-Pesa SMS', { after: 1300 });
      a.mark('paste');
      await a.tap({ sel: '#smsImportText' }, { after: 500 });
      await a.page.fill('#smsImportText', SMS3); a.mark('pasted'); await a.wait(1300);
      a.mark('pick');
      await a.tap({ sel: '#smsImportBtn' }, { after: 2600 });
      a.mark('review');
      await a.tap({ sel: 'button', text: 'Review or change them' }, { after: 1400 });
      await a.scroll(540, 2200); await a.wait(800);
      await a.scroll(540, 2200); await a.wait(800);
      a.mark('save');
      await a.tap({ sel: 'button', text: 'Save 6 entries' }, { after: 2600 });
      a.mark('result');
      // scroll so the element holding `txt` (its n-th match) sits `y` px from the top of the screen
      const to = async (txt, y, dur, n = 0) => {
        const dy = await a.eval(([txt, y, n]) => { const c = [...document.querySelectorAll('.screen.active *')].filter(e => e.offsetParent && [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim().toLowerCase().startsWith(txt.toLowerCase())));
          const e = n < 0 ? c[c.length + n] : c[n]; return e ? Math.round(e.getBoundingClientRect().top - y) : 0; }, [txt, y, n]);
        if (Math.abs(dy) > 4) await a.scroll(dy, dur);
      };
      await a.wait(1600);
      await to('STATEMENT SUMMARY', 70, 1500); a.mark('glance'); await a.wait(2600);
      await to('Budget vs Actual, by', 70, 1500); a.mark('chart'); await a.wait(2600);
      await to('One category is running', 120, 1200); a.mark('over'); await a.wait(2600);
      await to('Food & Groceries', 300, 2000, -1); a.mark('rows'); await a.wait(3200);
    },
  },
  s7_bills: {
    from: 'a5', prep: async page => {
      await home(page);
      await page.evaluate(async () => { localStorage.setItem('kibeti_recurring_bills', '[]'); if (window.storage) await window.storage.set('kibeti_recurring_bills', '[]', false).catch(() => {}); try { _bills = []; } catch (e) {} });
      await page.waitForTimeout(500);
      await home(page);
      await page.evaluate(() => switchTab('expenses')); await page.waitForTimeout(700);
      await page.evaluate(() => switchExpTab('autobudget')); await page.waitForTimeout(900);
      await page.evaluate(() => document.querySelector('.ab-age-btn[data-ai="1"]').click()); await page.waitForTimeout(400);
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Use this and build my budget' }).first().click(); await page.waitForTimeout(1500);
      await page.evaluate(() => _abApply()); await page.waitForTimeout(1500);
      await page.locator('#abBtnApply').click(); await page.waitForTimeout(6000);
      await page.evaluate(() => switchTab('expenses')); await page.waitForTimeout(700);
      await page.evaluate(() => switchExpTab('bills')); await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelectorAll('.screen.active .screen-body').forEach(b => b.scrollTop = 0)); await page.waitForTimeout(600);
    },
    run: async a => {
      const to = async (txt, y, dur, n = 0) => {
        const dy = await a.eval(([txt, y, n]) => { const c = [...document.querySelectorAll('.screen.active *')].filter(e => e.offsetParent && [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim().toLowerCase().startsWith(txt.toLowerCase())));
          const e = n < 0 ? c[c.length + n] : c[n]; return e ? Math.round(e.getBoundingClientRect().top - y) : 0; }, [txt, y, n]);
        if (Math.abs(dy) > 4) await a.scroll(dy, dur);
      };
      await a.wait(800);
      a.mark('start');
      await a.tap({ sel: 'button', text: 'Start' }, { after: 1200 });
      a.mark('sheet');
      for (const b of ['Rent', 'KPLC tokens / bill', 'Wi-Fi', 'School fees', 'SHA']) await a.tap({ sel: 'button', text: b }, { after: 260, approach: .3 });
      await a.tap({ sel: 'button', text: '5th' }, { after: 600, approach: .35 });
      a.mark('show');
      await a.tap({ sel: 'button', text: 'Show my answer' }, { after: 2800 });
      a.mark('done');
      await a.tap({ sel: 'button', text: 'Done' }, { after: 900 });
      // the user fills in amounts and days later; set them between scenes (off camera in the edit)
      await a.eval(async () => { const m = { 'Rent': [14000, 5], 'KPLC tokens / bill': [2500, 3], 'Wi-Fi': [2999, 12], 'School fees': [24000, 5], 'SHA': [1500, 9] };
        _bills.forEach(b => { if (m[b.name]) { b.amount = m[b.name][0]; b.dueDay = m[b.name][1]; } }); await saveBills(); renderBillsList(); });
      await a.wait(600);
      a.mark('form');
      await to('Add a bill or renewal', 300, 1300, -1); await a.wait(300);
      await a.tap({ sel: 'button', text: 'Add a bill or renewal', nth: 0 }, { after: 900 });
      await to('Add a bill or renewal', 150, 1100, -1); await a.wait(300);
      await a.tap({ sel: '#billName' }, { after: 900 });
      a.mark('picker');
      await a.type('.pk-search', 'insurance', { focused: false, after: 900 });
      await a.tap({ sel: '.pk-opt', text: 'Vehicle insurance (comprehensive)' }, { after: 800 });
      await a.select('#billRecurrence', 'annually', { after: 600 });
      await a.type('#billAmount', '36000', { after: 400 });
      await a.type('#billDueDay', '15', { after: 600 });
      a.mark('save');
      await a.tap({ sel: '#billFormCard button', text: 'Save' }, { after: 2600 });
      a.mark('offer');
      await a.tap({ sel: 'button', text: 'Add KES 3,000 a month' }, { after: 2600 });
      a.mark('budget');
      await to('Bills & Renewals', 60, 1800); await a.wait(600);
      a.mark('list'); await a.wait(2600);
      await a.tap({ sel: 'button[title="Mark paid"]', nth: 1 }, { after: 2400 });
      a.mark('paid'); await a.wait(1500);
    },
  },
  // Explainer 01 v2 (client, 24 Dec: "the auto budget is now set up automatically at onboarding as the primary path").
  // y1: a new user signs up (gross 80,000), answers one question (rent 8,000) and Kibeti makes the budget. Saved as h1.
  y1_signup: {
    from: 'fresh', save: 'h1', prep: async page => { await page.goto(APP, { waitUntil: 'load' }); await page.waitForTimeout(4500); await login(page); await page.locator('text=Employed (salaried)').first().click(); await page.waitForTimeout(1200); },
    run: async a => {
      const c = s => a.page.locator(s).filter({ visible: true }).first().click({ timeout: 8000 });
      a.mark('salary'); await a.wait(900); await a.type('#kj-qw-gross', '80000', { after: 700 }); a.mark('typed');
      await a.tap({ sel: '#kj-qw-go' }, { after: 3200 }); a.mark('payslip');
      await a.tap({ sel: 'button', text: 'Continue' }, { after: 600 });
      // goals, coach and check-in time: off camera (cut)
      await c('text=Understand where my money goes'); await c('text=Save more consistently'); await c('#kj-next2'); await a.wait(700); await c('text=This one'); await a.wait(700); await c('text=Beti, Warm'); await a.wait(900);
      await c('#kj-time-btn-default'); await c('#kj-lockin-btn'); await a.wait(2300); await c('button:has-text("Yes, that’s right")'); await a.wait(4000); await a.name(); await a.wait(6500); a.mark('home'); await a.wait(1000);
      await a.tap('what’s your rent', { after: 1500 }); a.mark('ask');
      await a.tap({ sel: '#kbf10 button', text: '8,000' }, { after: 8000 }); a.mark('made'); await a.wait(600);
      await a.eval(() => document.querySelector('#kbsb>div').scrollTo({ top: 999, behavior: 'smooth' })); await a.wait(1600); a.mark('total');
      await a.tap({ sel: '#kbsb button', text: 'Continue with this budget' }, { after: 1800 }); a.mark('done');
    },
  },
  y2_split: {
    from: 'h1', save: 'h3', prep: async page => { await home(page); await page.evaluate(() => { window.kbFirst10Active = () => false; localStorage.setItem('kb_freq_nudge_' + _currentUser.pwd, '1'); }); await page.waitForTimeout(1500); },
    run: async a => {
      const line = (c, i) => `#exp-item-${c}-${i} input[inputmode="numeric"]`;
      a.mark('home'); await a.wait(800); await a.tap({ sel: '#k2-tab-money' }, { after: 1400 }); await a.tap('Spending plan', { after: 3000 }); a.mark('plan'); await a.wait(1500);
      await a.tap({ sel: '#kb-oa-bar button', text: 'Start with' }, { after: 1500 }); a.mark('open'); await a.wait(700);
      for (const [i, v, n] of [[0, 1500, 'veg'], [1, 1800, 'meat'], [2, 2200, 'shop'], [3, 1000, 'out']]) { await a.type(line(2, i), String(v), { after: 900 }); a.mark(n); }
      await a.eval(() => document.activeElement.blur()); await a.wait(2800); a.mark('zero');
      // the rest, sped up: the same edits a user types, one category at a time, with the list held at the top
      await a.eval(() => { window._xToast = invToast; window.invToast = () => {}; toggleExpCat(2);
        window._xTop = () => { const h = document.getElementById('exp-cat-total-1'); if (!h) return; let s = h.parentElement; while (s && !(s.scrollHeight > s.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; s = s || document.scrollingElement; s.scrollTop += h.getBoundingClientRect().top - 92; }; _xTop(); });
      await a.wait(1000); a.mark('closed');
      const put = async (c, l) => a.eval(([c, l]) => { for (const [i, v] of l) { _liveExpAmt(c, i, String(v)); quickSaveExpAmt(c, i, String(v)); } renderExpenses(); _xTop(); }, [c, l]);
      // Finance & Savings: "Other savings" comes before "Other finance & savings", so the app does not empty the latter by itself; the user clears it (item 12)
      const rest = [[1, [[1, 1000], [2, 500], [4, 900], [6, 597]]], [3, [[0, 5000], [1, 2100]]], [6, [[0, 1500], [1, 1400]]], [8, [[1, 4000], [2, 1300]]], [9, [[0, 1500], [1, 2000]]], [11, [[3, 2000], [6, 300]]],
        [12, [[12, 0], [0, 5000], [3, 5000], [11, 580]]], [15, [[0, 5300]]], [16, [[0, 1700]]]];
      for (const [c, l] of rest) { await put(c, l); await a.wait(520); a.mark('cat_' + c); }
      await a.eval(() => { window.invToast = window._xToast; }); await put(17, [[0, 1700]]);
      await a.wait(3800); a.mark('all');
      a.mark(await a.page.evaluate(() => 'CHECK ' + _personalExpenses.filter(c => !c.tax).reduce((s, c) => s + c.items.reduce((q, i) => q + (+i.amount || 0), 0), 0) + ' other ' + _personalExpenses[1].items[7].amount + '/' + _personalExpenses[2].items[5].amount));
    },
  },
  y3_roll: { from: 'h3', prep: async page => { await page.clock.setSystemTime(new Date('2027-01-01T08:10:00+03:00')); await xmonth(page); }, run: a => module.exports.x3_roll.run(a) },
  y3_update: { from: 'h3', prep: async page => { await page.clock.setSystemTime(new Date('2027-01-01T08:10:00+03:00')); await xmonth(page); }, run: a => module.exports.x3_update.run(a, '97', false) },
  // Explainer 01 (budget): e1 is an employed user, gross 80,000, just set up, no budget yet, past the "first 5 minutes" checklist
  // (while that checklist is open the app hides the "Split me" reminders).
  x1_create: {
    from: 'e1', save: 'e2', prep: async page => { await home(page); await page.evaluate(() => { window.kbFirst10Active = () => false; }); await page.waitForTimeout(1500); },
    run: async a => {
      a.mark('home'); await a.wait(1200);
      await a.tap({ sel: '#k2-tab-money' }, { after: 1500 }); a.mark('money');
      await a.tap('Spending plan', { after: 2600 }); a.mark('auto');
      await a.tap({ sel: '.ab-age-btn', text: '30–34' }, { after: 1300 }); a.mark('age');
      await a.scroll(470, 1600); await a.wait(900); a.mark('tax');
      await a.scroll(430, 1600); await a.wait(900); a.mark('split');
      await a.scroll(330, 1300); await a.wait(700);
      await a.tap({ sel: 'button', text: 'Next: review and edit my budget' }, { after: 2200 }); a.mark('review');
      await a.scroll(330, 1300, '#abSuccessSheet'); await a.wait(1200); a.mark('figures');
      await a.tap({ sel: '#abBtnApply' }, { after: 3200 }); a.mark('applied'); await a.wait(1500);
    },
  },
  x2_split: {
    from: 'e2', save: 'e3', prep: async page => {
      await home(page); await page.evaluate(() => { window.kbFirst10Active = () => false; }); await go(page, 'money', 'Spending plan'); await page.waitForTimeout(1200);
    },
    run: async a => {
      const line = (c, i) => `#exp-item-${c}-${i} input[inputmode="numeric"]`;
      a.mark('plan'); await a.wait(1500);
      await a.tap({ sel: '#kb-oa-bar button', text: 'Start with' }, { after: 1500 }); a.mark('open');
      await a.tapIf({ sel: 'button', text: 'Got it' }, { after: 500 });
      for (const [i, v, n] of [[0, 8000, 'rent'], [1, 1200, 'power'], [2, 500, 'water'], [4, 1000, 'gas'], [6, 875, 'repairs']]) { a.mark('t_' + n); await a.type(line(1, i), String(v), { after: 900 }); a.mark(n); }
      await a.eval(() => document.activeElement.blur()); await a.scroll(200, 900, '#expCategoryList'); await a.wait(1800); a.mark('homezero');
      // the rest, sped up: the same edits a user types, one category at a time, with the list held at the top
      await a.eval(() => { window._xToast = invToast; window.invToast = () => {}; toggleExpCat(1);
        window._xTop = () => { const h = document.getElementById('exp-cat-total-1'); if (!h) return; let s = h.parentElement; while (s && !(s.scrollHeight > s.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; s = s || document.scrollingElement; s.scrollTop += h.getBoundingClientRect().top - 92; }; _xTop(); });
      await a.wait(1000); a.mark('closed');
      const put = async (c, l) => a.eval(([c, l]) => { for (const [i, v] of l) { _liveExpAmt(c, i, String(v)); quickSaveExpAmt(c, i, String(v)); } renderExpenses(); _xTop(); }, [c, l]);
      // Finance & Savings: "Other savings" comes before "Other finance & savings", so the app does not empty the latter by itself; the user clears it (item 12)
      const rest = [[2, [[0, 1500], [1, 1800], [2, 2645], [3, 1000]]], [3, [[0, 4500], [1, 1287]]], [6, [[0, 1500], [1, 1393]]], [8, [[1, 4500], [2, 1287]]], [9, [[0, 1500], [1, 2551]]], [11, [[3, 2000], [6, 315]]],
        [12, [[12, 0], [0, 5000], [3, 5000], [11, 422]]], [15, [[0, 4051]]], [16, [[0, 2315]]]];
      for (const [c, l] of rest) { await put(c, l); await a.wait(520); a.mark('cat_' + c); }
      await a.eval(() => { window.invToast = window._xToast; }); await put(17, [[0, 1736]]);
      await a.wait(3500); a.mark('all');
    },
  },
  // the new month: the same prompt the app shows on the first days of a month (Premium)
  x3_roll: {
    from: 'e3', prep: async page => { await page.clock.setSystemTime(new Date('2027-01-01T08:10:00+03:00')); await xmonth(page); },
    run: async a => {
      await a.wait(600); await a.eval(() => { _showMonthRolloverPrompt('2027-01'); }); await a.wait(900); a.mark('prompt'); await a.wait(3000);
      await a.tap({ sel: 'button', text: 'Roll over to January' }, { after: 2800 }); a.mark('rolled');
      await a.tap({ sel: '#k2-tab-money' }, { after: 1200 }); await a.tap('Spending plan', { after: 2600 }); a.mark('jan'); await a.wait(1500);
    },
  },
  x3_update: {
    from: 'e3', prep: async page => { await page.clock.setSystemTime(new Date('2027-01-01T08:10:00+03:00')); await xmonth(page); },
    run: async (a, repairs = '375', tip = true) => {
      const line = (c, i) => `#exp-item-${c}-${i} input[inputmode="numeric"]`;
      await a.wait(600); await a.eval(() => { _showMonthRolloverPrompt('2027-01'); }); await a.wait(900); a.mark('prompt'); await a.wait(1500);
      await a.tap({ sel: 'button', text: 'Roll over and update my budget' }, { after: 2600 }); a.mark('income');
      await a.tap({ sel: '.screen.active button', text: 'Spending plan' }, { after: 1800 }); a.mark('plan');
      await a.tap('Home & Shelter', { after: 1200 }); if (tip) await a.tapIf({ sel: 'button', text: 'Got it' }, { after: 500 }); a.mark('open');
      await a.type(line(1, 0), '8500', { after: 1500 }); a.mark('rent');
      await a.type(line(1, 6), repairs, { after: 1800 }); a.mark('balanced'); await a.wait(1200);
    },
  },
  // Shopping list, part 1: the list written at home (client, 22 Dec 2026). Names and guesses are typed in, one by one, on an
  // empty list; then the limit is changed to 2,000. It ends on the same list that s8_shop2 takes to the shop.
  s8_shoplist: {
    from: 'a5', prep: async page => {
      await module.exports.s8_shop2.prep(page);
      await page.evaluate(() => localStorage.removeItem('kibeti_shop_list_v1'));
    },
    run: async a => {
      const top = () => a.eval(() => { let e = document.getElementById('ks-body'); while (e && e.scrollHeight <= e.clientHeight + 10) e = e.parentElement; if (e) e.scrollTop = 0; });
      await a.wait(500);
      await a.tap({ sel: '.screen.active button', text: 'Shopping list' }, { after: 1300 });
      a.mark('sheet');
      await a.tap({ sel: '#kb-shop button[onclick="_kbShopList()"]' }, { after: 1000 });
      a.mark('empty'); await a.wait(500);
      for (const [i, [n, e, , q]] of SHOP_LIST_SRC.entries()) {
        a.mark('name_' + i);
        await a.type('#ks-new', n, { after: 200, cps: i ? 40 : 14 });
        await a.tap({ sel: '.ks-addrow button' }, { after: 300, approach: .25 });
        await a.type(`.ks-le[data-i="${i}"]`, String(e), { after: 150, cps: 12 });
        await a.eval(() => { const x = document.activeElement; x.dispatchEvent(new Event('change')); if (document.activeElement) document.activeElement.blur(); });
        if (q) await a.tap({ sel: `[data-q="${i}"][data-d="1"]` }, { after: 250, approach: .25 });
        await top(); await a.wait(350); a.mark('row_' + i); await a.wait(350);
      }
      await a.type('#ks-llim', '2000', { after: 300, cps: 7 });
      await a.eval(() => { const i = document.getElementById('ks-llim'); i.blur(); i.dispatchEvent(new Event('change')); });
      await a.wait(200); a.mark('limit'); await a.wait(1800);
    },
  },
  // Shopping list v2 (client, Dec 2026: scanning is not ready, so shoppers punch in each shelf price). The list is made at
  // home with guessed prices; at the shop each item is tapped and its real shelf price typed in.
  s8_shop2: {
    from: 'a5', prep: async page => {
      await home(page);
      await page.evaluate(() => switchTab('expenses')); await page.waitForTimeout(700);
      await page.evaluate(() => switchExpTab('autobudget')); await page.waitForTimeout(900);
      await page.evaluate(() => document.querySelector('.ab-age-btn[data-ai="1"]').click()); await page.waitForTimeout(400);
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Use this and build my budget' }).first().click(); await page.waitForTimeout(1500);
      await page.evaluate(() => _abApply()); await page.waitForTimeout(1500);
      await page.locator('#abBtnApply').click(); await page.waitForTimeout(6000);
      await page.evaluate(items => {
        localStorage.setItem('kibeti_shop_list_v1', JSON.stringify({ shop: 'Naivas', limit: 0, made: Date.now() - 864e5, items: items.map(([n, e, s, q]) => ({ n, e, q: q || 1 })) }));
        ['kibeti_shop_basket_v1', 'kibeti_shop_lastlist_v1', 'kibeti_shop_prices_v1'].forEach(k => localStorage.removeItem(k));
        window._kbShopScan = function () {}; }, SHOP_LIST_SRC);
      await page.evaluate(() => document.getElementById('k2-tab-money').click()); await page.waitForTimeout(1200);
      await page.evaluate(() => { const b = [...document.querySelectorAll('.screen.active button')].find(x => /Shopping list/.test(x.innerText)); const sc = b.closest('.screen-body') || document.scrollingElement; sc.scrollTop += b.getBoundingClientRect().top - 430; });
      await page.waitForTimeout(800);
    },
    run: async a => {
      await a.wait(700);
      a.mark('open');
      await a.tap({ sel: '.screen.active button', text: 'Shopping list' }, { after: 1300 });
      await a.tap({ sel: '#kb-shop button', text: 'Continue my list' }, { after: 1200 });
      a.mark('list');
      await a.type('#ks-llim', '2000', { after: 300 });
      await a.eval(() => { const i = document.getElementById('ks-llim'); i.blur(); i.dispatchEvent(new Event('change')); });
      a.mark('limit'); await a.wait(1400);
      await a.tap({ sel: '#kb-shop .ks-main' }, { after: 600 });
      await a.eval(() => { let e = document.getElementById('ks-body'); while (e && e.scrollHeight <= e.clientHeight + 10) e = e.parentElement; if (e) e.scrollTop = 0; });
      a.mark('basket'); await a.wait(900);
      const pick = async (name, price) => { a.mark('pick_' + name);
        await a.tap({ sel: '.ks-cki', text: name }, { after: 600 });
        await a.type('#ks-a-price', String(price), { after: 250 });
        await a.tap({ sel: '#ks-a-ok' }, { after: 700, approach: .3 }); };
      for (const [n, , s] of SHOP_LIST_SRC.slice(0, 8)) await pick(n, s);
      a.mark('heads'); await a.wait(1600);
      await pick(SHOP_LIST_SRC[8][0], SHOP_LIST_SRC[8][2]);
      a.mark('over'); await a.wait(2200);
      await a.tap({ sel: 'button[onclick="_kbShopQty(0,-1)"]' }, { after: 1500 });
      a.mark('under'); await a.wait(600);
      await a.tap({ sel: '#kb-shop button', text: 'I’ve paid' }, { after: 1300 });
      a.mark('pay');
      await a.tap({ sel: '#ks-p-ok' }, { after: 600 });
      a.mark('done'); await a.wait(3200);
    },
  },
  s8_shop: {
    from: 'a5', prep: async page => {
      await home(page);
      await page.evaluate(() => switchTab('expenses')); await page.waitForTimeout(700);
      await page.evaluate(() => switchExpTab('autobudget')); await page.waitForTimeout(900);
      await page.evaluate(() => document.querySelector('.ab-age-btn[data-ai="1"]').click()); await page.waitForTimeout(400);
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Use this and build my budget' }).first().click(); await page.waitForTimeout(1500);
      await page.evaluate(() => _abApply()); await page.waitForTimeout(1500);
      await page.locator('#abBtnApply').click(); await page.waitForTimeout(6000);
      // prices this shopper scanned on earlier trips (the app remembers them per shop)
      await page.evaluate(items => { const P = {}, at = Date.now() - 864e5 * 7;
        items.forEach(([c, n, p], i) => P[c] = { name: n, p: { Naivas: p }, at: at + i, n: 3 });
        localStorage.setItem('kibeti_shop_prices_v1', JSON.stringify(P));
        ['kibeti_shop_list_v1', 'kibeti_shop_basket_v1', 'kibeti_shop_lastlist_v1'].forEach(k => localStorage.removeItem(k));
        window._kbShopScan = function () {}; }, SHOP_ITEMS_SRC);
      await page.evaluate(() => document.getElementById('k2-tab-money').click()); await page.waitForTimeout(1200);
      await page.evaluate(() => { const b = [...document.querySelectorAll('.screen.active button')].find(x => /Shopping list/.test(x.innerText)); const sc = b.closest('.screen-body') || document.scrollingElement; sc.scrollTop += b.getBoundingClientRect().top - 430; });
      await page.waitForTimeout(800);
    },
    run: async a => {
      await a.wait(700);
      a.mark('open');
      await a.tap({ sel: '.screen.active button', text: 'Shopping list' }, { after: 1300 });
      a.mark('limit');
      await a.tap({ sel: '#ks-amts button[data-v="2000"]' }, { after: 700 });
      await a.tap({ sel: '.ks-main' }, { after: 1300 });
      a.mark('basket');
      const scan = async (code, qty) => { a.mark('scan_' + code); await a.eval(c => _kbShopFound(c), code); await a.wait(650);
        if (qty) await a.type('#ks-a-qty', String(qty), { after: 250 });
        await a.tap({ sel: '#ks-a-ok' }, { after: 650, approach: .3 }); };
      for (const [c, q] of [['6161100380016'], ['6161101560103'], ['6164001230011', 2], ['6161102370015'], ['6161107200020'], ['6161104440014'], ['6161103990017'], ['6161106660011']]) await scan(c, q);
      a.mark('heads'); await a.wait(1600);
      await scan('6161105550019');
      a.mark('over'); await a.wait(2200);
      await a.tap({ sel: 'button[onclick="_kbShopQty(0,-1)"]' }, { after: 1500 });
      a.mark('under'); await a.wait(600);
      await a.tap({ sel: '#kb-shop button', text: 'I’ve paid' }, { after: 1300 });
      a.mark('pay');
      await a.tap({ sel: '#ks-p-ok' }, { after: 600 });
      a.mark('done'); await a.wait(3200);
    },
  },
  s6_shop: {
    from: 'a6g', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.tap('Shopping list', { after: 1400 }); await a.tap({ sel: 'button', text: '2,000' }, { after: 600 });
      await a.eval(() => { window._kbShopScan = function () {}; });   // no camera in the recording browser
      await a.tap('Start shopping', { after: 1500 });
      await a.tap({ sel: 'button', text: 'Bread' }, { after: 900 });
      await a.type('#ks-a-name', 'Festive bread 600g'); await a.type('#ks-a-price', '85', { after: 300 });
      await a.tap({ sel: '#ks-a-ok' }, { after: 1000 });
      await a.tap({ sel: 'button', text: 'Milk' }, { after: 900 });
      await a.type('#ks-a-name', 'Brookside milk 500ml'); await a.type('#ks-a-price', '65'); await a.type('#ks-a-qty', '2', { after: 300 });
      await a.tap({ sel: '#ks-a-ok' }, { after: 2000 });
    },
  },
  s6_calc: {
    from: 'a6g', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.tap('Free calculators', { after: 1500 }); await a.type('#kbft-paye', '80000', { after: 2500 });
      await a.tap({ sel: 'button:text-is("M-Pesa")' }, { after: 1200 });
      await a.type('input[placeholder="e.g. 5,000"]', '5000', { after: 2500 });
    },
  },
  s6_loans: {
    from: 'a6g', save: 'a6l',
    prep: async page => {
      await home(page); await go(page, 'money', 'Loans and debts');
      await page.locator('button').filter({ visible: true }).filter({ hasText: '+ Add' }).first().click(); await page.waitForTimeout(900);
      const ins = page.locator(sheetInputs); const v = ['Fuliza', '3500', '3500', '', '0'];
      for (let i = 0; i < 5; i++) if (v[i]) await ins.nth(i).fill(v[i]);
      await page.click('#kbAskYes'); await page.waitForTimeout(1500); await go(page, 'today');
    },
    run: async a => {
      await nav(a, 'money', 'Loans and debts'); await a.wait(600);
      await a.tap({ sel: 'button', text: '+ Add' }, { after: 900 });
      const vals = ['SACCO development loan', '120000', '8500', '', '14'];
      for (let i = 0; i < 5; i++) if (vals[i]) await a.type(sheetInputs + ' >> nth=' + i, vals[i], { cps: 34, after: 150 });
      await a.tap({ sel: '#kbAskYes' }, { after: 2000 });
      a.mark('sim'); await a.tapIf({ sel: 'button:text-is("+")', nth: 1 }, { after: 1100 }); await a.tapIf({ sel: 'button:text-is("+")', nth: 1 }, { after: 1800 });
    },
  },
  s6_networth: {
    from: 'a6l', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => { await a.tap('Net worth', { after: 2500 }); await a.wait(3000); },
  },
  // ---------------- Scene 7 ----------------
  s7_hub: { from: 'a6l', prep: home, run: async a => { await a.wait(500); await a.tap({ sel: '#k2-tab-biz' }, { after: 3500 }); await a.wait(2000); } },
  s7_sale: {
    from: 'a6l', save: 'a7s', prep: async page => { await home(page); await go(page, 'biz'); },
    run: async a => {
      await a.tap({ sel: '.screen.active button', text: 'Log a sale' }, { after: 1400 });
      for (const k of ['4', '5', '00']) await a.tap({ sel: `#pc-pad button:text-is("${k}")` }, { approach: 0.3, after: 250 });
      await a.wait(500); await a.tap({ sel: '#pc-pad ~ button, button', text: 'Save →' }, { after: 2000 });
      await a.tapIf({ sel: '#pc-next-logged' }, { after: 2000 }); await a.wait(1500);
    },
  },
  s7_quote: {
    from: 'a7s', save: 'a7q',
    prep: async page => {
      await home(page); await page.evaluate(() => localStorage.setItem('kibeti_nudge_expenses_done', '1'));
      await go(page, 'biz', 'Sales plan');
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Add Client' }).first().click(); await page.waitForTimeout(1200);
      const ln = page.locator('input[placeholder="e.g. Shoes"]');
      if (await ln.count()) {
        await ln.fill('Celebration cakes'); await page.fill('input[placeholder="e.g. Catering services"]', 'Event catering');
        await page.fill('input[placeholder="e.g. Accounting consultancy"]', 'Baking classes'); await page.click('#kbRlSave'); await page.waitForTimeout(1500);
      }
      await page.fill('#spc-name', 'Amani Events Ltd'); await page.click('#spc-opp-lbl-1'); await page.waitForTimeout(600);
      await page.fill('#spc-opp-val-1', '84000');
      await page.evaluate(() => { const i = document.querySelector('#spc-line-date-1'); i.value = '2026-12-08'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
      await page.fill('#spc-line-notes-1', 'Year-end staff party, 120 guests');
      await page.click('#spc-save-btn'); await page.waitForTimeout(1800);
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Send quote' }).first().click(); await page.waitForTimeout(1800);
      { const l = page.locator('button').filter({ visible: true }).filter({ hasText: 'do this later' }); if (await l.count()) { await l.first().click(); await page.waitForTimeout(800); } }
      await page.locator('button').filter({ visible: true }).filter({ hasText: 'Add custom item' }).first().click(); await page.waitForTimeout(900);
      await page.fill('input[placeholder="Product / service name"]', 'Buffet catering, per guest');
      await page.fill('input[placeholder="e.g. 100"]', '450');
      await page.evaluate(() => { const q = [...document.querySelectorAll('.screen.active input')].filter(b => b.offsetParent)[3]; q.value = '120'; q.dispatchEvent(new Event('input', { bubbles: true })); q.dispatchEvent(new Event('change', { bubbles: true })); });
      await page.fill('input[placeholder="How much will you charge clients?"]', '700'); await page.waitForTimeout(500);
      await page.click('#kb-save-btn'); await page.waitForTimeout(1500);
      await page.evaluate(() => { const n = document.getElementById('vBizName'); if (n) { n.value = 'Wanjiru’s Bakes & Catering'; n.dispatchEvent(new Event('input', { bubbles: true })); } });
      await go(page, 'biz');
    },
    run: async a => {
      // the app shows a 30 s "Preparing your PDF…" progress pill after any 📄 button; the headless browser never finishes it
      await a.eval(() => { const st = document.createElement('style'); st.textContent = '.kb-msg:has(.kbw-dots){display:none!important}'; document.head.appendChild(st); });
      await a.tap('Sales plan', { after: 2000 }); await a.scroll(260, 1200); await a.wait(1200);
      a.mark('quote'); await a.tap({ sel: 'button', text: 'Send quote' }, { after: 1500 });
      await a.tapIf({ sel: 'button', text: 'do this later' }, { after: 1200 });
      await a.scroll(420, 1400); await a.wait(1200);
      a.mark('invoice'); await a.tap({ sel: 'button', text: 'Generate Invoice' }, { after: 3000 }); await a.scroll(300, 1300); await a.wait(1500);
    },
  },
  s7_route: { from: 'a7q', prep: async page => { await home(page); await go(page, 'biz'); }, run: async a => { await a.tap('Route plan', { after: 3000 }); await a.scroll(300, 1300); await a.wait(2500); } },
  s7_revenue: { from: 'a7q', prep: async page => { await home(page); await go(page, 'biz'); }, run: async a => { await a.tap('Revenue', { after: 2500 }); await a.scroll(420, 1500); await a.wait(2000); await a.scroll(400, 1400); await a.wait(1500); } },
  s7_cash: { from: 'a7q', prep: async page => { await home(page); await go(page, 'biz'); }, run: async a => { await a.tap('Cash flow', { after: 2500 }); await a.scroll(300, 1300); await a.wait(2000); } },
  s7_team: {
    from: 'a7q', prep: async page => { await home(page); await go(page, 'biz'); },
    run: async a => { await a.tap('Sales plan', { after: 1500 }); await a.rect('mauzo', { sel: '#kbMauzo' }); await a.wait(6500); },
  },
  s7_payroll: {
    from: 'a7q', save: 'a7p', prep: async page => { await home(page); await go(page, 'biz'); },
    run: async a => {
      await a.tap('Payroll and staff', { after: 2000 }); await a.tap({ sel: 'button', text: 'Add Staff' }, { after: 1200 });
      await a.type('#stf-name', 'Achieng Otieno', { cps: 30, after: 150 }); await a.type('#stf-role', 'Baker’s assistant', { cps: 30, after: 150 });
      await a.type('#stf-amt', '24000', { cps: 20, after: 1300 });
      await a.tap({ sel: 'button:text-is("Save")' }, { after: 1500 }); await a.scroll(380, 1300); await a.wait(1200);
      a.mark('payslip'); await a.tap({ sel: 'button', text: 'Payslip' }, { after: 2200 }); await a.scroll(320, 1300); await a.wait(1500);
    },
  },
  // ---------------- Scene 8 ----------------
  s8_portfolio: {
    from: 'a7p', save: 'a8', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.tap('Portfolio', { after: 1600 }); await a.tapIf({ sel: 'button', text: 'Take me to My Investments' }, { after: 900 });
      await a.tap({ sel: '.screen.active button', text: 'Start' }, { after: 1300 });
      for (const [n, c] of [['MMF', 'MMF'], ['SACCO', 'SACCO'], ['T-bills', 'T-bills / bonds'], ['Land', 'Land'], ['Bank deposit', 'Bank deposit']]) await a.rectText('chip_' + n, c);
      await a.type('input[placeholder="Tap to type"]', '245000', { after: 500 });
      await a.tap({ sel: 'button', text: '🤝 SACCO' }, { after: 2500 });
      await a.tap('Show my answer', { after: 3000 }); await a.tap({ sel: 'button', text: 'Done' }, { after: 1200 });
    },
  },
  s8_proj: {
    from: 'a8', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => { await a.tap('Projections', { after: 1800 }); await a.scroll(700, 1600); await a.wait(2600); await a.scroll(1400, 1900); await a.wait(3000); },
  },
  s8_value: {
    from: 'a8',
    prep: async page => {
      await home(page); await go(page, 'biz', null, true);
      await page.locator('.screen.active button').filter({ hasText: 'Business valuation' }).first().click(); await page.waitForTimeout(1500);
      for (const [id, v] of [['vRevenue', '45000'], ['vCOGS', '24000'], ['vOpex', '6000'], ['vGrowth', '20'], ['vAssets', '150000'], ['vLiabilities', '20000']]) await page.fill('#' + id, v);
      await page.evaluate(() => { const n = document.getElementById('vBizName'); n.value = 'Wanjiru’s Bakes & Catering'; n.dispatchEvent(new Event('input', { bubbles: true })); const s = document.getElementById('vSector'); s.value = 'catering'; s.dispatchEvent(new Event('change', { bubbles: true })); });
      await page.locator('button').filter({ hasText: 'View My Business Valuation' }).first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(800);
    },
    run: async a => {
      await a.wait(800); a.mark('view'); await a.tap('View My Business Valuation', { after: 3000 }); await a.scroll(280, 1300); await a.wait(2000);
    },
  },
  s8_lessons: { from: 'a8', prep: async page => { await home(page); await go(page, 'money'); }, run: async a => { await a.tap('Money lessons', { after: 2500 }); await a.scroll(320, 1400); await a.wait(2500); } },
  s8_brief: { from: 'a8', prep: async page => { await home(page); await go(page, 'you'); }, run: async a => { await a.tap('Money Brief', { after: 3500 }); await a.wait(2500); } },
  // ---------------- Scene 9 ----------------
  s9_chat: {
    from: 'a8', save: 'a9', prep: async page => { await home(page); await go(page, 'you'); },
    run: async a => {
      await a.tap('Chat', { after: 2200 }); a.mark('type');
      await a.type('input[placeholder^="Message"], textarea[placeholder^="Message"]', 'lunch 350', { cps: 7, after: 500 });
      await a.page.keyboard.press('Enter'); await a.wait(3500);
    },
  },
  s9_journey: {
    from: 'a9', prep: async page => { await home(page); await go(page, 'you'); },
    run: async a => { await a.tap('90-day journey', { after: 2500 }); await a.scroll(300, 1300); await a.wait(1500); a.mark('tiers'); await a.tap({ sel: '#k2-tab-you' }, { after: 900 }); await a.tap('My Journey', { after: 3000 }); },
  },
  s9_year: { from: 'a9', prep: async page => { await home(page); await go(page, 'you'); }, run: async a => { await a.tap('Your year', { after: 2000 }); await a.tap({ sel: 'button', text: 'Monthly' }, { after: 700 }); await a.tap({ sel: 'button:text-is("Yes")' }, { after: 1500 }); await a.scroll(300, 1300); await a.wait(1500); } },
  s9_points: { from: 'a9', prep: async page => { await home(page); await go(page, 'you'); }, run: async a => { await a.tap('Points and badges', { after: 2500 }); await a.scroll(320, 1300); await a.wait(1200); a.mark('circle'); await a.tap({ sel: '#k2-tab-you' }, { after: 900 }); await a.tap('Money Circle', { after: 3000 }); } },
  s9_invite: { from: 'a9', prep: async page => { await home(page); await go(page, 'you'); }, run: async a => { await a.tap('Invite and earn', { after: 3500 }); await a.scroll(300, 1300); await a.wait(2000); } },
  // ---------------- Scene 10 ----------------
  s10_privacy: {
    from: 'a9', prep: async page => { await home(page); await go(page, 'you'); },
    run: async a => {
      await a.wait(1200); await a.tap('Hide amounts', { after: 1300 }); a.mark('toggled');
      await a.tap({ sel: '#k2-tab-money' }, { after: 500, approach: 0.3 }); await a.tap('Spending plan', { after: 300, approach: 0.25 });
      a.mark('plan'); await a.wait(2600); a.mark('back');
      await a.tap({ sel: '#k2-back' }, { after: 500, approach: 0.3 }); await a.tap({ sel: '#k2-tab-you' }, { after: 1500, approach: 0.3 });
      a.mark('dark'); await a.tap('Dark mode', { after: 900 }); await a.tap({ sel: '#k2-tab-money' }, { after: 3000 });
    },
  },
  s10_share: {
    from: 'a9', prep: async page => { await home(page); await go(page, 'money'); },
    run: async a => {
      await a.tap('My Savings', { after: 1600 }); await a.tap('My savings plan', { after: 2000 });
      await a.rect('share_icons', { sel: 'button', text: 'Share' }); await a.wait(2500);
      a.mark('help'); await a.tap({ sel: 'button:text-is("Done")' }, { after: 800 });
      await a.tap({ sel: '#k2-tab-you' }, { after: 900 }); await a.tap('Need a hand', { after: 3000 });
    },
  },
};
