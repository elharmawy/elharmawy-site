const HOME = 'https://elharmawy.com/';
const AR_TITLE = 'الهرماوي لاستشارات الأعمال | تأسيس الشركات في الإمارات';
const AR_DESCRIPTION = 'الهرماوي لاستشارات الأعمال في عجمان تساعدك في تأسيس شركتك وإدارتها في الإمارات، وتقدّم استشارات الأعمال والموارد البشرية والضرائب وخدمات المحاسبة ومسك الدفاتر.';

export const config = { path: '/' };

export default async function homeLanguage(request, context) {
  const { pathname, searchParams } = new URL(request.url);
  const lang = searchParams.get('lang');
  if (pathname !== '/' || request.method !== 'GET' || (lang !== 'ar' && lang !== 'en')) return;

  const response = await context.next();
  if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) return response;

  const canonical = `${HOME}?lang=${lang}`;
  let html = (await response.text())
    .replace(/<link rel="canonical" href="[^"]+">/, `<link rel="canonical" href="${canonical}">`)
    .replace(/<meta property="og:url" content="[^"]+">/, `<meta property="og:url" content="${canonical}">`);
  if (lang === 'ar') {
    html = html
      .replace(/<title>[^<]+<\/title>/, `<title>${AR_TITLE}</title>`)
      .replace(/<meta name="description" content="[^"]+">/, `<meta name="description" content="${AR_DESCRIPTION}">`)
      .replace(/<meta property="og:title" content="[^"]+">/, `<meta property="og:title" content="${AR_TITLE}">`)
      .replace(/<meta property="og:description" content="[^"]+">/, `<meta property="og:description" content="${AR_DESCRIPTION}">`);
  } else {
    html = html.replace('<html lang="ar">', '<html lang="en">')
      .replace('<div class="site" id="site" dir="rtl" lang="ar">', '<div class="site" id="site" dir="ltr" lang="en">');
  }
  const headers = new Headers(response.headers);
  // The static resource's validators and transport metadata do not describe this response.
  for (const name of ['content-length', 'content-encoding', 'etag', 'last-modified', 'netlify-cdn-cache-control', 'cdn-cache-control']) headers.delete(name);
  // Do not let a cache reuse one locale's modified HTML for another query string.
  headers.set('cache-control', 'no-store');
  return new Response(html, { status: response.status, headers });
}
