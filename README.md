# Oxomic

A mobile-first world & finance blog with a private vault.

The public face is a normal blogging site — anyone can read world, finance,
stock market, crypto and business news. The private vault (10 folders for
notes, links, contacts, files and photos) opens only with the **vault key**:
click the **Oxomic** title **five times quickly** and enter the key.

## Cloud sync — how the vault works

The vault is **cloud-based** when Supabase is configured (see "Set up the
cloud" below): folders, notes, links, contacts and uploaded files are stored
in the cloud, encrypted, so the **same vault opens on any device** after
entering the vault key. The vault header always says which mode it is in:

- **"☁ Cloud sync on"** — the vault is syncing to the cloud. Uploads on one
  phone appear on another phone after unlocking with the same vault key.
- **"Local-only mode"** — no cloud is configured. The vault is stored in
  that browser only and does **not** sync to other devices. Nothing claims
  to be cloud-synced when it is not.
- **"Offline — showing last synced copy"** — the cloud could not be reached;
  the vault opened from its last synced copy. Changes are kept and synced
  when the connection returns.

### Encryption (plain words)

Before anything leaves the browser it is encrypted with **AES-256-GCM**.
The encryption key is derived from the vault key (PBKDF2-SHA256, 210,000
iterations, random salt). The cloud only ever receives ciphertext — never
your notes, file contents or filenames. Uploaded files are encrypted
individually (random IV per file) and stored under random ids, so even the
file names in cloud storage reveal nothing.

The Supabase **anon key is public by design** (it ships in the built site).
Anyone who finds it can read the ciphertext rows, but cannot decrypt them
without the vault key. Honest limitation: the vault key itself is baked
into the built site at build time (that is how the vault unlock works), so
someone who downloads the built site could recover it — encryption protects
the vault content from the cloud provider and from anon-key leakage, not
from someone who already has the built site. Keep the live URL private
enough that only you use the vault.

There is deliberately **no forgot / reset / hint / bypass** route. If the
key is lost, the vault cannot be opened — including its cloud copy. After
5 wrong attempts the key panel locks for 60 seconds.

## Run locally

```bash
npm install
cp .env.example .env   # fill in your keys (see below)
npm run build
npx serve dist   # or any static file server pointed at dist/
```

Or preview the built output with any static file server pointed at `dist/`.

## Set up the cloud (one time, ~10 minutes)

You need a **free Supabase account**. This is the one step that needs your
own login — nobody else can create the project for you.

**Step 1 — Create the Supabase project (you do this)**
1. Go to https://supabase.com and sign in (or create a free account).
2. Click **New project**, pick any name (e.g. `oxomic-vault`), set a database
   password (save it somewhere safe — it is only for the database, not the
   vault), choose the free plan and a region near you, and click
   **Create new project**. Wait for it to finish provisioning.

**Step 2 — Create the tables (you do this, 1 minute)**
1. In the Supabase Dashboard, open the **SQL Editor** (left sidebar).
2. Click **New query**, open the file `supabase.sql` from this repo, paste
   its whole contents into the editor, and click **Run**.
3. It creates the `oxomic_vault` table (one encrypted row) and the private
   `vault-files` storage bucket, with the access policies the site needs.
   If it reports success, the cloud side is ready.

**Step 3 — Copy the project keys (you do this)**
1. In the Dashboard go to **Project Settings → API**.
2. Copy two values:
   - **Project URL** → this is `VITE_SUPABASE_URL`
   - **anon public key** → this is `VITE_SUPABASE_ANON_KEY`
   (Use the **anon** key, never the **service_role** key.)

**Step 4 — Give the keys to the build**
- **Locally:** put the values (plus your vault key) in `.env` and run
  `npm run build`. Never commit `.env`.
- **On Vercel:** import the repo, then go to **Settings → Environment
  Variables** and add all three:
  - `VITE_DIVINE_KEY` — your vault key, exactly as typed to open the vault
  - `VITE_SUPABASE_URL` — the Project URL from step 3
  - `VITE_SUPABASE_ANON_KEY` — the anon key from step 3
  Apply to Production (and Preview if you want it there too), then
  **Redeploy** — the values are baked in at build time, so changing any of
  them needs a redeploy.

**Step 5 — Verify cloud mode**
Open the live site, 5-click the Oxomic title, enter the vault key. The
vault header must say **"☁ Cloud sync on"**. Add a test note, then open the
site on another phone, unlock with the same key — the note must be there.
If the header says "Local-only mode", the Supabase variables were not set
at build time; re-check step 4 and redeploy.

## Deploy on Vercel

1. Import this repository into Vercel (Framework Preset: **Other**).
2. Build Command: `npm run build` — Output Directory: `dist`
   (already set in `vercel.json`).
3. Add the three environment variables from step 4 above, then deploy.
4. The project name on Vercel should be `oxomic`, giving the live URL
   `https://oxomic.vercel.app` — the URL the Social share buttons link to.

## Security notes

- The vault key is **never stored in this repository**. `src/app.js` only
  carries a `"__DIVINE_KEY__"` placeholder; `build.mjs` replaces it in the
  `dist/` output, which is gitignored. The Supabase URL and anon key are
  injected the same way (`"__SUPABASE_URL__"`, `"__SUPABASE_ANON_KEY__"`).
  Never commit `.env` files or the `dist/` folder.
- Changing the vault key after the vault already has cloud data will lock
  you out of the old cloud copy — it was encrypted with the old key. If
  you must change the key, export your files first (open each item and
  use Download), then delete the `oxomic_vault` row in Supabase and start
  fresh with the new key.
- The vault is protected by the key check in the browser. Anyone with the
  live URL can read the blog; only the key opens the vault.

## Tests

```bash
npm test
```

The smoke test builds the site with a throwaway key and checks: the blog
renders (6 cards, 6 category chips), 2 clicks do not open the key panel,
5 quick clicks do, a wrong key is rejected, the configured key opens the
vault with 10 folders, and the social share links point at
`oxomic.vercel.app`. It also checks the vault reports its storage mode
honestly: in local-fallback mode it must say "cloud not configured" and
show "Local-only mode" — it never fakes a cloud test. The encryption
helpers (`src/crypto.js`) are round-trip tested in Node with a throwaway
password: JSON envelopes and file bytes must decrypt back to exactly what
was encrypted.

To verify the cloud layer itself without a real Supabase project, run
the mock-cloud test (spins up a fake Supabase REST + Storage server
locally and proves a note added on one "device" appears on another,
with ciphertext only on the wire):

```bash
VITE_DIVINE_KEY=<throwaway> node scripts/cloud-mock-test.mjs
```
