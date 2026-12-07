// Builds edit.json (the full 10-minute composition) from the narration timeline and the recorded shots.
// usage: node edit.js <scratchDir> <out edit.json> [<out captions.srt>]
const fs = require('fs');
const [S, OUT, SRT] = process.argv.slice(2);
const TL = JSON.parse(fs.readFileSync(`${S}/vo/vo_timeline.json`, 'utf8'));
const lines = TL.events.filter(e => e.line !== undefined);
const sceneT = Object.fromEntries(TL.events.filter(e => e.scene_start).map(e => [e.scene_start, e.t]));
const paraStart = {}; for (const l of lines) if (paraStart[l.para] === undefined) paraStart[l.para] = l.start;
const P = i => paraStart[i];
const W = (i, word, nth = 0) => {      // time a word is spoken inside paragraph i
  const ws = lines.filter(l => l.para === i).flatMap(l => l.words);
  const norm = w => w.w.replace(/[^\w’'-]/g, '').toLowerCase(); const q = word.toLowerCase();
  let hits = ws.filter(w => norm(w) === q || norm(w).replace(/-/g, '') === q);
  if (!hits.length) hits = ws.filter(w => norm(w).startsWith(q));
  // Whisper's usual spellings of Kenyan names (Wanjiru is heard as "one Jiru": the name starts at "one")
  const ALIAS = { wanjiru: ['one', 'wanjiro', 'wanjeru'], beti: ['betty', 'betti'], kibe: ['kibet', 'kibbe'], chama: ['charmer', 'chamma', 'charma'], sacco: ['saco', 'sako', 'sacco'] };
  if (!hits.length && ALIAS[q]) hits = ws.filter(w => ALIAS[q].includes(norm(w)));
  if (hits[nth]) return hits[nth].t;
  // Whisper may spell a Kenyan name differently: place the word by its share of the paragraph's script text
  const ln = lines.filter(l => l.para === i); const txt = ln.map(l => l.text).join(' ').split(/\s+/);
  const k = txt.findIndex(w => w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(q.replace(/[^a-z0-9]/g, '')));
  if (k < 0) throw new Error(`word "${word}" not in para ${i}`);
  const t0 = ws.length ? ws[0].t : ln[0].start, t1 = ws.length ? ws[ws.length - 1].t : ln[ln.length - 1].end;
  console.log(`(word "${word}" placed by position in para ${i})`);
  return t0 + (t1 - t0) * k / Math.max(txt.length - 1, 1);
};
const SC = n => sceneT[n];
const meta = {}; const M = shot => (meta[shot] ||= JSON.parse(fs.readFileSync(`${S}/shots_rec/${shot}/meta.json`, 'utf8')));
const mark = (shot, name) => { const e = M(shot).events.find(e => e.k === 'mark' && e.name === name); if (!e) throw new Error(`no mark ${name} in ${shot}`); return e.t; };
const rect = (shot, name) => !fs.existsSync(`${S}/shots_rec/${shot}/meta.json`) ? null : M(shot).events.find(e => e.k === 'rect' && e.name === name);

const clips = [];
// place(shot, t0, t1, anchors=[[clipMarkOrTime, timelineT], ...], opts)
const missing = new Set();
function place(shot, t0, t1, anchors, opts = {}) {
  if (!fs.existsSync(`${S}/shots_rec/${shot}/meta.json`)) { missing.add(shot); return; }
  const m = M(shot); const dur = m.events.find(e => e.k === 'mark' && e.name === 'end').t;
  const map = anchors.map(([c, T]) => [T, typeof c === 'string' ? mark(shot, c) : c]).sort((a, b) => a[0] - b[0]);
  // per-segment speed: fit the clip action between consecutive anchors (0.7x–2.2x); the last segment plays at the clip rate
  const base = opts.rate || 1;
  for (let i = 0; i < map.length; i++) {
    if (i + 1 < map.length) {
      const dT = map[i + 1][0] - map[i][0], dc = map[i + 1][1] - map[i][1];
      map[i][2] = dT > 0.05 ? Math.max(0.7, Math.min(2.6, dc / dT)) : base;
      if (dc / dT < 1 && dc / dT > 0.85) map[i][2] = Math.max(base, map[i][2]);
    } else {
      const dT = t1 - map[i][0], dc = dur - map[i][1];   // tail: slow down a little rather than freeze, never below 0.75
      map[i][2] = dT > 0.5 ? Math.max(0.75, Math.min(base, dc / dT)) : base;
    }
  }
  clips.push({ id: shot + '@' + t0.toFixed(1), shot, dir: shot + '/', frames: m.frames, events: opts.noHand ? [] : m.events.filter(e => e.k !== 'rect'),
    dur, t0, t1, map, noHand: !!opts.noHand, rate: opts.rate || 1 });
}
const XF = 0.35; // crossfade overlap between consecutive clips

// ---------------- Scene 1 (0–14.3): welcome, features, pull-back ----------------
place('s1_splash', 0, 3.4 + XF, [[mark('s1_splash', 'load') + 0.9, 0]], { noHand: true });
place('s1_tour', 3.4, 8.4 + XF, [['money', 3.4]], { noHand: true });
place('s1_tour', 8.4, SC(2) + XF, [['money', 8.4], ['pull', 10.4]]);
// ---------------- Scene 2 ----------------
place('s2_karibu', SC(2), SC(3) + XF, [['start', SC(2)], ['ring', P(2) - 0.4], ['badges', P(3) + 0.5], ['earn', P(3) + 11.5]]);
// ---------------- Scene 3 ----------------
place('s3_guest', SC(3), SC(4) + XF, [['start', SC(3) + 1.0], ['grid', P(5) - 0.3], ['school', W(6, 'Wanjiru')], ['save', P(7) - 0.4], ['add', P(9) + 0.6]]);
// ---------------- Scene 4 ----------------
place('s4_onboard', SC(4), SC(5) + XF, [['start', SC(4) + 1.5], ['earn', P(10) + 1.0], ['salary', P(11) + 0.2], ['slide', P(12) + 0.3], ['help', P(13) + 0.2], ['coach', P(14)], ['beti', W(14, 'Beti') - 0.5], ['time', P(15) + 0.3]]);
// ---------------- Scene 5 ----------------
place('s5_home', SC(5), P(18) + XF, [['start', SC(5) + 1.0], ['run', P(17) + 0.4]]);
place('s5_fab_sms', P(18), SC(6) + XF, [['start', P(18) - 1.2], ['menu', P(18) + 0.4], ['paste', W(18, 'paste') - 0.2]]);
// ---------------- Scene 6 ----------------
place('s6_hub', SC(6), P(20) + XF, [['start', SC(6) + 1.2]]);
place('s6_quick', P(20), P(21) + XF, [['start', P(20) - 0.3]]);
place('s6_budget', P(21), P(22) + XF, [['start', P(21) - 0.3]]);
place('s6_track', P(22), P(23) + XF, [['start', P(22) - 0.3]]);
place('s6_bills', P(23), P(24) + XF, [['start', P(23) - 0.3]], { rate: 1.35 });
place('s6_goals', P(24), P(25) + XF, [['start', P(24) - 0.3]], { rate: 1.3 });
place('s6_shop', P(25), P(26) + XF, [['start', P(25) - 0.3]], { rate: 1.45 });
place('s6_calc', P(26), P(27) + XF, [['start', P(26) - 0.3]]);
place('s6_loans', P(27), SC(7) + XF, [['start', P(27) - 0.3], ['sim', P(27) + 12.0]], { rate: 1.25 });
// ---------------- Scene 7 ----------------
place('s7_hub', SC(7), P(29) + XF, [['start', SC(7) + 1.0]]);
place('s7_sale', P(29), P(30) + XF, [['start', P(29) - 0.4]]);
place('s7_quote', P(30), P(31) + XF, [['start', P(30) - 0.5], ['quote', W(30, 'commission') - 0.3], ['invoice', W(30, 'invoice') - 0.6]]);
place('s7_route', P(31), P(32) + XF, [['start', P(31) - 0.3]]);
place('s7_revenue', P(32), P(33) + XF, [['start', P(32) - 0.3]]);
place('s7_cash', P(33), P(34) + XF, [['start', P(33) - 0.3]]);
place('s7_team', P(34), P(35) + XF, [['start', P(34) - 0.3]]);
place('s7_payroll', P(35), SC(8) + XF, [['start', P(35) - 0.3], ['payslip', W(35, 'payslips') + 0.3]], { rate: 1.15 });
// ---------------- Scene 8 ----------------
place('s8_portfolio', SC(8), P(37) + XF, [['start', SC(8) + 1.0]]);
place('s8_proj', P(37), P(38) + XF, [['start', P(37) - 0.3]]);
place('s8_value', P(38), P(39) + XF, [['view', P(38) - 0.2]]);
place('s8_lessons', P(39), P(40) + XF, [['start', P(39) - 0.3]]);
place('s8_brief', P(40), SC(9) + XF, [['start', P(40) - 0.3]]);
// ---------------- Scene 9 ----------------
place('s9_chat', SC(9), P(43) + XF, [['start', SC(9) + 1.0], ['type', W(42, 'type') - 0.4]]);
place('s9_journey', P(43), P(44) + XF, [['start', P(43) - 0.3], ['tiers', W(43, 'Soil') - 1.6]]);
place('s9_year', P(44), P(45) + XF, [['start', P(44) - 0.3]]);
place('s9_points', P(45), P(46) + XF, [['start', P(45) - 0.3], ['circle', W(45, 'chama') + 1.0]]);
place('s9_invite', P(46), SC(10) + XF, [['start', P(46) - 0.3]]);
// ---------------- Scene 10 ----------------
place('s10_privacy', SC(10), P(48) + XF, [['start', SC(10) + 0.8], ['toggled', W(47, 'Hide') + 0.5], ['plan', W(47, 'Hide') + 1.6], ['back', W(47, 'Hide') + 2.7], ['dark', W(47, 'dark') + 1.5]]);
place('s10_share', P(48), SC(11) + XF, [['start', P(48) - 0.3], ['help', W(48, 'hand') - 0.8]]);
// ---------------- Scene 11: montage + pull back + end card ----------------
const m0 = SC(11);
place('s3_guest', m0, m0 + 4.2 + XF, [['save', m0 - 0.6]]);
place('s7_sale', m0 + 4.2, m0 + 8.4 + XF, [['start', m0 + 4.2 - 2.0]]);
place('s8_portfolio', m0 + 8.4, m0 + 12.6 + XF, [['start', m0 + 8.4 - 9.5]]);
place('s1_tour', m0 + 12.6, 600, [['pull', m0 + 15.5]]);

// ---------------- camera ----------------
const R = { x: 1250, y: 545, s: 1.1, ry: -9, rx: 3, rz: 0 };          // resting: phone right of centre
const C = { x: 960, y: 545, s: 1.0, ry: -2, rx: 2, rz: 0 };           // centred
const focus = (sx, sy, s, fx = 1080, fy = 540, extra = {}) => ({ x: fx - s * (13 + sx - 208), y: fy - s * (57 + sy - 435), s, ry: -4, rx: 1, rz: 0, ...extra });
const cam = [];
const key = (t, o, ease) => cam.push({ t, ...o, ...(ease ? { ease } : {}) });
// hook: frame 0 is already moving (papercut-hook: no establishing fade): the phone is rising into frame
// while the paper props tumble in, then the camera dollies in toward the screen.
key(0, { x: 960, y: 980, s: 0.7, ry: 8, rx: 10, rz: -3 }, 'linear');
key(0.9, { x: 960, y: 700, s: 0.78, ry: 3, rx: 6, rz: -1 });
key(3.2, { x: 960, y: 600, s: 0.92, ry: -3, rx: 3, rz: 0 });
key(3.7, focus(195, 250, 1.75, 960, 470));                             // features light up, pan across
key(6.4, focus(195, 560, 1.75, 960, 560));
key(7.9, focus(195, 740, 1.6, 960, 640));
key(9.0, { ...C, s: 1.0 });                                             // pull back to reveal hands
key(13.6, { ...C, s: 0.96 });
// generic: for each scene, settle phone to the right, then subtle push-ins per clip
const scenes = [2, 3, 4, 5, 6, 7, 8, 9, 10];
for (const n of scenes) { key(SC(n) - 0.2, cam[cam.length - 1] && n === 2 ? { ...C, s: 0.96 } : { ...R, s: 1.06 }); key(SC(n) + 1.2, { ...R }); }
// targeted push-ins (focus on what the narration talks about)
const push = (t0, t1, sx, sy, s = 1.45, fx = 1080) => { key(t0, { ...R }); key(t0 + 0.9, focus(sx, sy, s, fx)); key(t1 - 0.9, focus(sx, sy + 10, s, fx)); key(t1, { ...R }); };
push(P(2) - 0.2, P(3) - 0.3, 195, 300, 1.5);              // Make / Grow / Protect ring
push(P(3) + 0.5, P(3) + 9.5, 195, 390, 1.55, 1290);   // keep clear of the callout             // not a loan app, not a betting app, no PIN
push(P(7) + 0.4, P(8) + 2.5, 195, 220, 1.4);              // KES 8,757 a month
push(P(11) + 6.5, P(12) - 0.5, 195, 330, 1.4, 1290);            // take-home worked out
push(W(14, 'Kibe') - 0.6, P(15) - 0.6, 195, 420, 1.3);    // coaches
push(P(36) + 3.5, P(37) - 0.6, 195, 640, 1.35);           // asset chips
push(P(42) + 0.4, P(43) - 0.4, 195, 700, 1.3);            // chat typing
cam.sort((a, b) => a.t - b.t);
// remove keys that fall inside a push window from the generic pass (keep order sane)
// ending: centre and gently pull back
key(SC(11) - 0.2, { ...R }); key(SC(11) + 0.8, { ...C, s: 1.02 }); key(m0 + 12.6, { ...C, s: 1.02 }); key(m0 + 21, { ...C, s: 0.84, ry: 4, rx: 5 });
key(600, { ...C, s: 0.82, ry: 5, rx: 5 });
cam.sort((a, b) => a.t - b.t);

// ---------------- highlights ----------------
const highlights = [];
const hl = (t0, t1, shot, names, stagger = 0) => {
  const rs = names.map(n => rect(shot, n)).filter(Boolean).map(r => [r.x - 4, r.y - 4, r.w + 8, r.h + 8]);
  if (rs.length) highlights.push({ t0, t1, rects: rs, stagger });
};
{ const fab = ['Save to a goal', 'Add an investment', 'Log a sale', 'I received money', 'I spent money', 'Paste M-Pesa SMS'];
  const at = [W(18, 'Save'), W(18, 'investment'), W(18, 'sale'), W(18, 'in'), W(18, 'out'), W(18, 'paste')];
  const rs = fab.map(n => rect('s5_fab_sms', 'fab_' + n));
  if (rs.every(Boolean)) highlights.push({ t0: at[0] - 0.2, t1: W(18, 'paste') + 1.6, rects: rs.map(r => [r.x - 4, r.y - 3, r.w + 8, r.h + 6]), delays: at.map(x => x - at[0]) }); }
hl(3.6, 8.2, 's1_tour', ['tile_Left to spend', 'tile_Saved', 'tile_Invested', 'tile_Owed', 'nav_today', 'nav_money', 'nav_biz', 'nav_you', 'nav_fab'], 0.42);
hl(W(20, 'debt') - 0.2, P(21) - 0.5, 's6_quick', ['qa_Debt-free date', 'qa_Quick net worth', 'qa_Retirement check', 'qa_Cash for the week'], 1.0);
hl(W(36, 'SACCO') - 0.3, P(37) - 0.4, 's8_portfolio', ['chip_SACCO', 'chip_Bank deposit', 'chip_T-bills', 'chip_Land'], 0.7);

// ---------------- title cards + callouts ----------------
const cards = [
  [2, '01', 'What is<br>Kibeti?', 'Your money coach, in your pocket.'],
  [3, '02', 'Start free,<br>with a goal', 'Clear steps, no guesswork.'],
  [4, '03', 'A plan built<br>around you', 'Your pay, your hustle, your coach.'],
  [5, '04', 'Home and<br>the + button', 'Quick wins and shortcuts, one tap away.'],
  [6, '05', 'Money: plan,<br>track, save', 'Budget, spending, bills, goals and loans.'],
  [7, '06', 'Business: sell,<br>invoice, pay', 'Kept apart from your personal money.'],
  [8, '07', 'Grow your<br>money', 'Everything you own, in one place.'],
  [9, '08', 'Your coach and<br>community', 'One small step a day.'],
  [10, '09', 'Private, safe,<br>yours', 'Your money, your eyes only.'],
].map(([n, num, title, sub]) => ({ t0: SC(n) + 0.1, t1: (n === 2 ? P(2) - 0.2 : P(lines.find(l => l.scene === n).para) + 2.2), num, title, sub, y: 330 }));
const co = (t0, t1, text, sub = '', y = 420) => ({ t0, t1, text, sub, y });
const nextAfter = t => { const c = cards.find(c => c.t0 > t); return c ? c.t0 - 0.3 : 600; };
const callouts = [
  co(P(2) + 0.2, P(3) - 0.6, 'Make · Grow · Protect', 'Three things, one money coach.'),
  co(P(3) + 0.6, P(4) - 3.6, 'Not a loan app. Not a betting app.', 'No PIN asked. Your M-Pesa and bank money stay yours.'),
  co(P(5) + 0.2, P(6) - 0.4, 'What are you saving for?', 'School fees, a plot, rent, a car, a wedding, stock…'),
  co(P(7) + 0.3, P(9) - 0.5, 'KES 8,757 a month', 'or KES 2,014 a week · KES 288 a day'),
  co(P(9) + 0.4, SC(4) - 0.5, 'One number to aim for', 'Every goal added up, every month.'),
  co(P(11) + 0.3, P(12) - 0.4, 'Real take-home: KES 57,877', 'After PAYE, NSSF, SHIF and the Housing Levy.'),
  co(P(12) + 0.3, P(13) - 0.4, 'When could I go full-time?', 'Slide the date. Slide the growth rate.'),
  co(P(13) + 0.3, P(14) - 0.4, 'Tell Kibeti what matters', 'Spending, saving, business or debt.'),
  co(P(14) + 0.3, P(15) - 0.4, 'Kibe · Beti · Tibi', 'Direct, warm or loyal. Switch anytime.'),
  co(P(15) + 0.3, SC(5) - 0.5, 'Your daily check-in', 'Before work, at lunch or in the evening.'),
  co(P(16) + 0.3, P(17) - 0.4, 'Your first 5 minutes', 'Quick wins. Each one earns Seeds.'),
  co(P(17) + 0.3, P(18) - 0.4, 'Your daily Money Run', 'Sustainable, not perfect.'),
  co(P(18) + 0.3, SC(6) - 0.5, 'Paste an M-Pesa SMS', 'Kibeti picks out every transaction for you.'),
  co(P(19) + 0.3, P(20) - 0.4, 'Your money, on one screen', 'Take-home, savings, investments and what you owe.'),
  co(P(20) + 0.3, P(21) - 0.4, 'Quick answers', 'A rough picture in 30 seconds.'),
  co(P(21) + 0.3, P(22) - 0.4, 'Auto Budget', 'An expert spending plan, built from your pay.'),
  co(P(22) + 0.3, P(23) - 0.4, 'Track what you actually spend', 'Log as you go, or paste M-Pesa messages.'),
  co(P(23) + 0.3, P(24) - 0.4, 'Bills and renewals', 'Kibeti remembers every due date.'),
  co(P(24) + 0.3, P(25) - 0.4, 'Watch each goal grow'),
  co(P(25) + 0.3, P(26) - 0.4, 'Shopping list and basket', 'Stay within budget at the till.'),
  co(P(26) + 0.3, P(27) - 0.4, 'Free calculators', 'Pay, M-Pesa charges, Fuliza and business.'),
  co(P(27) + 0.3, SC(7) - 0.5, 'Loans and debts', 'Track them, simulate payments, see your debt-free date.'),
  co(P(28) + 0.3, P(29) - 0.4, 'Your business, kept separate'),
  co(P(29) + 0.3, P(30) - 0.4, 'Log a sale in seconds'),
  co(P(30) + 0.3, P(31) - 0.4, 'Quote → invoice, in one tap', 'Amani Events Ltd · KES 84,000'),
  co(P(31) + 0.3, P(32) - 0.4, 'Route plan', 'Plan customer visits and track every trip.'),
  co(P(32) + 0.3, P(33) - 0.4, 'Targets and break-even', 'Know exactly when you start making profit.'),
  co(P(33) + 0.3, P(34) - 0.4, 'Cash flow, three months ahead'),
  co(P(34) + 0.3, P(35) - 0.4, 'Selling with a team? Meet Mauzo360', 'Reps, routes, targets and commission.'),
  co(P(35) + 0.3, SC(8) - 0.5, 'Payroll made simple', 'PAYE, NSSF, SHIF, payslips and P9A forms.'),
  co(P(36) + 0.3, P(37) - 0.4, 'Everything you own', 'SACCO, savings, T-bills… even property.'),
  co(P(37) + 0.3, P(38) - 0.4, 'Ten-year projections', 'After inflation, and if you do nothing.'),
  co(P(38) + 0.2, P(39) - 0.4, 'What is your business worth?'),
  co(P(39) + 0.3, P(40) - 0.4, 'Money lessons', 'IPOs, Fuliza and saving, in plain language.'),
  co(P(40) + 0.3, SC(9) - 0.5, 'The Money Brief', 'Kenya’s financial news, decoded for your pocket.'),
  co(P(42) + 0.3, P(43) - 0.4, 'Just type “lunch 350”', 'Ask anything. Kibeti logs it for you.'),
  co(P(43) + 0.3, P(44) - 0.4, '90-day journey', 'Soil → Sprout → Root → … → Farm'),
  co(P(44) + 0.3, P(45) - 0.4, 'Your year, planned', 'Paydays, school terms and busy seasons.'),
  co(P(45) + 0.3, P(46) - 0.4, 'Points, badges and Money Circles', 'Grow together with your chama.'),
  co(P(46) + 0.3, SC(10) - 0.5, 'Invite and earn', '20% for 12 months, then 5% for life.'),
  co(P(47) + 0.3, P(48) - 0.4, 'Hide amounts in one tap', 'Dark mode for the evening, too.'),
  co(P(48) + 0.3, SC(11) - 0.5, 'Save, print or share as PDF', 'Need a hand? We’re on WhatsApp.'),
];

// keep callouts clear of title cards
for (const c of callouts) for (const k of cards) if (c.t0 < k.t1 + 0.2 && c.t1 > k.t0) c.t0 = Math.max(c.t0, k.t1 + 0.25);
const calloutsOk = callouts.filter(c => c.t1 - c.t0 > 1.8);
callouts.length = 0; callouts.push(...calloutsOk);
const edit = {
  fps: 30, duration: 600, root: `file://${S}/shots_rec/`, clips, cam, highlights, cards, callouts,
  welcome: { t0: 0, t1: 2.9, y: 70 }, hook: { out0: 7.5, out1: 8.7 },
  wipes: [3, 4, 5, 6, 7, 8, 9, 10, 11].map(n => SC(n) - 0.4),
  end: { t0: 589.2 }, fades: [{ t0: 599.2, t1: 600, from: 0, to: 0.0 }],
};
// word-by-word captions: script words (correct spelling) timed by aligning them to Whisper's words
const nrm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
function timeScriptWords(l) {
  const sw = l.text.replace(/\*\*?/g, '').split(/\s+/).filter(Boolean), ww = (l.words || []).map(w => ({ ...w, e: w.e ?? w.t + (w.d || 0.2) }));
  const a = sw.map(nrm), b = ww.map(w => nrm(w.w));
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] && a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const T = sw.map(() => null);
  for (let i = 0, j = 0; i < n && j < m;) { if (a[i] && a[i] === b[j]) { T[i] = { t: ww[j].t, e: ww[j].e }; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const t0 = ww.length ? ww[0].t : l.start, t1 = ww.length ? ww[ww.length - 1].e : l.end;
  for (let i = 0; i < n;) {       // spread unmatched runs (numbers, names) over the gap between their neighbours
    if (T[i]) { i++; continue; } let k = i; while (k < n && !T[k]) k++;
    const g0 = i ? T[i - 1].e : t0, g1 = k < n ? T[k].t : t1, len = sw.slice(i, k).reduce((s, w) => s + w.length + 1, 0);
    let acc = 0; for (let q = i; q < k; q++) { const d = (sw[q].length + 1) / len * Math.max(g1 - g0, 0.12 * (k - i)); T[q] = { t: g0 + acc, e: g0 + acc + d }; acc += d; }
    i = k;
  }
  return sw.map((w, i) => ({ w, t: +T[i].t.toFixed(3), e: +Math.max(T[i].e, T[i].t + 0.08).toFixed(3) }));
}
const captions = [];
for (const l of lines) {
  const ws = timeScriptWords(l); let cur = [];
  const flush = () => { if (cur.length) captions.push({ words: cur }); cur = []; };
  ws.forEach((w, i) => {
    cur.push(w); const chars = cur.reduce((s, x) => s + x.w.length + 1, 0), nx = ws[i + 1];
    if (!nx) return flush();
    if ((/[.?!:;]$/.test(w.w) && cur.length >= 2) || (/,$/.test(w.w) && cur.length >= 3) || (chars + nx.w.length > 40 && !(/[.?!:;,]$/.test(nx.w) && chars + nx.w.length <= 48)) || (cur.length >= 7 && !/[.?!:;,]$/.test(nx.w))) flush();
  });
}
captions.forEach((c, i) => { c.t0 = c.words[0].t - 0.08; const nx = captions[i + 1]; c.t1 = Math.min(nx ? nx.words[0].t - 0.08 : 1e9, c.words[c.words.length - 1].e + 0.7); });
edit.captions = captions;
// chapters (YouTube description, MP4 chapter markers, WhatsApp clips). tag: show a small on-screen label (no scene card there)
edit.chapters = [
  [0, 'Welcome'], [SC(2), 'What is Kibeti?'], [SC(3), 'Set your first goal'], [SC(4), 'Your personal plan'],
  [SC(5), 'Home & your daily Money Run'], [SC(6), 'Spending plan & tracking'], [P(23) - 0.5, 'Bills & savings goals', 1],
  [P(25) - 0.5, 'Shopping, calculators & loans', 1], [SC(7), 'Business: sales & invoices'], [P(34) - 0.5, 'Team sales & payroll', 1],
  [SC(8), 'Investments & growing your money'], [SC(9), 'Your coach & 90-day journey'], [P(45) - 0.5, 'Points, badges & referrals', 1],
  [SC(10), 'Privacy & safety'], [SC(11), 'Get started'],
].map(([t, title, tag]) => ({ t: +t.toFixed(3), title, tag: !!tag }));
fs.writeFileSync(require('path').dirname(OUT) + '/chapters.json', JSON.stringify(edit.chapters, null, 1));
fs.writeFileSync(OUT, JSON.stringify(edit));
if (missing.size) console.log('MISSING shots:', [...missing].join(' '));
console.log('PUSHFIX', JSON.stringify([[P(3) + 0.5, P(3) + 9.5], [P(11) + 6.5, P(12) - 0.5]]));
console.log('clips', clips.length, 'cam keys', cam.length, 'callouts', callouts.length);

// captions (SRT), one per spoken sentence
if (SRT) {
  const ts = t => { const ms = Math.round(t * 1000); const h = Math.floor(ms / 3.6e6), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
  const clean = s => s.replace(/\*\*?/g, '');
  fs.writeFileSync(SRT, lines.map((l, i) => `${i + 1}\n${ts(l.start)} --> ${ts(l.end + 0.25)}\n${clean(l.text)}\n`).join('\n'));
}
