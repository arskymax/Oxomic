# Oxomic

Oxomic is a mobile-first world & finance blog — world news, finance, stock market, crypto and business stories in one place.

Read it live: **https://oxomic.vercel.app**

## What it is

A fast, mobile-first blog with:

- Six readable stories across world, finance, stock market, crypto and business
- Search across all stories, plus category filters (All, Stock Market, World, Finance, Crypto, Business)
- Clean article pages that always open from the top, with smooth scrolling
- Social share buttons for X, Facebook, WhatsApp, Telegram and Instagram
- A dark, app-like layout on mobile and a clean layout on desktop

## Run locally

```bash
npm install
cp .env.example .env   # fill in the values for your environment
npm run build
npx serve dist   # or any static file server pointed at dist/
```

Or preview the built output with any static file server pointed at `dist/`.

## Deploy on Vercel

1. Import this repository into Vercel (Framework Preset: **Other**).
2. Build Command: `npm run build` — Output Directory: `dist`
   (already set in `vercel.json`).
3. Add the environment variables from `.env.example`, then deploy.
4. The project name on Vercel should be `oxomic`, giving the live URL
   `https://oxomic.vercel.app` — the URL the Social share buttons link to.

## Notes

- Never commit `.env` files or the `dist/` folder (both are gitignored).
- The built site is static: `build.mjs` copies `src/` to `dist/` and injects
  the environment values at build time, so changing any of them needs a
  redeploy.

## Tests

```bash
npm test
```

The smoke test builds the site and checks: the blog renders (6 cards,
6 category chips), search filters stories, article pages open from the
top, and the social share links point at `oxomic.vercel.app`.
