import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import homeLanguage, { config } from '../netlify/edge-functions/home-language.js';

const original = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const root = 'https://elharmawy.com/';
const htmlResponse = () => new Response(original, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', etag: 'original' } });

function assertAlternates(html) {
  for (const [lang, url] of [['ar', `${root}?lang=ar`], ['en', `${root}?lang=en`], ['x-default', root]]) {
    assert.ok(html.includes(`rel="alternate" hreflang="${lang}" href="${url}"`));
  }
}

test('homepage locale URLs return the correct HTML, canonical and reciprocal alternates', async () => {
  const server = createServer(async (req, res) => {
    const result = await homeLanguage(new Request(`http://${req.headers.host}${req.url}`), { next: htmlResponse }) ?? htmlResponse();
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(await result.text());
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    const expected = [
      ['/', '', 'ar', 'Business Setup', 'Company setup in the UAE'],
      ['/?lang=ar', '?lang=ar', 'ar', 'الهرماوي لاستشارات الأعمال | تأسيس الشركات في الإمارات', 'الهرماوي لاستشارات الأعمال في عجمان تساعدك'],
      ['/?lang=en', '?lang=en', 'en', 'Business Setup', 'Company setup in the UAE'],
      ['/?lang=ar&utm_source=test', '?lang=ar', 'ar', 'الهرماوي لاستشارات الأعمال | تأسيس الشركات في الإمارات', 'الهرماوي لاستشارات الأعمال في عجمان تساعدك']
    ];
    for (const [path, query, lang, title, description] of expected) {
      const response = await fetch(origin + path, { redirect: 'manual' });
      assert.equal(response.status, 200, path);
      const html = await response.text();
      assert.ok(html.includes(`<html lang="${lang}">`), path);
      assert.ok(html.includes(`<title>${title}`), path);
      assert.ok(html.includes(`<meta name="description" content="${description}`), path);
      assert.ok(html.includes(`rel="canonical" href="${root}${query}"`), path);
      assert.ok(html.includes('href="/?lang=en" hreflang="en"'), path);
      assert.ok(html.includes('href="/?lang=ar" hreflang="ar"'), path);
      assertAlternates(html);
      assert.equal(response.headers.get('etag'), query ? null : 'original');
    }
  } finally {
    server.close();
  }
});

test('routing is limited to the homepage GET for an explicit supported language', async () => {
  assert.deepEqual(config, { path: '/' });
  for (const [path, method] of [['/tourism?lang=ar', 'GET'], ['/?lang=fr', 'GET'], ['/', 'GET'], ['/?lang=en', 'POST']]) {
    const result = await homeLanguage(new Request(`${root.slice(0,-1)}${path}`, { method }), { next: () => assert.fail('should leave the request alone') });
    assert.equal(result, undefined);
  }
  for (const result of [new Response('down', { status: 503 }), new Response('text', { status: 200, headers: { 'content-type': 'text/plain' } })]) {
    assert.equal(await homeLanguage(new Request(`${root}?lang=ar`), { next: () => result }), result);
  }
});
