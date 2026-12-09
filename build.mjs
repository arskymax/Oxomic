// Build script for Oxomic.
// Copies src/ -> dist/ and injects secrets from the environment into the
// built app.js. Nothing secret is EVER written to the repository: dist/ is
// gitignored, and on Vercel the values come from the project's Environment
// Variables at build time.
//
//   VITE_DIVINE_KEY=<your key> VITE_SUPABASE_URL=<url> VITE_SUPABASE_ANON_KEY=<key> npm run build
//
// - VITE_DIVINE_KEY: the key that opens the vault. If not set, the blog
//   still works but the vault cannot be opened (the key panel reports
//   "not configured").
// - VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY: the Supabase project the
//   vault syncs to. If not set, the vault runs in LOCAL-ONLY mode
//   (browser localStorage on that device, no cloud sync) and the UI says
//   so. See README.md for the full Supabase setup.
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const srcDir = join(root, "src");
const distDir = join(root, "dist");

const key = process.env.VITE_DIVINE_KEY || "";
const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
if (!key) {
  console.warn(
    "[build] WARNING: VITE_DIVINE_KEY is not set. The blog will build, but the vault cannot be opened until the key is configured (see README.md)."
  );
}
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "[build] WARNING: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set. The vault will run in LOCAL-ONLY mode (no cloud sync) until they are configured (see README.md)."
  );
}

mkdirSync(distDir, { recursive: true });
cpSync(srcDir, distDir, { recursive: true });

// Inject the values into the built bundle only (dist/ is gitignored).
// src/app.js contains: const DIVINE_KEY = "__DIVINE_KEY__";
//                       const SUPABASE_URL = "__SUPABASE_URL__";
//                       const SUPABASE_ANON_KEY = "__SUPABASE_ANON_KEY__";
// We replace each quoted placeholder with the JSON-encoded value.
const appPath = join(distDir, "app.js");
let app = readFileSync(appPath, "utf8");
for (const [placeholder, value] of [
  ['"__DIVINE_KEY__"', key],
  ['"__SUPABASE_URL__"', supabaseUrl],
  ['"__SUPABASE_ANON_KEY__"', supabaseAnonKey],
]) {
  if (!app.includes(placeholder)) {
    throw new Error(`[build] placeholder ${placeholder} not found in src/app.js`);
  }
  app = app.replaceAll(placeholder, JSON.stringify(value));
}
writeFileSync(appPath, app);

// Sanity: dist must not contain any literal placeholder any more.
const check = readFileSync(appPath, "utf8");
for (const p of ["__DIVINE_KEY__", "__SUPABASE_URL__", "__SUPABASE_ANON_KEY__"]) {
  if (check.includes(p)) throw new Error(`[build] placeholder ${p} was not injected`);
}

console.log(`[build] OK — dist/ written (${existsSync(join(distDir, "index.html")) ? "index.html present" : "MISSING index.html!"})`);
console.log(`[build] vault key configured: ${key ? "yes" : "NO (vault will be locked)"}`);
console.log(`[build] Cloud (Supabase) configured: ${supabaseUrl && supabaseAnonKey ? "yes" : "NO (local-only mode)"}`);
