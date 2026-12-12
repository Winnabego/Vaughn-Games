// GET /api/family-link -> { link }: the family link, for the "Share family link" button on the games board.
// Only reachable by someone already let in (functions/_middleware.js checks the cookie first), so it hands the
// link only to family. The code comes from that same cookie; it is never stored in this repository.

export async function onRequestGet({ request }) {
  const header = request.headers.get('cookie') || '';
  const m = header.match(/(?:^|;\s*)vg_family=([^;]*)/);
  const code = m ? decodeURIComponent(m[1]) : '';
  const url = new URL(request.url);
  return new Response(JSON.stringify({ link: `${url.origin}/?family=${encodeURIComponent(code)}` }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
