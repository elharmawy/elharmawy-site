import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const host = 'https://elharmawy.com';
const slugs = ['company-setup-ajman', 'ajman-company-setup-cost', 'accounting-tax', 'hr-consultancy'];
const pricedPages = ['company-setup-ajman', 'accounting-tax'];
const route = (lang, slug) => `/${lang === 'en' ? 'en/' : ''}${slug}`;
const source = (path) => readFile(new URL(`..${path}`, import.meta.url), 'utf8');

test('service pages render localized, crawlable HTML at all eight URLs', async t => {
  const server = createServer(async (req, res) => {
    try {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(await source(`${new URL(req.url, host).pathname}.html`));
    } catch (err) { res.destroy(err); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const sitemap = await source('/sitemap.xml');
  const homepage = await source('/index.html');
  for (const slug of slugs) {
    for (const [lang, dir, alternate] of [['ar', 'rtl', 'en'], ['en', 'ltr', 'ar']]) {
      const path = route(lang, slug);
      const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`);
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, new RegExp(`<html lang="${lang}" dir="${dir}">`));
      assert.equal((html.match(/<h1>/g) || []).length, 1);
      assert.match(html, /<title>[^<]+<\/title>/);
      assert.match(html, /<meta name="description" content="[^"]+">/);
      assert.ok(html.includes(`<link rel="canonical" href="${host}${path}">`));
      for (const pair of ['ar', 'en', 'x-default']) {
        assert.ok(html.includes(`<link rel="alternate" hreflang="${pair}" href="${host}${route(pair, slug)}">`));
      }
      assert.ok(html.includes(`href="${route(alternate, slug)}" lang="${alternate}" hreflang="${alternate}"`));
      assert.ok(html.includes('https://wa.me/971563469000?text='));
      assert.doesNotMatch(html, /971555128551|noindex|href="https:\/\/files\.instinct\.com/);
      // The two existing Arabic pages keep their published fees; every other page stays price-free.
      if (!(lang === 'ar' && pricedPages.includes(slug))) assert.doesNotMatch(html, /\bAED\b|\d\s*درهم/);
      else assert.match(html, /\bAED\b|\d\s*درهم/);
      assert.match(html, /HBC · ELHARMAWY\.COM/);
      assert.match(html, lang === 'ar' ? /الموافقات تخضع لقوانين دولة الإمارات/ : /Approvals are subject to UAE law/);
      assert.equal(sitemap.split(`<loc>${host}${path}</loc>`).length, 2);
      assert.ok(homepage.includes(`<a href="${path}">`));
    }
  }
});

test('free quote review keeps a no-price checklist and asks visitors to redact details', async () => {
  for (const [lang, free, checklist, privacy] of [
    ['ar', /مراجعة مجانية لعرض التأسيس/, /مشمول \/ غير مشمول \/ يحتاج تأكيدًا/, /إخفاء البيانات الشخصية/],
    ['en', /free setup quote review/, /included, excluded or needs confirmation/, /Hide personal details/]
  ]) {
    const html = await source(`${route(lang, 'ajman-company-setup-cost')}.html`);
    assert.match(html, free);
    assert.match(html, checklist);
    assert.match(html, privacy);
    assert.match(html, lang === 'ar' ? /ليست جهة مراجعة مستقلة/ : /not an independent reviewer/);
  }
});
