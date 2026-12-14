// Family high scores, shared by every phone.
//
//   GET  /api/scores/snake            -> { scores: [{ name, score, level, at }, ...] }   (best first, top 10)
//   POST /api/scores/snake  { name, score, level? }   (craps also sends buyIn, cashout, table)  -> { scores, rank }   (rank is 1-10, or null if it didn't make the list)
//
// Most games keep the highest scores. A game marked lowerFirst (Minefield's times, in tenths of a second) keeps the lowest.
//
// Cloudflare Pages runs this file (it is not served as a page). The scores live in a Workers KV namespace
// bound to this Pages project under the name SCORES; see README.md. Without that binding every call answers
// 503 and the games quietly fall back to the best scores kept on each phone.

const TOP = 10;

// Each game, with the most a real game could score, so a typo or a fiddled request can't take the top spot forever.
const GAMES = {
  snake: { maxScore: 2000, levels: false },  // gold apples are worth 3, so more than the 324 squares
  'squeak-attack': { maxScore: 9999999, levels: 30 },
  // Minefield: the time to clear the board, in tenths of a second; one list per size.
  'minefield-easy': { minScore: 10, maxScore: 36000, levels: false, lowerFirst: true },
  'minefield-medium': { minScore: 30, maxScore: 36000, levels: false, lowerFirst: true },
  'minefield-hard': { minScore: 60, maxScore: 36000, levels: false, lowerFirst: true },
  // Yacht: one list for each way of playing.
  'brick-smash': { maxScore: 5000000, levels: 99 },
  'block-drop': { maxScore: 9999999, levels: 99 },
  yacht: { maxScore: 1575, levels: false },
  'yacht-doubles': { maxScore: 3000, levels: false },
  // Craps: one session (sit down to cash out), scored as money won or lost as a percent of the money put in,
  // in tenths of a percent (853 = +85.3%; -1000 = lost it all). Each entry also keeps the dollars, which must
  // agree with the percent.
  craps: { minScore: -1000, maxScore: 100000, levels: false, session: true },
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
  if (!Number.isInteger(score) || score < (rules.minScore ?? 1) || score > rules.maxScore) return json({ error: 'That score is not possible.' }, 400);

  const entry = { name, score, at: new Date().toISOString() };
  if (rules.levels) {
    const level = Number(body.level);
    if (!Number.isInteger(level) || level < 1 || level > rules.levels) return json({ error: 'That level is not possible.' }, 400);
    entry.level = level;
  }

  if (rules.session) {
    const buyIn = Math.round(Number(body.buyIn) * 100) / 100;
    const cashout = Math.round(Number(body.cashout) * 100) / 100;
    if (!(buyIn >= 1 && buyIn <= 10000000) || !(cashout >= 0 && cashout <= 1000000000)) return json({ error: 'Those amounts are not possible.' }, 400);
    if (Math.abs(Math.round(((cashout - buyIn) / buyIn) * 1000) - score) > 1) return json({ error: 'The percent does not match the amounts.' }, 400);
    entry.buyIn = buyIn;
    entry.cashout = cashout;
    const table = String(body.table ?? '').replace(/[^\p{L}\p{N} $.,·/'&+\-–—]/gu, '').trim().slice(0, 40);
    if (table) entry.table = table;
  }

  const list = await readList(env, game);
  list.push(entry);
  // Best first (highest, or lowest for times); on a tie the earlier score stays ahead.
  const way = rules.lowerFirst ? 1 : -1;
  list.sort((a, b) => way * (a.score - b.score) || String(a.at).localeCompare(String(b.at)));
  const top = list.slice(0, TOP);
  const index = top.indexOf(entry);
  if (index >= 0) await env.SCORES.put('top:' + game, JSON.stringify(top));
  return json({ scores: top, rank: index >= 0 ? index + 1 : null });
}
