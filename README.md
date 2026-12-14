# Vaughn Games

Little phone games for the family, at **https://games.thevaughnlab.com**.

The site is plain files with no build step, hosted for free on Cloudflare Pages. Every push to `main` goes
live in about a minute. It has nothing to do with the home server: the games keep working when the PC is off.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The home page that lists the games |
| `snake/` | Snake |
| `squeak-attack/` | Squeak Attack, the cat-and-mouse crate-pushing game |
| `brick-smash/` | Brick Smash: bounce the ball, smash the bricks, catch the power-up capsules; 12 levels that repeat faster |
| `block-drop/` | Block Drop: the falling-blocks puzzle, with next pieces, a ghost piece, touch gestures, and loose pieces that drop after a clear (chain clears, like a cascade mode) |
| `minefield/` | Minefield: clear the board without digging up a mine; family best times per size |
| `yacht/` | Yacht, the five-dice game, with a First-roll doubles mode; family top 10 for each mode |
| `mahjong/` | Riichi Mahjong guide: table setup, calls, riichi, yaku, a fu and score calculator, 3-player rules and a glossary |
| `icons/`, `manifest.webmanifest` | The Vaughn Games icon and the settings for "Add to Home Screen" |
| `_headers` | Extra security and caching headers (Cloudflare Pages reads this file) |
| `404.html` | The page shown for a wrong link |
| `functions/api/scores/` | The family high scores (top 10 per game), run by Cloudflare, not served as a page |

## Icons

Each game folder has its own `icon.svg`, `icon-180.png`, `icon-192.png`, `icon-512.png` and `manifest.webmanifest`,
so a game added to a home screen by itself gets its own icon and opens straight into that game. The PNGs are made
from the SVG: draw the SVG, then render it at 180, 192 and 512 pixels (any SVG-to-PNG tool or a browser screenshot).

## Adding a game

1. Make a folder named after the game, such as `tetris-ish/`, with an `index.html` inside. Everything the game needs
   goes in that folder.
2. In the top `index.html`, copy the Snake `<li>` block and change the link, the name and the line under it.
3. Commit and push to `main`. The game is then at `https://games.thevaughnlab.com/<folder>/`.

To try it before pushing, run `python -m http.server 8000` in this folder and open http://localhost:8000.

## One-time Cloudflare setup

GitHub publishes the site: `.github/workflows/deploy.yml` sends it to Cloudflare Pages on every push to `main`
(Cloudflare never needs to read this repository). It needs two secrets, kept in GitHub, never in the files here.

1. If a Pages project named `vaughn-games` was already made with "Connect to Git", delete it first
   (Workers & Pages -> the project -> Settings -> Delete project). The workflow makes a new one.
2. Cloudflare dashboard -> your profile -> **API Tokens** -> **Create Token** -> **Create Custom Token**:
   name it "vaughn-games deploy", permission **Account / Cloudflare Pages / Edit**, account resources: your account.
   Create it and copy the token (Cloudflare shows it once).
3. Copy your **Account ID** (Workers & Pages overview, on the right; or the account home page).
4. In this GitHub repository: **Settings -> Secrets and variables -> Actions -> New repository secret**, twice:
   `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (the account ID).
5. **Actions** tab -> **Deploy to Cloudflare Pages** -> **Run workflow**. When it is green, the site is at
   `https://vaughn-games.pages.dev`.
6. Cloudflare: Workers & Pages -> `vaughn-games` -> **Custom domains** -> **Set up a custom domain** ->
   `games.thevaughnlab.com`. The domain is already on Cloudflare, so it adds the DNS record and the certificate itself.

## Family high scores (one-time setup)

Snake, Squeak Attack, Brick Smash, Block Drop, Minefield, Yacht and Craps (best sessions) share a family top 10 through `functions/api/scores/[game].js`, which keeps the lists in
Cloudflare Workers KV. Until the steps below are done the games work as before, with only each phone's own best
scores.

