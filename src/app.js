// Oxomic — public blog + private vault (CLOUD edition).
//
// The vault key is injected at BUILD time by build.mjs from the
// VITE_DIVINE_KEY environment variable. It is NEVER stored in this repo:
// src/app.js only carries the "__DIVINE_KEY__" placeholder, and dist/ is
// gitignored. On Vercel, set VITE_DIVINE_KEY in the project settings.
//
// CLOUD: when VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are configured
// (build-time, same placeholder mechanism), the vault lives in Supabase:
// the whole vault state is one AES-256-GCM encrypted blob (see crypto.js)
// in the oxomic_vault table, and uploaded files are encrypted blobs in the
// vault-files Storage bucket. The cloud only ever sees ciphertext.
// When cloud is NOT configured, the vault falls back to browser
// localStorage on that device only, and the UI says so — it never claims
// cloud sync it does not have.
const DIVINE_KEY = "__DIVINE_KEY__";
const SUPABASE_URL = "__SUPABASE_URL__";
const SUPABASE_ANON_KEY = "__SUPABASE_ANON_KEY__";
const SITE_URL = "https://oxomic.vercel.app";
const SITE_NAME = "Oxomic";

// Cloud is configured only when BOTH values were injected at build time
// (build.mjs replaces the placeholders with "" when the env vars are
// unset, so a non-empty value means configured — do NOT compare against
// the "__SUPABASE_URL__" placeholder here: build.mjs replaces every
// occurrence of it, which would break the comparison).
const CLOUD_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.add("hidden"), 2600);
}

/* ================= Blog ================= */
const CATEGORIES = ["All", "Stock Market", "World", "Finance", "Crypto", "Business"];
let activeCategory = "All";
let searchQuery = "";

function renderChips() {
  $("#categoryChips").innerHTML = CATEGORIES.map((c) =>
    `<button type="button" role="tab" data-cat="${esc(c)}" class="chip${c === activeCategory ? " active" : ""}">${esc(c)}</button>`
  ).join("");
  $$("#categoryChips .chip").forEach((b) => b.addEventListener("click", () => {
    activeCategory = b.dataset.cat;
    renderChips();
    showView("home");
  }));
}

function articleCard(a) {
  return `<article class="card" data-id="${a.id}">
    <img class="card-img" src="${esc(a.image)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='https://picsum.photos/seed/oxomic-${a.id}/900/500'">
    <div class="card-body">
      <span class="cat-tag">${esc(a.category)}</span>
      <h3 class="card-title">${esc(a.title)}</h3>
      <p class="card-excerpt">${esc(a.excerpt)}</p>
      <p class="card-meta">${esc(a.date)} · ${esc(a.read)}</p>
    </div>
  </article>`;
}

function filteredArticles() {
  return window.ARTICLES.filter((a) => {
    const okCat = activeCategory === "All" || a.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const okQ = !q || (a.title + " " + a.excerpt + " " + a.category + " " + a.body.join(" ")).toLowerCase().includes(q);
    return okCat && okQ;
  });
}

