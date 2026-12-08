// Family high scores, shared by every phone.
//
//   GET  /api/scores/snake            -> { scores: [{ name, score, level, at }, ...] }   (best first, top 10)
//   POST /api/scores/snake  { name, score, level? }  -> { scores, rank }   (rank is 1-10, or null if it didn't make the list)
//
// Cloudflare Pages runs this file (it is not served as a page). The scores live in a Workers KV namespace
// bound to this Pages project under the name SCORES; see README.md. Without that binding every call answers
// 503 and the games quietly fall back to the best scores kept on each phone.

const TOP = 10;

// Each game, with the most a real game could score, so a typo or a fiddled request can't take the top spot forever.
const GAMES = {
  snake: { maxScore: 2000, levels: false },  // gold apples are worth 3, so more than the 324 squares
  'squeak-attack': { maxScore: 9999999, levels: 30 },
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

async function readList(env, game) {
  const list = await env.SCORES.get('top:' + game, 'json');
  return Array.isArray(list) ? list : [];
}

function cleanName(raw) {
  // Letters, numbers, spaces and a little punctuation; no control or invisible characters.
  const name = String(raw ?? '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} .'_\-!?&]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);
  return name || null;
}

export async function onRequest({ request, env, params }) {
  const game = String(params.game || '');
  const rules = GAMES[game];
  if (!rules) return json({ error: 'No such game.' }, 404);
  if (!env.SCORES) return json({ error: 'Family scores are not set up yet.' }, 503);

  if (request.method === 'GET') {
    return json({ scores: await readList(env, game) });
  }

  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { allow: 'GET, POST' } });
  }

  // Only the games on this site may post.
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'Wrong site.' }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Send JSON.' }, 400);
  }

  const name = cleanName(body.name);
  const score = Number(body.score);
  if (!name) return json({ error: 'Type a name.' }, 400);
  if (!Number.isInteger(score) || score < 1 || score > rules.maxScore) return json({ error: 'That score is not possible.' }, 400);

  const entry = { name, score, at: new Date().toISOString() };
  if (rules.levels) {
    const level = Number(body.level);
    if (!Number.isInteger(level) || level < 1 || level > rules.levels) return json({ error: 'That level is not possible.' }, 400);
    entry.level = level;
  }

  const list = await readList(env, game);
  list.push(entry);
  // Highest first; on a tie the earlier score stays ahead.
  list.sort((a, b) => b.score - a.score || String(a.at).localeCompare(String(b.at)));
  const top = list.slice(0, TOP);
  const index = top.indexOf(entry);
  if (index >= 0) await env.SCORES.put('top:' + game, JSON.stringify(top));
  return json({ scores: top, rank: index >= 0 ? index + 1 : null });
}
