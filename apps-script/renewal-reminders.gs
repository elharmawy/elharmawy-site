/**
 * HBC renewal reminder emails (elharmawy.com/renew).
 *
 * Runs every day at 9 AM Dubai time inside the Google account info@elharmawy.com.
 * It reads the "HBC Website Leads" sheet (filled by the website form), finds rows whose
 * source is "renew_tool", and emails the client 30, 14, 7 and 1 days before each date
 * and on the day itself. Every email sent is logged in the "Reminders Sent" tab so no
 * reminder goes twice. Emails in the "Unsubscribed" tab (column A) get nothing.
 *
 * Setup (once): paste this file into the Apps Script project of the leads sheet
 * (Extensions > Apps Script), save, choose `installDailyTrigger` and press Run, then approve.
 */

var REMINDER_DAYS = [30, 14, 7, 1, 0];
var LEADS_SHEET_NAME = 'HBC Website Leads';
var SENT_TAB = 'Reminders Sent';
var UNSUB_TAB = 'Unsubscribed';
var TZ = 'Asia/Dubai';
var WA = 'https://wa.me/971563469000';

function installDailyTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendRenewalReminders') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sendRenewalReminders').timeBased().everyDays(1).atHour(9).inTimezone(TZ).create();
}

/* Pure helpers (tested in tests/reminders.test.cjs). */
function parseRenewMessage(msg) {
  var out = [];
  var m = String(msg || '').match(/Licence expiry:\s*(\d{4}-\d{2}-\d{2})/);
  if (m) out.push({ key: 'lic', date: m[1], en: 'Trade licence', ar: 'الرخصة التجارية' });
  m = String(msg || '').match(/Establishment card:\s*(\d{4}-\d{2}-\d{2})/);
  if (m) out.push({ key: 'est', date: m[1], en: 'Establishment card', ar: 'بطاقة المنشأة' });
  m = String(msg || '').match(/Tenancy:\s*(\d{4}-\d{2}-\d{2})/);
  if (m) out.push({ key: 'ten', date: m[1], en: 'Tenancy contract', ar: 'عقد الإيجار' });
  return out;
}
function daysBetween(todayIso, dateIso) {
  var a = Date.UTC(+todayIso.slice(0, 4), +todayIso.slice(5, 7) - 1, +todayIso.slice(8, 10));
  var b = Date.UTC(+dateIso.slice(0, 4), +dateIso.slice(5, 7) - 1, +dateIso.slice(8, 10));
  return Math.round((b - a) / 86400000);
}
function dueReminders(todayIso, msg) {
  return parseRenewMessage(msg).map(function (d) { d.left = daysBetween(todayIso, d.date); return d; })
    .filter(function (d) { return REMINDER_DAYS.indexOf(d.left) !== -1; });
}
function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim()); }
function escHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

