# Vaughn Games

Little phone games for the family, at **https://games.thevaughnlab.com**.

The site is plain files with no build step, hosted for free on Cloudflare Pages. Every push to `main` goes
live in about a minute. It has nothing to do with the home server: the games keep working when the PC is off.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The home page that lists the games |
| `snake/` | Snake |
| `icons/`, `manifest.webmanifest` | The icon and the settings for "Add to Home Screen" |
| `_headers` | Extra security and caching headers (Cloudflare Pages reads this file) |
| `404.html` | The page shown for a wrong link |

## Adding a game

1. Make a folder named after the game, such as `tetris-ish/`, with an `index.html` inside. Everything the game needs
   goes in that folder.
2. In the top `index.html`, copy the Snake `<li>` block and change the link, the name and the line under it.
3. Commit and push to `main`. The game is then at `https://games.thevaughnlab.com/<folder>/`.

To try it before pushing, run `python -m http.server 8000` in this folder and open http://localhost:8000.

## One-time Cloudflare setup

1. Cloudflare dashboard -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Let Cloudflare see this GitHub repository (only this one is enough), then pick it.
3. Settings: production branch `main`, framework preset **None**, build command empty, build output directory `/`.
4. **Save and Deploy**. You get a `*.pages.dev` address to test.
5. In the new project: **Custom domains** -> **Set up a custom domain** -> `games.thevaughnlab.com`. Because the domain
   is already on Cloudflare, it adds the DNS record and the certificate by itself.
