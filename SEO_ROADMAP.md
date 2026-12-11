# Oxomic — SEO Roadmap

Goal: when someone searches "Oxomic", the Vercel site
(https://oxomic.vercel.app) and/or the GitHub repo
(https://github.com/arskymax/Oxomic) come up first, with a link that
opens the site.

## Done (2026-12-11)

- **GitHub repo is #1 on GitHub search.** Searching "Oxomic" on GitHub
  returns `arskymax/Oxomic` first (exact name match, only 2 results).
- **README rewritten** as a clean public blog README: "Oxomic" heading,
  one-line description, link to the live site. No hidden-feature wording
  in any public text.
- **On-page SEO added** (`src/index.html`): canonical link to
  `https://oxomic.vercel.app/`, meta description, Open Graph + Twitter
  card tags, and JSON-LD `WebSite` schema.
- **`robots.txt`** added (allow all + sitemap reference) and
  **`sitemap.xml`** added, listing the homepage.
- **Deployed to production** on Vercel (project `oxomic`, not git-linked,
  so deploys are manual CLI deploys from the local directory) and
  verified live: title/meta tags present, `/sitemap.xml` and
  `/robots.txt` return 200, blog loads, 5-click key panel still opens.

## Pending — needs the user (offline right now)

- **Repo description + topics** (GitHub web UI only — the GitHub
  connector has no tool for this): on
  https://github.com/arskymax/Oxomic click the gear next to "About"
  and set description to "Oxomic — a mobile-first world & finance
  blog." and add topics: `oxomic`, `blog`, `world-news`, `finance`,
  `stock-market`, `crypto`, `business-news`, `news`.
- **Google Search Console**: add the property `oxomic.vercel.app`,
  verify ownership (HTML file or DNS — Vercel dashboard can serve the
  verification file), then submit the sitemap
  `https://oxomic.vercel.app/sitemap.xml` and request indexing of the
  homepage. Steps in detail:
  1. Go to https://search.google.com/search-console and sign in with
     the Google account used for the site.
  2. "Add property" → URL prefix → `https://oxomic.vercel.app`.
  3. Verify ownership: download the HTML verification file Google
     gives, put it in `src/` (it ships to `dist/` on build), redeploy,
     then click "Verify" in Search Console.
  4. In Search Console, open "Sitemaps" and submit
     `https://oxomic.vercel.app/sitemap.xml`.
  5. Use "URL inspection" on `https://oxomic.vercel.app/` and click
     "Request indexing".

## Honest limits — no #1 Google guarantee

- The site is 1 day old. Google indexing and ranking take days to
  weeks even after Search Console submission; nothing done here can
  force a #1 ranking.
- The name competes with **Oxomics** (an Oxford University cancer
  diagnostics spinout with strong press coverage) and **OXOMIC NOVA
  OIL (OPC) PRIVATE LIMITED** (an Indian registered company). Both
  already rank for "Oxomic" on the web.
- The `.vercel.app` URL is not an SEO penalty — Google indexes
  `*.vercel.app` subdomains normally. A custom domain (e.g.
  `oxomic.me`, which was checked and appears unregistered) helps
  branding and click-through, not ranking by itself.
- Article pages are rendered inside the single-page app when a card is
  clicked; they have no separate URLs, so the sitemap lists only the
  homepage. If individual articles should be indexable later, add
  hash routing (e.g. `#article-a1`) or real article routes first.
- Ranking improves with time, fresh stories, and backlinks (links to
  the site from elsewhere, e.g. social profiles). The GitHub repo
  already links to the live site, which helps.

## Keep in mind

- Any future edit to the site needs a manual redeploy (Vercel project
  is not git-linked): `npm run build` locally to check, then deploy
  from the local directory with the Vercel CLI using `--prod`.
- Keep public text (repo description, README, meta tags, sitemap)
  free of any mention of hidden features.