function buildEmail(name, items) {
  var whenAr = function (n) { return n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : 'بعد ' + n + ' يوم'; };
  var whenEn = function (n) { return n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days'; };
  var soonest = Math.min.apply(null, items.map(function (i) { return i.left; }));
  var subject = 'تذكير: ' + items.map(function (i) { return i.ar; }).join(' و') + ' ' + whenAr(soonest) + ' | Renewal reminder';
  var rowsAr = items.map(function (i) { return '<li><b>' + i.ar + '</b>: بتنتهي ' + whenAr(i.left) + ' (' + i.date + ')</li>'; }).join('');
  var rowsEn = items.map(function (i) { return '<li><b>' + i.en + '</b> expires ' + whenEn(i.left) + ' (' + i.date + ')</li>'; }).join('');
  var html =
    '<div style="font-family:Tahoma,Arial,sans-serif;max-width:560px;margin:auto;color:#011F43">' +
    '<div style="background:#011F43;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0;font-weight:bold">EL HARMAWY BUSINESS CONSULTANCY · الهرماوي لاستشارات الأعمال</div>' +
    '<div dir="rtl" style="padding:16px 18px;border:1px solid #DCE2EA;border-top:0">' +
    '<p>أهلًا ' + escHtml(name || '') + '،</p><p>ده تذكير بالمواعيد اللي سجلتها عندنا:</p><ul>' + rowsAr + '</ul>' +
    '<p>نقدر نجدّدلك قبل الميعاد. كلّمنا واتساب: <a href="' + WA + '">056 346 9000</a></p></div>' +
    '<div dir="ltr" style="padding:16px 18px;border:1px solid #DCE2EA;border-top:0">' +
    '<p>Hello ' + escHtml(name || '') + ', this is a reminder for the dates you saved with us:</p><ul>' + rowsEn + '</ul>' +
    '<p>We can renew it for you before the date. WhatsApp: <a href="' + WA + '">+971 56 346 9000</a></p></div>' +
    '<p style="font-size:12px;color:#6B7A90;padding:8px 18px">EL HARMAWY BUSINESS CONSULTANCY - F.Z.E · Ajman Free Zone · elharmawy.com<br>' +
    'لو مش عايز التذكيرات دي رد بكلمة «إيقاف». To stop these reminders, reply STOP. Approvals are subject to UAE laws.</p></div>';
  return { subject: subject, html: html };
}

function headerIndex_(headers, names) {
  var low = headers.map(function (h) { return String(h).toLowerCase().trim(); });
  for (var i = 0; i < names.length; i++) { var k = low.indexOf(names[i]); if (k !== -1) return k; }
  for (var j = 0; j < names.length; j++) { for (var x = 0; x < low.length; x++) if (low[x].indexOf(names[j]) !== -1) return x; }
  return -1;
}
function tab_(ss, name, header) {
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); }
  return sh;
}

function sendRenewalReminders() {
  var files = DriveApp.getFilesByName(LEADS_SHEET_NAME);
  if (!files.hasNext()) throw new Error('Sheet not found: ' + LEADS_SHEET_NAME);
  var ss = SpreadsheetApp.open(files.next());
  var leads = ss.getSheets()[0];
  var data = leads.getDataRange().getValues();
  if (data.length < 2) return;
  var h = data[0];
  var cSource = headerIndex_(h, ['source']), cMsg = headerIndex_(h, ['message']), cEmail = headerIndex_(h, ['email']);
  var cName = headerIndex_(h, ['name', 'full name']), cId = headerIndex_(h, ['id']);
  if (cSource < 0 || cMsg < 0 || cEmail < 0) throw new Error('Leads sheet is missing source, message or email columns');

  var sent = tab_(ss, SENT_TAB, ['sent_at', 'lead', 'email', 'item', 'date', 'days_before']);
  var sentKeys = {};
  sent.getDataRange().getValues().slice(1).forEach(function (r) { sentKeys[[r[1], r[3], r[4], r[5]].join('|')] = true; });
  var unsub = {};
  tab_(ss, UNSUB_TAB, ['email']).getDataRange().getValues().slice(1).forEach(function (r) { unsub[String(r[0]).toLowerCase().trim()] = true; });

  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (String(row[cSource]).trim() !== 'renew_tool') continue;
    var email = String(row[cEmail] || '').trim();
    if (!validEmail(email) || unsub[email.toLowerCase()]) continue;
    var leadKey = cId >= 0 && row[cId] ? String(row[cId]) : 'row' + (i + 1);
    var due = dueReminders(today, row[cMsg]).filter(function (d) { return !sentKeys[[leadKey, d.key, d.date, d.left].join('|')]; });
    if (!due.length) continue;
    var mail = buildEmail(cName >= 0 ? row[cName] : '', due);
    MailApp.sendEmail({ to: email, subject: mail.subject, htmlBody: mail.html, name: 'El Harmawy | الهرماوي', replyTo: 'info@elharmawy.com' });
    due.forEach(function (d) { sent.appendRow([new Date(), leadKey, email, d.key, d.date, d.left]); });
  }
}

if (typeof module !== 'undefined') module.exports = { parseRenewMessage: parseRenewMessage, daysBetween: daysBetween, dueReminders: dueReminders, buildEmail: buildEmail, validEmail: validEmail };