function showView(name, articleId) {
  $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.nav === name));
  const view = $("#view");
  if (name === "home") {
    const list = filteredArticles();
    const [first, ...rest] = list;
    view.innerHTML = `
      ${first ? `<section class="hero">${articleCard(first)}</section>` : ""}
      <section class="section">
        <h2 class="section-title">Latest stories</h2>
        ${rest.length ? `<div class="grid">${rest.map(articleCard).join("")}</div>`
          : (list.length ? "" : `<p class="empty">No stories match your search.</p>`)}
      </section>`;
  } else if (name === "articles") {
    const list = filteredArticles();
    view.innerHTML = `<section class="section"><h2 class="section-title">All articles</h2>
      ${list.length ? `<div class="grid">${list.map(articleCard).join("")}</div>` : `<p class="empty">No stories match your search.</p>`}
      </section>`;
  } else if (name === "article") {
    const a = window.ARTICLES.find((x) => x.id === articleId);
    if (!a) return showView("home");
    view.innerHTML = `<article class="article-full">
      <button type="button" class="btn-ghost back-btn" id="backHome">&larr; Back</button>
      <span class="cat-tag">${esc(a.category)}</span>
      <h2 class="article-title">${esc(a.title)}</h2>
      <p class="card-meta">${esc(a.date)} · ${esc(a.read)}</p>
      <img class="article-img" src="${esc(a.image)}" alt="" onerror="this.onerror=null;this.src='https://picsum.photos/seed/oxomic-${a.id}/900/500'">
      ${a.body.map((p) => `<p>${esc(p)}</p>`).join("")}
    </article>`;
    $("#backHome").addEventListener("click", () => showView("home"));
  } else if (name === "about") {
    view.innerHTML = `<section class="section about">
      <h2 class="section-title">About ${SITE_NAME}</h2>
      <p>${SITE_NAME} is an independent blog covering world news, finance, markets, crypto and business — short, plain summaries of the stories shaping the day.</p>
      <p>Everything here is free to read. No account, no sign-up, no paywall.</p>
    </section>`;
  } else if (name === "social") {
    const text = encodeURIComponent(`${SITE_NAME} — world, finance, markets, crypto & business.`);
    const url = encodeURIComponent(SITE_URL);
    view.innerHTML = `<section class="section social-section">
      <h2 class="section-title">Share ${SITE_NAME}</h2>
      <p>Like what you read? Share ${SITE_NAME} with your friends:</p>
      <div class="social-logos">
        <a class="social-logo" href="https://twitter.com/intent/tweet?text=${text}&url=${url}" target="_blank" rel="noopener" aria-label="Share on X"><span class="logo-x">𝕏</span><span>X</span></a>
        <a class="social-logo" href="https://www.facebook.com/sharer/sharer.php?u=${url}" target="_blank" rel="noopener" aria-label="Share on Facebook"><span class="logo-fb">f</span><span>Facebook</span></a>
        <a class="social-logo" href="https://wa.me/?text=${text}%20${url}" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><span class="logo-wa">✆</span><span>WhatsApp</span></a>
        <a class="social-logo" href="https://t.me/share/url?url=${url}&text=${text}" target="_blank" rel="noopener" aria-label="Share on Telegram"><span class="logo-tg">➤</span><span>Telegram</span></a>
        <button type="button" class="social-logo" id="shareInstagram" aria-label="Copy link for Instagram"><span class="logo-ig">◎</span><span>Instagram</span></button>
      </div>
      <p class="tiny">Instagram has no web share link — tapping it copies the ${SITE_NAME} link so you can paste it in a DM or story.</p>
    </section>`;
    $("#shareInstagram").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(SITE_URL); toast("Link copied — paste it on Instagram"); }
      catch { toast(SITE_URL); }
    });
  }
  $$("#view .card").forEach((c) => c.addEventListener("click", () => showView("article", c.dataset.id)));
  window.scrollTo({ top: 0 });
}

function initBlog() {
  renderChips();
  $$(".nav-btn").forEach((b) => b.addEventListener("click", () => showView(b.dataset.nav)));
  const runSearch = () => { searchQuery = $("#siteSearch").value; showView("home"); };
  $("#siteSearchBtn").addEventListener("click", runSearch);
  $("#siteSearch").addEventListener("keydown", (e) => { if (e.key === "Enter") runSearch(); });
  $("#siteSearch").addEventListener("input", () => { searchQuery = $("#siteSearch").value; showView("home"); });
  showView("home");
}

/* ================= vault key ================= */
let clickCount = 0;
let clickTimer = null;
let wrongAttempts = 0;
let lockUntil = 0;
let lockTimer = null;

function initTitleTrigger() {
  $("#siteTitle").addEventListener("click", () => {
    // Single click resets to the fresh top view; five quick clicks open the key panel.
    clickCount += 1;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => { clickCount = 0; }, 1500);
    if (clickCount >= 5) {
      clickCount = 0;
      openKeyModal();
    } else {
      showView("home");
    }
  });
}

function openKeyModal() {
  $("#keyError").classList.add("hidden");
  $("#keyAttempts").textContent = "";
  $("#keyInput").value = "";
  $("#keyInput").disabled = false;
  $("#keySubmit").disabled = false;
  $("#keyModal").classList.remove("hidden");
  setTimeout(() => $("#keyInput").focus(), 50);
}
function closeKeyModal() { $("#keyModal").classList.add("hidden"); }

