// games.thevaughnlab.com/craps/... serves the Craps game from its own site, craps.thevaughnlab.com.
// Being on the games site keeps it inside the home-screen app's scope, so it opens full-screen like
// the other games instead of in a cramped in-app browser. The family lock (_middleware.js) runs first.
// Craps builds with relative paths (base: './' in its vite.config.ts), which is what makes this work.
const UPSTREAM = 'https://craps.thevaughnlab.com';

export async function onRequest({ request }) {
  const url = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405 });
  }
  // The game's files are relative to the page, so the page must be /craps/ with the slash
  if (url.pathname === '/craps') return Response.redirect(`${url.origin}/craps/${url.search}`, 301);

  const path = url.pathname.slice('/craps'.length) || '/';
  const headers = new Headers();
  for (const h of ['accept', 'accept-language', 'if-none-match', 'if-modified-since', 'user-agent']) {
    const v = request.headers.get(h);
    if (v) headers.set(h, v);
  }
  const res = await fetch(UPSTREAM + path + url.search, { method: request.method, headers, redirect: 'manual' });

  const out = new Response(res.body, res);
  // Keep any redirect from the Craps site inside /craps/
  const loc = res.headers.get('location');
  if (loc) {
    const to = new URL(loc, UPSTREAM + path);
    if (to.origin === UPSTREAM) out.headers.set('location', '/craps' + to.pathname + to.search);
  }
  out.headers.delete('set-cookie');
  return out;
}