1. Cloudflare dashboard -> **Storage & databases** -> **Workers KV** -> **Create instance**, name it `vaughn-games-scores`.
2. **Workers & Pages** -> `vaughn-games` -> **Settings** -> **Bindings** -> **Add** -> **KV namespace**:
   variable name `SCORES`, namespace `vaughn-games-scores`. Save.
3. **Actions** tab -> **Deploy to Cloudflare Pages** -> **Run workflow** (a binding only reaches deploys made after it).

To try it on your computer: `npx wrangler pages dev . --kv SCORES` in this folder, then open http://localhost:8788.
To wipe a game's list, delete its key in that KV namespace: `top:snake`, `top:squeak-attack`, `top:brick-smash`, `top:block-drop`, `top:craps`, `top:minefield-easy`
(or `-medium`, `-hard`), `top:yacht` or `top:yacht-doubles`.

## Mahjong guide styles

`mahjong/guide.css` is Tailwind 3.4, built from the classes used in `mahjong/index.html` (the page used to load
Tailwind from its CDN on every visit). After adding or changing Tailwind classes in that page, rebuild it:

```
npx tailwindcss@3.4.17 --content mahjong/index.html -i mahjong/tailwind.in.css -o mahjong/guide.css --minify
```

Dark mode for the guide is in the page's own `<style>` block, which remaps the light Tailwind colours.

The tile pictures are drawn by `mahjong/tiles.js`. Their characters (winds, dragons, the character suit) are outlines taken from the Yuji Mai brush font, © The Yuji Project Authors, used under the SIL Open Font License 1.1, so they look the same on every device.

## Family link

The whole site (pages, games and the scores API) is family only, through `functions/_middleware.js`. Opening
`https://games.thevaughnlab.com/?family=<code>` once saves the code in a cookie for a year; without it, visitors get a
"family only" page with a box to paste the link into (iPhone home-screen icons keep their own cookies, so they may need it).
Icons and app manifests stay open so home-screen icons look right. The "Share family link" button on the games board
asks `functions/api/family-link.js` for the link, which hands it only to someone already let in.

The code itself is not in this repository, only its SHA-256 fingerprint (`FAMILY_CODE_SHA256`). To change it, pick a new
code (lowercase letters, numbers and dashes, at least 20 characters), put the fingerprint of `vaughn-games:<code>` in that
constant, and send everyone the new link:

```
printf 'vaughn-games:%s' 'your-new-code' | sha256sum
```

## Mahjong guide PDF

`mahjong/guide.pdf` is a ready-made print of the guide. The "Print or Save PDF" button hands it to the phone's share
sheet, because iPhone home-screen apps can't print a page themselves. After changing the guide, make it again: serve
the repo (`python3 -m http.server 8790`) and save `http://localhost:8790/mahjong/` as a Letter-size PDF with
backgrounds, for example with Playwright's `page.pdf({ path: 'mahjong/guide.pdf', format: 'Letter', printBackground: true })`. Fire a `beforeprint` event on the page first, so the Setup board shows the finished deal, as it does when someone prints from the browser.

## Craps inside the games app

`games.thevaughnlab.com/craps/` serves the Craps game from its own site, `craps.thevaughnlab.com`, through
`functions/craps/[[path]].js`. Because it's on the games site, the home-screen app shows it full-screen instead of
in an in-app browser, and the family link covers it. It relies on Craps being built with relative paths
(`base: './'` in the Crapless-Craps `vite.config.ts`). Its play-money wallet is saved per site, so it is separate
from the one at `craps.thevaughnlab.com`.

## Go inside the games app

`games.thevaughnlab.com/go/` serves the Go game from its own site, `go.thevaughnlab.com`, through
`functions/go/[[path]].js`, the same way as Craps. Go also needs POST requests (the coach, saved progress) and its
online-play WebSocket passed through, and the proxy sets the Origin header to the Go site because Go's server refuses
requests from other sites. It relies on the Go repo building with relative paths (`base: './'`) and calling `api/...`
and `ws` relative to the page. Both addresses share the same online rooms; saved progress is per site.