function setLocked(secondsLeft) {
  const input = $("#keyInput");
  const btn = $("#keySubmit");
  input.disabled = true; btn.disabled = true;
  $("#keyError").classList.remove("hidden");
  $("#keyError").textContent = `Too many wrong attempts. Try again in ${secondsLeft}s.`;
  clearInterval(lockTimer);
  lockTimer = setInterval(() => {
    const left = Math.ceil((lockUntil - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(lockTimer);
      input.disabled = false; btn.disabled = false;
      $("#keyError").classList.add("hidden");
      $("#keyAttempts").textContent = "";
      wrongAttempts = 0;
    } else {
      $("#keyError").textContent = `Too many wrong attempts. Try again in ${left}s.`;
    }
  }, 500);
}

function submitKey() {
  if (Date.now() < lockUntil) return;
  if (!DIVINE_KEY) {
    $("#keyError").classList.remove("hidden");
    $("#keyError").textContent = "Vault is not configured yet. Set the vault key and rebuild (see README).";
    return;
  }
  const val = $("#keyInput").value;
  if (val === DIVINE_KEY) {
    wrongAttempts = 0;
    closeKeyModal();
    openVault(val);
  } else {
    wrongAttempts += 1;
    $("#keyError").classList.remove("hidden");
    $("#keyError").textContent = "Wrong key. Try again.";
    $("#keyAttempts").textContent = `Attempts: ${wrongAttempts} / 5`;
    $("#keyInput").value = "";
    if (wrongAttempts >= 5) {
      lockUntil = Date.now() + 60000;
      setLocked(60);
    }
  }
}

function initKeyModal() {
  $("#keySubmit").addEventListener("click", submitKey);
  $("#keyCancel").addEventListener("click", closeKeyModal);
  $("#keyInput").addEventListener("keydown", (e) => { if (e.key === "Enter") submitKey(); });
}

/* ================= Vault ================= */
const VAULT_KEY = "oxomic_vault_v1";          // local-only mode storage key
const VAULT_CACHE_KEY = "oxomic_vault_cache_v1";   // encrypted cloud envelope cache (offline)
const VAULT_PENDING_KEY = "oxomic_vault_pending_v1"; // "1" when a cloud save is waiting to sync
const DEFAULT_FOLDERS = ["Personal Information", "Photos", "Documents", "Notes", "Links", "Bookmarks", "Contacts", "Files", "Finance", "Ideas"];
let vault = null;
let currentFolderId = null;
let vaultFilter = null; // null | 'pinned' | 'note' | 'link' | 'contact' | 'file' | 'photo'
let vaultQuery = "";
let vaultSort = "newest";

// Cloud session state — lives only in memory, cleared on logout.
let encKey = null;        // AES-GCM CryptoKey derived from the entered vault key
let cloudSaltB64 = null;  // salt stored with the cloud vault row
let cloudOffline = false; // true when showing the last synced copy (no connection)
let cloudPending = false; // true when local changes are waiting to sync
const blobUrlCache = new Map(); // itemId -> object URL of decrypted file bytes

function defaultVault() {
  return { folders: DEFAULT_FOLDERS.map((name) => ({ id: uid(), name })), items: [] };
}

/* ---- Local-only storage (used when cloud is not configured) ---- */
function loadVaultLocal() {
  try {
    const raw = localStorage.getItem(VAULT_KEY);
    if (raw) { const v = JSON.parse(raw); if (v && Array.isArray(v.folders) && Array.isArray(v.items)) return v; }
  } catch { /* corrupted storage — start fresh */ }
  return defaultVault();
}
function saveVaultLocal() {
  try { localStorage.setItem(VAULT_KEY, JSON.stringify(vault)); }
  catch { toast("Storage full — item may not have saved"); }
}

/* ---- Cloud storage (Supabase, ciphertext only) ---- */
function setVaultMode() {
  const badge = $("#vaultMode");
  if (!badge) return;
  if (!CLOUD_CONFIGURED) {
    badge.textContent = "Local-only mode — cloud not configured (see README)";
    badge.classList.add("mode-local");
    badge.classList.remove("mode-cloud", "mode-offline");
  } else if (cloudOffline) {
    badge.textContent = "Offline — showing last synced copy";
    badge.classList.add("mode-offline");
    badge.classList.remove("mode-cloud", "mode-local");
  } else {
    badge.textContent = "☁ Cloud sync on — same vault on every device";
    badge.classList.add("mode-cloud");
    badge.classList.remove("mode-local", "mode-offline");
  }
  const banner = $("#vaultOffline");
  if (banner) banner.classList.toggle("hidden", !(CLOUD_CONFIGURED && cloudOffline));
}

// Load the vault from the cloud. Throws an Error with .code:
//   "decrypt-failed" — the cloud vault was encrypted with a different key
//   "unreachable"    — no connection and no usable offline copy
async function loadVaultCloud(enteredKey) {
  const row = await window.OxomicCloud.fetchVaultRow(SUPABASE_URL, SUPABASE_ANON_KEY);
  if (!row) {
    // First cloud use: create the vault row with a fresh random salt.
    const saltBytes = window.OxomicCrypto.randomBytes(16);
    cloudSaltB64 = window.OxomicCrypto.b64encode(saltBytes);
    encKey = await window.OxomicCrypto.deriveKey(enteredKey, saltBytes);
    const fresh = defaultVault();
    const envelope = await window.OxomicCrypto.encryptJson(enteredKey, cloudSaltB64, fresh);
    await window.OxomicCloud.saveVaultRow(SUPABASE_URL, SUPABASE_ANON_KEY, cloudSaltB64, envelope);
    try { localStorage.setItem(VAULT_CACHE_KEY, envelope); } catch { /* cache is best-effort */ }
    cloudOffline = false;
    return fresh;
  }
  cloudSaltB64 = row.salt;
  encKey = await window.OxomicCrypto.deriveKey(enteredKey, window.OxomicCrypto.b64decode(row.salt));
  let decoded;
  try {
    decoded = await window.OxomicCrypto.decryptJson(enteredKey, row.ciphertext);
  } catch (e) {
    const err = new Error("This cloud vault was encrypted with a different vault key and cannot be opened with this one.");
    err.code = "decrypt-failed";
    throw err;
  }
  try { localStorage.setItem(VAULT_CACHE_KEY, row.ciphertext); } catch { /* cache is best-effort */ }
  cloudOffline = false;
  return decoded.value;
}

// Open the vault, falling back to the encrypted offline cache when the
// cloud cannot be reached. Returns the vault object or throws.
async function loadVaultForSession(enteredKey) {
  if (!CLOUD_CONFIGURED) {
    encKey = null;
    return loadVaultLocal();
  }
  try {
    return await loadVaultCloud(enteredKey);
  } catch (e) {
    if (e && e.code === "decrypt-failed") throw e;
    // Network / server error — try the offline cache.
    try {
      const cached = localStorage.getItem(VAULT_CACHE_KEY);
      if (cached) {
        const decoded = await window.OxomicCrypto.decryptJson(enteredKey, cached);
        cloudSaltB64 = decoded.saltB64;
        encKey = await window.OxomicCrypto.deriveKey(enteredKey, window.OxomicCrypto.b64decode(decoded.saltB64));
        cloudOffline = true;
        return decoded.value;
      }
    } catch { /* cached copy unusable — fall through */ }
    const err = new Error("Could not reach the cloud vault. Check your connection and try again.");
    err.code = "unreachable";
    throw err;
  }
}

// Persist the current vault state. Fire-and-forget safe: errors are shown
// as toasts and, in cloud mode, the save is queued for the next sync.
async function saveVault() {
  if (!vault) return;
  if (!CLOUD_CONFIGURED) { saveVaultLocal(); return; }
  if (cloudOffline) {
    // No connection: keep an encrypted copy locally and sync it later.
    try {
      const envelope = await window.OxomicCrypto.encryptJson(DIVINE_KEY, cloudSaltB64, vault);
      localStorage.setItem(VAULT_CACHE_KEY, envelope);
      localStorage.setItem(VAULT_PENDING_KEY, "1");
      cloudPending = true;
    } catch { toast("Could not save — vault unchanged"); }
    return;
  }
  try {
    const envelope = await window.OxomicCrypto.encryptJson(DIVINE_KEY, cloudSaltB64, vault);
    await window.OxomicCloud.saveVaultRow(SUPABASE_URL, SUPABASE_ANON_KEY, cloudSaltB64, envelope);
    try {
      localStorage.setItem(VAULT_CACHE_KEY, envelope);
      localStorage.removeItem(VAULT_PENDING_KEY);
    } catch { /* cache is best-effort */ }
    cloudPending = false;
  } catch (e) {
    cloudPending = true;
    try { localStorage.setItem(VAULT_PENDING_KEY, "1"); } catch { /* ignore */ }
    toast("Cloud save failed — will retry when you reopen the vault");
  }
}

// If a previous session left a pending sync, push it now that we are online.
async function flushPendingSync() {
  if (!CLOUD_CONFIGURED || cloudOffline) return;
  try {
    if (localStorage.getItem(VAULT_PENDING_KEY) === "1") await saveVault();
  } catch { /* saveVault already toasts on failure */ }
}

function folderItems(fid) { return vault.items.filter((i) => i.folderId === fid); }
function sortItems(list) {
  const l = [...list];
  if (vaultSort === "oldest") l.sort((a, b) => a.createdAt - b.createdAt);
  else if (vaultSort === "name") l.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  else l.sort((a, b) => b.createdAt - a.createdAt);
  return l;
}
function matchesVaultQuery(i) {
  const q = vaultQuery.trim().toLowerCase();
  if (!q) return true;
  return ((i.title || "") + " " + (i.body || "") + " " + (i.url || "") + " " + (i.name || "") + " " + (i.phone || "") + " " + (i.email || "")).toLowerCase().includes(q);
}
function matchesVaultFilter(i) {
  if (!vaultFilter) return true;
  if (vaultFilter === "pinned") return !!i.pinned;
  return i.type === vaultFilter;
}

async function openVault(enteredKey) {
  currentFolderId = null;
  vaultFilter = null; vaultQuery = ""; vaultSort = "newest";
  $("#vaultSearch").value = "";
  $("#vaultSort").value = "newest";
  $("#blogApp").classList.add("hidden");
  $("#vaultApp").classList.remove("hidden");
  $("#folderGrid").innerHTML = `<p class="empty">${CLOUD_CONFIGURED ? "Syncing your vault…" : "Opening your vault…"}</p>`;
  setVaultMode();
  window.scrollTo({ top: 0 });
  try {
    vault = await loadVaultForSession(enteredKey);
    cloudPending = false;
    await flushPendingSync();
    setVaultMode();
    renderVault();
  } catch (e) {
    // Back to the blog; show the reason in the key panel.
    closeVault();
    openKeyModal();
    const err = $("#keyError");
    err.classList.remove("hidden");
    err.textContent = e && e.message ? e.message : "Could not open the vault.";
  }
}

function clearBlobUrls() {
  blobUrlCache.forEach((url) => { try { URL.revokeObjectURL(url); } catch { /* ignore */ } });
  blobUrlCache.clear();
}
function closeVault() {
  // Forget everything in memory — the key, the vault, decrypted files.
  vault = null; encKey = null; cloudSaltB64 = null; cloudOffline = false; cloudPending = false;
  clearBlobUrls();
  $("#vaultApp").classList.add("hidden");
  $("#blogApp").classList.remove("hidden");
  showView("home");
  window.scrollTo({ top: 0 });
}

// Decrypt + return the raw bytes of a file/photo item.
async function getFileBytes(item) {
  if (item.dataUrl) {
    // Local-only mode: the file lives in the vault as a data URL.
    const res = await fetch(item.dataUrl);
    return new Uint8Array(await res.arrayBuffer());
  }
  if (!item.storagePath || !item.iv || !encKey) throw new Error("File is not available");
  const buf = await window.OxomicCloud.downloadFile(SUPABASE_URL, SUPABASE_ANON_KEY, item.storagePath);
  return window.OxomicCrypto.decryptFileBytes(encKey, item.iv, window.OxomicCrypto.b64encode(new Uint8Array(buf)));
}

// Object URL for a decrypted file/photo, cached per item.
async function blobUrlFor(item) {
  if (item.dataUrl) return item.dataUrl;
  if (blobUrlCache.has(item.id)) return blobUrlCache.get(item.id);
  const bytes = await getFileBytes(item);
  const url = URL.createObjectURL(new Blob([bytes], { type: item.mime || "application/octet-stream" }));
  blobUrlCache.set(item.id, url);
  return url;
}

function itemThumb(i) {
  if (i.type === "photo") {
    if (i.dataUrl) return `<img class="thumb" src="${esc(i.dataUrl)}" alt="">`;
    // Cloud photo: decrypted lazily by hydrateThumbs() after render.
    return `<span class="thumb thumb-icon" data-thumb="${esc(i.id)}">🖼️</span>`;
  }
  const icon = { note: "📝", link: "🔗", contact: "👤", file: "📄", photo: "🖼️" }[i.type] || "📄";
  return `<span class="thumb thumb-icon">${icon}</span>`;
}
// Fill in cloud photo thumbnails (decrypt on demand, then swap the icon).
async function hydrateThumbs(root) {
  const spans = $$("[data-thumb]", root || document);
  for (const span of spans) {
    const item = vault && vault.items.find((x) => x.id === span.dataset.thumb);
    if (!item || item.dataUrl) continue;
    try {
      const url = await blobUrlFor(item);
      const img = document.createElement("img");
      img.className = "thumb"; img.alt = ""; img.src = url;
      span.replaceWith(img);
    } catch { /* leave the icon if a thumbnail cannot be decrypted */ }
  }
}
function itemSubtitle(i) {
  if (i.type === "note") return (i.body || "").slice(0, 60);
  if (i.type === "link") return i.url || "";
  if (i.type === "contact") return [i.phone, i.email].filter(Boolean).join(" · ");
  if (i.type === "file" || i.type === "photo") return i.fileName || i.mime || "";
  return "";
}

function renderVault() {
  setVaultMode();
  // Filter chips
  $$("#vaultFilters .chip").forEach((b) => b.classList.toggle("active", vaultFilter === b.dataset.filter));
  const home = $("#vaultHome"), folderView = $("#folderView");
  const searching = vaultQuery.trim() !== "" || vaultFilter;
  if (currentFolderId && !searching) {
    home.classList.add("hidden"); folderView.classList.remove("hidden");
    renderFolderView();
    return;
  }
  home.classList.remove("hidden"); folderView.classList.add("hidden");
  // Folders grid
  $("#folderGrid").innerHTML = vault.folders.map((f, idx) => {
    const n = folderItems(f.id).length;
    return `<div class="folder-card" data-id="${f.id}">
      <span class="folder-icon">📁</span>
      <span class="folder-card-name">${esc(f.name)}</span>
      <span class="folder-count">${n} item${n === 1 ? "" : "s"}</span>
      <span class="folder-move">
        <button type="button" data-move="-1" data-id="${f.id}" ${idx === 0 ? "disabled" : ""} title="Move up">↑</button>
        <button type="button" data-move="1" data-id="${f.id}" ${idx === vault.folders.length - 1 ? "disabled" : ""} title="Move down">↓</button>
      </span>
    </div>`;
  }).join("");
  $$("#folderGrid .folder-card").forEach((c) => c.addEventListener("click", (e) => {
    if (e.target.closest("[data-move]")) return;
    currentFolderId = c.dataset.id;
    renderVault();
  }));
  $$("#folderGrid [data-move]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const idx = vault.folders.findIndex((f) => f.id === b.dataset.id);
    const to = idx + Number(b.dataset.move);
    if (idx < 0 || to < 0 || to >= vault.folders.length) return;
    [vault.folders[idx], vault.folders[to]] = [vault.folders[to], vault.folders[idx]];
    saveVault(); renderVault();
  }));
  // Search / filter results across folders
  const results = $("#vaultResults");
  if (searching) {
    const list = sortItems(vault.items.filter((i) => matchesVaultQuery(i) && matchesVaultFilter(i)));
    results.classList.remove("hidden");
    results.innerHTML = list.length
      ? `<h3 class="section-title">${list.length} result${list.length === 1 ? "" : "s"}</h3><div class="item-list">${list.map(itemRow).join("")}</div>`
      : `<p class="empty">Nothing found in the vault.</p>`;
    bindItemRows(results);
    hydrateThumbs(results);
  } else {
    results.classList.add("hidden");
    results.innerHTML = "";
  }
}

