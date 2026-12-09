-- Oxomic cloud vault — Supabase setup (free tier).
-- Run this ONCE in the Supabase Dashboard: SQL Editor -> New query -> paste -> Run.
-- Project: create a free Supabase project first (see README.md, step 1).
--
-- SECURITY NOTE: the vault data stored here is ALWAYS ciphertext
-- (AES-256-GCM, key derived from the vault key in the browser — see
-- src/crypto.js). The policies below let the public anon key read/write
-- the single vault row and the file bucket, but everything it can read is
-- encrypted, so it cannot reveal notes, files or filenames. There is no
-- per-user login: the vault key is the only credential.
--
-- ── 1. Vault table: one row (id = 'vault') holding the encrypted vault ──
create table if not exists public.oxomic_vault (
  id text primary key,
  salt text not null,          -- base64 random salt for the PBKDF2 key derivation
  ciphertext text not null,    -- the encrypted vault JSON envelope (see crypto.js)
  updated_at timestamptz not null default now()
);

alter table public.oxomic_vault enable row level security;

-- The anon key may read/write the vault row (ciphertext only).
drop policy if exists "anon read vault" on public.oxomic_vault;
create policy "anon read vault" on public.oxomic_vault
  for select to anon using (true);

drop policy if exists "anon insert vault" on public.oxomic_vault;
create policy "anon insert vault" on public.oxomic_vault
  for insert to anon with check (true);

drop policy if exists "anon update vault" on public.oxomic_vault;
create policy "anon update vault" on public.oxomic_vault
  for update to anon using (true) with check (true);

-- ── 2. Storage bucket for encrypted file blobs ──
-- Objects are stored under random ids (files/<uid>) — never under the
-- original filename — so object names leak nothing. Filenames live only
-- inside the encrypted vault JSON.
insert into storage.buckets (id, name, public)
values ('vault-files', 'vault-files', false)
on conflict (id) do nothing;

drop policy if exists "anon read vault files" on storage.objects;
create policy "anon read vault files" on storage.objects
  for select to anon using (bucket_id = 'vault-files');

drop policy if exists "anon upload vault files" on storage.objects;
create policy "anon upload vault files" on storage.objects
  for insert to anon with check (bucket_id = 'vault-files');

drop policy if exists "anon update vault files" on storage.objects;
create policy "anon update vault files" on storage.objects
  for update to anon using (bucket_id = 'vault-files') with check (bucket_id = 'vault-files');

drop policy if exists "anon delete vault files" on storage.objects;
create policy "anon delete vault files" on storage.objects
  for delete to anon using (bucket_id = 'vault-files');

-- ── 3. Done. ──
-- Next: copy the project's URL and anon key from
-- Dashboard -> Project Settings -> API, and add them as Vercel
-- environment variables VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
-- (see README.md). Then redeploy.
