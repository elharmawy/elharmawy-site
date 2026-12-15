// Run: node tests/reminders.test.cjs
const r = require('../apps-script/renewal-reminders.gs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const msg = 'Licence expiry: 2027-01-15 (Ajman Free Zone) · Establishment card: 2026-12-23 · Tenancy: 2027-03-01';
ok(r.parseRenewMessage(msg).length === 3, 'reads licence, establishment card and tenancy dates');
ok(r.daysBetween('2026-12-16', '2027-01-15') === 30, '30 days counted across the year end');
ok(r.dueReminders('2026-12-16', msg).map(d => d.key).join() === 'lic,est', '30 days before licence + 7 before card are due');
ok(r.dueReminders('2026-12-17', msg).length === 0, 'nothing due on an in-between day');
ok(r.dueReminders('2027-01-15', msg).map(d => d.left).join() === '0', 'reminder on the day itself');
ok(r.dueReminders('2027-01-16', msg).length === 0, 'no reminder after the date passed');
const m = r.buildEmail('<b>x</b>', r.dueReminders('2026-12-16', msg));
ok(!/<b>x<\/b>/.test(m.html) && /&lt;b&gt;/.test(m.html), 'client name is escaped in the email');
ok(/الرخصة التجارية/.test(m.subject) && /إيقاف/.test(m.html) && /STOP/.test(m.html), 'subject names the item, email has stop line');
ok(!r.validEmail('abc') && r.validEmail('a@b.co'), 'email check');
if (fails) { console.log(fails + ' failing'); process.exit(1); } else console.log('all passed');