function itemRow(i) {
  return `<div class="item-row" data-id="${i.id}">
    ${itemThumb(i)}
    <div class="item-row-text">
      <span class="item-row-title">${i.pinned ? "📌 " : ""}${esc(i.title || i.name || i.fileName || "(untitled)")}</span>
      <span class="item-row-sub">${esc(itemSubtitle(i))}</span>
    </div>
    <span class="item-row-type">${esc(i.type)}</span>
  </div>`;
}
function bindItemRows(root) {
  $$(".item-row", root).forEach((r) => r.addEventListener("click", () => openViewer(r.dataset.id)));
}

function renderFolderView() {
  const f = vault.folders.find((x) => x.id === currentFolderId);
  if (!f) { currentFolderId = null; return renderVault(); }
  $("#folderName").textContent = f.name;
  const list = sortItems(folderItems(f.id).filter(matchesVaultQuery));
  const box = $("#folderItems");
  box.innerHTML = list.length ? list.map(itemRow).join("") : `<p class="empty">This folder is empty. Add a note, link, contact or file.</p>`;
  bindItemRows(box);
  hydrateThumbs(box);
}

/* ---- Add / edit items ---- */
let editingItemId = null;
let pendingAddType = null;

function openItemModal({ title, fieldsHtml, onSave }) {
  $("#itemModalTitle").textContent = title;
  $("#itemForm").innerHTML = fieldsHtml;
  $("#itemError").classList.add("hidden");
  $("#itemModal").classList.remove("hidden");
  const first = $("#itemForm input, #itemForm textarea");
  if (first) setTimeout(() => first.focus(), 50);
  $("#itemSave").onclick = () => {
    const err = onSave();
    if (err) { const e = $("#itemError"); e.textContent = err; e.classList.remove("hidden"); return; }
    $("#itemModal").classList.add("hidden");
    saveVault(); renderVault();
  };
}
function closeItemModal() { $("#itemModal").classList.add("hidden"); }

