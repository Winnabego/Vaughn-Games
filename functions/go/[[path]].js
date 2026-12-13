// games.thevaughnlab.com/go/... serves the Go game from its own site, go.thevaughnlab.com.
// Being on the games site keeps it inside the home-screen app's scope, so it opens full-screen like
// the other games instead of in a cramped in-app browser. The family lock (_middleware.js) runs first.
// Go builds with relative paths (base: './' in its vite.config.ts) and calls its API and online-play
// connection relative to the page, which is what makes this work. Both addresses share the same rooms.
//
// Unlike Craps, Go also needs:
// - POST passed through (the coach and saved progress),
// - the online-play WebSocket (/go/ws) passed through,
// - the Origin header set to the Go site, because Go's server refuses requests from other sites.
const UPSTREAM = 'https://go.thevaughnlab.com';
const PASS = [
  'accept', 'accept-language', 'content-type', 'if-none-match', 'if-modified-since', 'user-agent',
  'upgrade', 'connection', 'sec-websocket-key', 'sec-websocket-version', 'sec-websocket-protocol', 'sec-websocket-extensions',
];

export async function onRequest({ request }) {
  const url = new URL(request.url);
  if (!['GET', 'HEAD', 'POST'].includes(request.method)) {
    return new Response('Method not allowed', { status: 405 });
  }
  // The game's files are relative to the page, so the page must be /go/ with the slash
  if (url.pathname === '/go') return Response.redirect(`${url.origin}/go/${url.search}`, 301);

  const path = url.pathname.slice('/go'.length) || '/';
  const headers = new Headers();
  for (const h of PASS) {
    const v = request.headers.get(h);
    if (v) headers.set(h, v);
  }
  // Only from this site's own pages (the browser sets Origin); then it is the Go site's own request.
  const origin = request.headers.get('origin');
  if (origin) {
    if (origin !== url.origin) return new Response('Forbidden', { status: 403 });
    headers.set('origin', UPSTREAM);
  }

  const res = await fetch(UPSTREAM + path + url.search, {
    method: request.method,
    headers,
    body: request.method === 'POST' ? request.body : undefined,
    redirect: 'manual',
  });

  // An online-play connection: hand it straight back so the browser and the Go server talk directly
  if (res.status === 101 || res.webSocket) return res;

  const out = new Response(res.body, res);
  // Keep any redirect from the Go site inside /go/
  const loc = res.headers.get('location');
  if (loc) {
    const to = new URL(loc, UPSTREAM + path);
    if (to.origin === UPSTREAM) out.headers.set('location', '/go' + to.pathname + to.search);
  }
  out.headers.delete('set-cookie');
  return out;
}
