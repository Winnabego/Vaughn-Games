// Family only: every page, game and score on this site needs the family link.
//
// Opening  https://games.thevaughnlab.com/?family=<code>  once saves the code in a cookie on that phone or computer
// for a year. Anyone without it gets the "family only" page below, which also has a box to paste the link into
// (needed on iPhone home-screen icons, which keep their own cookies and have no address bar).
//
// Only a fingerprint (SHA-256) of the code is kept here, so the code itself is never in this repository.
// To change the code (say the link got passed around): make a new one, put its fingerprint in FAMILY_CODE_SHA256
// and send the new link to the family. Everyone has to open the new link once. See README.md, "Family link".

const FAMILY_CODE_SHA256 = '6741612bde1f304a018e6ccf13a3247267328a950ec8a04f8a500e5bc6499f82';
const COOKIE = 'vg_family';
const YEAR = 60 * 60 * 24 * 365;

// Home-screen icons and app manifests stay open, so adding a game to the home screen shows the right icon
// even before the phone has the code. They give nothing away.
const OPEN = [/^\/favicon\.ico$/, /^\/([a-z-]+\/)?manifest\.webmanifest$/, /^\/([a-z-]+\/)?icon[\w-]*\.(png|svg)$/, /^\/icons\/[\w-]+\.(png|svg)$/];

async function fingerprint(code) {
  const bytes = new TextEncoder().encode('vaughn-games:' + code);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Takes the code alone or a whole pasted link, in any letter case.
function cleanCode(raw) {
  let s = String(raw || '').trim();
  const m = s.match(/[?&]family=([^&#\s]+)/i);
  if (m) s = decodeURIComponent(m[1]);
  return s.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 64);
}

async function isFamily(code) {
  return !!code && (await fingerprint(code)) === FAMILY_CODE_SHA256;
}

function readCookie(request) {
  const header = request.headers.get('cookie') || '';
  const m = header.match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : '';
}

function remember(location, code) {
  return new Response(null, {
    status: 303,
    headers: {
      location,
      'set-cookie': `${COOKIE}=${encodeURIComponent(code)}; Max-Age=${YEAR}; Path=/; Secure; HttpOnly; SameSite=Lax`,
      'cache-control': 'no-store',
    },
  });
}

function familyOnly(url, wrong) {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex">
  <title>Vaughn Games</title>
  <link rel="apple-touch-icon" href="/icons/icon-180.png">
  <style>
    :root { color-scheme: light dark; --bg: #eef1f6; --card: #fff; --text: #1b1e26; --muted: #5d6475; --line: #dfe2ea; --accent: #1f8a4c; }
    @media (prefers-color-scheme: dark) { :root { --bg: #11141b; --card: #1d222e; --text: #eef0f5; --muted: #9aa1b2; --line: #2b3242; --accent: #5fd38d; } }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px 16px; background: var(--bg); color: var(--text);
           font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
    main { max-width: 360px; width: 100%; text-align: center; }
    img { width: 84px; height: 84px; border-radius: 20px; box-shadow: 0 4px 14px rgba(0,0,0,.2); }
    h1 { font-size: 24px; margin: 16px 0 6px; }
    p { color: var(--muted); margin: 0 0 20px; }
    form { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 16px; text-align: left; }
    label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 8px; }
    input { width: 100%; font: inherit; padding: 12px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--text); }
    button { width: 100%; margin-top: 10px; font: inherit; font-weight: 700; padding: 12px; border: 0; border-radius: 10px; background: var(--accent); color: #fff; }
    .wrong { color: #d9534f; font-size: 14px; margin: 8px 0 0; }
  </style>
</head>
<body>
  <main>
    <img src="/icons/icon-180.png" alt="">
    <h1>Vaughn Games</h1>
    <p>This is a family games site. Open the family link you were sent, and this phone will remember it.</p>
    <form method="get" action="${url.pathname}">
      <label for="family">Or paste the family link here</label>
      <input id="family" name="family" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="games.thevaughnlab.com/?family=…">
      ${wrong ? '<p class="wrong">That link didn’t work. Check you copied all of it.</p>' : ''}
      <button type="submit">Let me in</button>
    </form>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: 401,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);

  if (OPEN.some(re => re.test(url.pathname))) return next();

  // Arriving with the family link (or a pasted one): remember it and drop the code from the address.
  if (url.searchParams.has('family')) {
    const code = cleanCode(url.searchParams.get('family'));
    if (await isFamily(code)) {
      url.searchParams.delete('family');
      return remember(url.pathname + (url.search || ''), code);
    }
    return familyOnly(url, true);
  }

  if (await isFamily(readCookie(request))) return next();

  if (url.pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'family only' }), {
      status: 401,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  return familyOnly(url, false);
}