function field(label, id, value, kind) {
  const v = esc(value || "");
  if (kind === "textarea") return `<label class="field">${label}<textarea id="${id}" rows="5">${v}</textarea></label>`;
  return `<label class="field">${label}<input id="${id}" type="${kind || "text"}" value="${v}"></label>`;
}

function startAdd(type) {
  pendingAddType = type;
  if (type === "file") { $("#folderFileInput").click(); return; }
  editingItemId = null;
  if (type === "note") openItemModal({
    title: "Add note",
    fieldsHtml: field("Title", "fTitle") + field("Note", "fBody", "", "textarea"),
    onSave: () => {
      const title = $("#fTitle").value.trim(), body = $("#fBody").value.trim();
      if (!title && !body) return "Write a title or a note first.";
      vault.items.push({ id: uid(), folderId: currentFolderId, type: "note", title, body, pinned: false, createdAt: Date.now() });
      toast("Note saved");
    },
  });
  if (type === "link") openItemModal({
    title: "Add link",
    fieldsHtml: field("Title", "fTitle") + field("URL", "fUrl", "", "url"),
    onSave: () => {
      const title = $("#fTitle").value.trim(), url = $("#fUrl").value.trim();
      if (!url) return "Paste a URL first.";
      vault.items.push({ id: uid(), folderId: currentFolderId, type: "link", title: title || url, url, pinned: false, createdAt: Date.now() });
      toast("Link saved");
    },
  });
  if (type === "contact") openItemModal({
    title: "Add contact",
    fieldsHtml: field("Name", "fName") + field("Phone", "fPhone", "", "tel") + field("Email", "fEmail", "", "email"),
    onSave: () => {
      const name = $("#fName").value.trim(), phone = $("#fPhone").value.trim(), email = $("#fEmail").value.trim();
      if (!name && !phone && !email) return "Add a name, phone or email first.";
      vault.items.push({ id: uid(), folderId: currentFolderId, type: "contact", title: name, name, phone, email, pinned: false, createdAt: Date.now() });
      toast("Contact saved");
    },
  });
}

