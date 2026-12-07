# Popwell Games site

The studio's public site, `https://popwellgames.github.io/`: GitHub Pages from this repository
(`popwellgames/popwellgames.github.io`, branch `main`, built by Pages' Jekyll). Plain static
HTML + one stylesheet; no build step, no framework, no JS beyond the door flag. All text on the
site is English.

## URLs that must never move

Google Play, AdMob and the Play Console point at these; renaming or moving one breaks a store
listing or ad serving:

| URL | File | Used by |
|---|---|---|
| `/app-ads.txt` | `app-ads.txt` | AdMob (publisher line `pub-5346313173445803`) |
| `/nut-garage/privacy.html` | `nut-garage/privacy.html` | Play Console privacy policy, the game's settings |
| `/nut-garage/delete-data.html` | `nut-garage/delete-data.html` | Play Console data deletion |
| `/` | `index.html` | Play listing "Website", Play Games branding home page |

A policy page changes when a game's SDKs change (ads, analytics, cloud save, billing): update its
"Last updated" date.

## Structure

```
index.html              studio home: hero, caution tape, "Our games" cards, About + Contact
assets/site.css         the only stylesheet (all pages)
assets/art/             shared pictures: garage key art, coin / wrench / bolt / gold nut icons
assets/*.woff2, OFL-*   fonts (Lilita One, Nunito; SIL Open Font License, keep the licence files)
nut-garage/             one folder per game = its URL
  index.html            the game page
  privacy.html, delete-data.html
  01-build.webp ...     store screenshots 540x960 (the store's first six); cars/ car portraits from the game
  feature.jpg           the store banner (1024x500), og:image of the home and game pages
  icon.png              the store icon at 192 px (also the favicon)
tools/check.mjs         the site check (below); not published
_config.yml             keeps CLAUDE.md, tools, package.json, node_modules off the public site
```

Pictures come from the game repos (Nut Garage: `public/art/`, `art/store/screenshots/en/`,
`art/store/raw/`), converted to WebP with Pillow. Keep each under ~70 KB; the whole site is ~1 MB.
The hero `assets/art/garage.webp` is Nut Garage's `art/raw/store-feature.jpg` (1376x768, the
store banner's source) at 1280x714. When the game's store art changes, refresh all of it: hero,
screenshots, `nut-garage/icon.png`, `nut-garage/feature.jpg`.

## Look: the games' own UI, not a web template

Colours are the games' `ui.json` (tokens at the top of `site.css`: `--ink` outline, `--panel1/2`
blue panels, `--rim`, `--edge`, `--green1/2`, gold). Fonts: Lilita One for anything game-like
(captions, buttons, plates, ribbons, nav), Nunito for body text. Components (class names):

- `.cap` outlined uppercase caption like the store screenshots (`<span class="gold">` for the
  gold word); `.pill-sub` the dark subtitle pill under it; `.ribbon` popup title ribbon
  (`<p class="ribbon"><span>..</span></p>`).
- `.btn` + `green` / `blue` / `gold` (`small`): chunky buttons with an ink bottom edge.
- `.hero` (+ `.studio` on the home page): rays, tilted `.screen` key art, `.hud` counters,
  `.sticker`, floating `.nut`s, and `.door`, the roller door that rolls up once per visit
  (`sessionStorage.door`, inline script in `<head>`; skipped with reduced motion).
- `.tape` caution tape with a running line (the list is written twice for a seamless loop).
- Sections: `.steel` (tread plate), `.rays` (orange store rays, slanted edges), `.showroom`,
  `.night`. `.path` / `.step` / `.node` the level-path steps; `.reel` screenshots (scrolls
  sideways on phones); `.bays` / `.bay` / `.plate` car tiles (`.secret` = silhouette).
- `.card` (`.wide` on the home page) game card with `.chip`, `.game-head`, `.feats` counters;
  `.pop` popup panel with a ribbon; `.store` the "Get it on Google Play" badge (a link to the store listing).
- Policy pages use the plain `.doc` / `.toc` / `.data` / `.note` styles at the end of the file.

## Adding a game

1. A folder named like the game's URL (`/<game>/`): copy `nut-garage/index.html`, replace texts,
   pictures and `og:` tags; drop sections the game has no content for (the car showroom is
   Nut Garage's own).
2. `privacy.html` + `delete-data.html` for it (each game's SDKs differ), then put their URLs in
   its Play Console listing.
3. A `.card.wide` on the home page; with two cards the grid shows two columns by itself.
4. Only released or announced games: no prototypes on the site.
5. Once the store listing exists, the `.store` badges and the card's store button link to it
   (Nut Garage: `https://play.google.com/store/apps/details?id=com.popwellgames.nutgarage`).

## Rules learned the hard way

- Internal links point at files (`nut-garage/index.html`, `../index.html#contact`), never at a
  folder (`nut-garage/`): opened from disk a folder link shows a file list instead of the page.
- Phones: every section class sets its own padding, so the phone block (`max-width: 560px`)
  lists each of them again; a generic `section { padding }` there is overridden and leaves
  100+ px gaps. Phone widths to pass: 320, 360, 390, 430. Headings use `text-wrap: balance`.
- Size rules for a component used in two places are scoped (`.bay .plate`, not `.plate`): the
  car-tile plate size once shrank the hero's "Nut Garage" plate too.
- `img { height: auto }` is required: width / height attributes otherwise stretch pictures.
- Screenshots of lazy pictures come out empty when a tool scrolls fast; `tools/check.mjs` makes
  them eager first.
- `main { overflow-x: clip }` keeps the tilted tape from widening the page (`clip`, not `hidden`:
  hidden would break the sticky header).

## Check, then deploy

```
npm install          # once: Playwright for the check (uses the installed Chrome)
npm run check        # every page at 1366 / 430 / 390 / 360 / 320 px; screenshots in .check/
```

The check fails on a page wider than the screen, a link to a missing file or folder, a missing
`#anchor`, or a picture that does not load. Look at the screenshots too (spacing, text fit).

Deploy = commit and push `main`; Pages publishes in about a minute. Then open the four URLs
above and check that `https://popwellgames.github.io/CLAUDE.md` is a 404 (the `_config.yml`
exclude list works). Commit / push only when the product owner asks.