function startEdit(item) {
  editingItemId = item.id;
  if (item.type === "note") openItemModal({
    title: "Edit note",
    fieldsHtml: field("Title", "fTitle", item.title) + field("Note", "fBody", item.body, "textarea"),
    onSave: () => { item.title = $("#fTitle").value.trim(); item.body = $("#fBody").value.trim(); toast("Note updated"); },
  });
  if (item.type === "link") openItemModal({
    title: "Edit link",
    fieldsHtml: field("Title", "fTitle", item.title) + field("URL", "fUrl", item.url, "url"),
    onSave: () => { item.title = $("#fTitle").value.trim() || $("#fUrl").value.trim(); item.url = $("#fUrl").value.trim(); toast("Link updated"); },
  });
  if (item.type === "contact") openItemModal({
    title: "Edit contact",
    fieldsHtml: field("Name", "fName", item.name) + field("Phone", "fPhone", item.phone, "tel") + field("Email", "fEmail", item.email, "email"),
    onSave: () => { item.name = $("#fName").value.trim(); item.title = item.name; item.phone = $("#fPhone").value.trim(); item.email = $("#fEmail").value.trim(); toast("Contact updated"); },
  });
  if (item.type === "file" || item.type === "photo") openItemModal({
    title: "Rename file",
    fieldsHtml: field("Name", "fTitle", item.title || item.fileName),
    onSave: () => { item.title = $("#fTitle").value.trim() || item.fileName; toast("Renamed"); },
  });
}

// Upload a file: in cloud mode the bytes are encrypted in the browser and
// the ciphertext is stored in Supabase Storage (never the raw file).
async function handleFileUpload(file) {
  if (!file || !currentFolderId) return;
  const itemId = uid();
  const isPhoto = (file.type || "").startsWith("image/");
  if (CLOUD_CONFIGURED && !cloudOffline && encKey) {
    try {
      toast("Encrypting & uploading…");
      const buf = new Uint8Array(await file.arrayBuffer());
      const enc = await window.OxomicCrypto.encryptFileBytes(encKey, buf);
      const storagePath = "files/" + itemId;
      await window.OxomicCloud.uploadFile(
        SUPABASE_URL, SUPABASE_ANON_KEY, storagePath,
        window.OxomicCrypto.b64decode(enc.ct), "application/octet-stream"
      );
      vault.items.push({
        id: itemId, folderId: currentFolderId,
        type: isPhoto ? "photo" : "file",
        title: file.name, fileName: file.name, mime: file.type || "",
        size: file.size, storagePath, iv: enc.iv, pinned: false, createdAt: Date.now(),
      });
      await saveVault();
      renderVault();
      toast("File uploaded to the cloud");
    } catch (e) {
      toast("Upload failed — file was not saved");
    }
    return;
  }
  // Local-only mode (or offline): keep the old data-URL storage.
  const reader = new FileReader();
  reader.onload = () => {
    vault.items.push({
      id: itemId, folderId: currentFolderId,
      type: isPhoto ? "photo" : "file",
      title: file.name, fileName: file.name, mime: file.type || "",
      dataUrl: reader.result, pinned: false, createdAt: Date.now(),
    });
    saveVault(); renderVault();
    toast(CLOUD_CONFIGURED ? "Saved locally — will sync when back online" : "File uploaded");
  };
  reader.onerror = () => toast("Could not read that file");
  reader.readAsDataURL(file);
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadItem(item) {
  if ((item.type === "file" || item.type === "photo") && (item.dataUrl || item.storagePath)) {
    try {
      const bytes = await getFileBytes(item);
      downloadBlob(new Blob([bytes], { type: item.mime || "application/octet-stream" }), item.fileName || "file");
    } catch { toast("Could not download that file"); }
    return;
  }
  let blob, name;
  if (item.type === "note") { blob = new Blob([`${item.title || ""}\n\n${item.body || ""}`], { type: "text/plain" }); name = `${(item.title || "note").replace(/[^\w-]+/g, "_")}.txt`; }
  else if (item.type === "link") { blob = new Blob([`${item.title || ""}\n${item.url || ""}`], { type: "text/plain" }); name = `${(item.title || "link").replace(/[^\w-]+/g, "_")}.txt`; }
  else if (item.type === "contact") { blob = new Blob([`BEGIN:VCARD\nVERSION:3.0\nFN:${item.name || ""}\nTEL:${item.phone || ""}\nEMAIL:${item.email || ""}\nEND:VCARD`], { type: "text/vcard" }); name = `${(item.name || "contact").replace(/[^\w-]+/g, "_")}.vcf`; }
  else return;
  downloadBlob(blob, name);
}

/* ---- Full-screen viewer ---- */
let viewingItemId = null;
async function openViewer(id) {
  const item = vault.items.find((i) => i.id === id);
  if (!item) return;
  viewingItemId = id;
  const body = $("#viewerBody");
  body.innerHTML = `<p class="viewer-text">Opening…</p>`;
  $("#viewerPin").textContent = item.pinned ? "Unpin" : "Pin";
  $("#viewer").classList.remove("hidden");
  let inner = "";
  try {
    if (item.type === "photo" || (item.type === "file" && (item.mime || "").startsWith("image/"))) {
      const url = await blobUrlFor(item);
      inner = `<img class="viewer-img" src="${esc(url)}" alt="">`;
    } else if (item.type === "file" && (item.mime || "").includes("pdf") && item.dataUrl) {
      inner = `<embed class="viewer-pdf" src="${esc(item.dataUrl)}" type="application/pdf">`;
    } else if (item.type === "file" && (item.mime || "").includes("pdf")) {
      const url = await blobUrlFor(item);
      inner = `<embed class="viewer-pdf" src="${esc(url)}" type="application/pdf">`;
    } else if (item.type === "note") inner = `<h3>${esc(item.title || "(untitled)")}</h3><p class="viewer-text">${esc(item.body || "")}</p>`;
    else if (item.type === "link") inner = `<h3>${esc(item.title || "")}</h3><p><a href="${esc(item.url || "#")}" target="_blank" rel="noopener">${esc(item.url || "")}</a></p>`;
    else if (item.type === "contact") inner = `<h3>${esc(item.name || "")}</h3><p class="viewer-text">Phone: ${esc(item.phone || "—")}<br>Email: ${esc(item.email || "—")}</p>`;
    else if (item.type === "file") inner = `<h3>${esc(item.title || item.fileName || "")}</h3><p class="viewer-text">${esc(item.fileName || "")} (${esc(item.mime || "")})</p>`;
  } catch {
    inner = `<p class="viewer-text">Could not open this item (it may not have synced yet).</p>`;
  }
  if (viewingItemId === id) body.innerHTML = inner;
}
function closeViewer() { $("#viewer").classList.add("hidden"); viewingItemId = null; }

function initVault() {
  $("#vaultLogout").addEventListener("click", closeVault);
  $("#vaultSearch").addEventListener("input", (e) => { vaultQuery = e.target.value; if (!currentFolderId) renderVault(); else renderFolderView(); });
  $$("#vaultFilters .chip").forEach((b) => b.addEventListener("click", () => {
    vaultFilter = vaultFilter === b.dataset.filter ? null : b.dataset.filter;
    if (currentFolderId && vaultFilter) currentFolderId = null;
    renderVault();
  }));
  $("#vaultSort").addEventListener("change", (e) => { vaultSort = e.target.value; renderVault(); });
  $("#folderBack").addEventListener("click", () => { currentFolderId = null; renderVault(); });
  $("#folderRename").addEventListener("click", () => {
    const f = vault.folders.find((x) => x.id === currentFolderId);
    if (!f) return;
    openItemModal({
      title: "Rename folder",
      fieldsHtml: field("Folder name", "fTitle", f.name),
      onSave: () => {
        const name = $("#fTitle").value.trim();
        if (!name) return "Give the folder a name.";
        f.name = name; toast("Folder renamed");
      },
    });
  });
  $$("#folderView [data-add]").forEach((b) => b.addEventListener("click", () => startAdd(b.dataset.add)));
  $("#folderFileInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    handleFileUpload(file);
  });
  $("#itemCancel").addEventListener("click", closeItemModal);
  $("#viewerClose").addEventListener("click", closeViewer);
  $("#viewerPin").addEventListener("click", () => {
    const item = vault.items.find((i) => i.id === viewingItemId);
    if (!item) return;
    item.pinned = !item.pinned; saveVault();
    $("#viewerPin").textContent = item.pinned ? "Unpin" : "Pin";
    renderVault(); toast(item.pinned ? "Pinned" : "Unpinned");
  });
  $("#viewerEdit").addEventListener("click", () => {
    const item = vault.items.find((i) => i.id === viewingItemId);
    if (!item) return;
    closeViewer(); startEdit(item);
  });
  $("#viewerDownload").addEventListener("click", () => {
    const item = vault.items.find((i) => i.id === viewingItemId);
    if (item) downloadItem(item);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeViewer(); closeKeyModal(); } });
}

/* ================= Boot ================= */
document.addEventListener("DOMContentLoaded", () => {
  if (window.__oxomicBooted) return;
  window.__oxomicBooted = true;
  initBlog();
  initTitleTrigger();
  initKeyModal();
  initVault();
});
