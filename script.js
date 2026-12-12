/* =====================================================================
   網站程式邏輯，一般不需要修改。
   📸 新增／更換照片：請改 Google 試算表，或打開 photos.js（裡面有教學）。

   ⚠️ 網頁要依序載入 photos.js → script.js（index.html、portfolio.html 都已寫好），
      這些檔案要放在同一個資料夾。
   ===================================================================== */

const DEFAULT_PHOTOGRAPHER = "幽靈小攝影";
const DEFAULT_EVENT = "未分類";
const SHEET_TIMEOUT_MS = 6000;   // 試算表超過 6 秒沒回應就改用 photos.js

const gallery  = document.getElementById("gallery");
const lightbox = document.getElementById("lightbox");
const lbImg    = document.getElementById("lbImg");
const lbTitle  = document.getElementById("lbTitle");
const lbBy     = document.getElementById("lbBy");
const lbCount  = document.getElementById("lbCount");
const lbCosers = document.getElementById("lbCoser").parentElement;   // 燈箱裡放 Coser 標籤的地方
const lbDots   = document.getElementById("lbDots");
const lbSlidePrev = document.getElementById("lbSlidePrev");
const lbSlideNext = document.getElementById("lbSlideNext");
let currentIndex = 0;   // 目前是第幾則作品
let currentSlide = 0;   // 目前是這則作品的第幾張
let posts = [];         // 目前相片牆上顯示的作品（燈箱只在這些作品之間切換）

const MULTI_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="7" y="7" width="14" height="14" rx="2"/><path d="M3 17V5a2 2 0 0 1 2-2h12"/></svg>';

const IG_ICON = '<svg class="ig-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';

/* ===================== 資料讀取與整理 ===================== */

const str = (v) => (typeof v === "string" ? v : v == null ? "" : String(v)).trim();
const toList = (v) => (Array.isArray(v) ? v : [v]);

// 把 ig 欄位轉成連結：完整網址（http/https）直接用；只寫帳號（可含 @）就自動補成 IG 網址；其他寫法不產生連結
function toIgUrl(ig) {
  ig = str(ig);
  if (!ig) return "";
  if (/^https?:\/\//i.test(ig)) return ig;
  const handle = ig.replace(/^@/, "");
  return /^[\w.]+$/.test(handle) ? "https://www.instagram.com/" + handle + "/" : "";
}

// 把一則作品（photos.js 的寫法，或試算表轉來的資料）整理成網站內部統一的格式
function normalizePhoto(raw) {
  const igs = toList(raw.ig);
  return {
    images: toList(raw.url).map(str).filter(Boolean),
    title: str(raw.title),
    // coser 和 ig 先依「原本的位置」配對，再拿掉沒有名字的，才不會把 IG 配錯人
    cosers: toList(raw.coser)
      .map((name, i) => ({ name: str(name), igUrl: toIgUrl(igs[i]) }))
      .filter((c) => c.name),
    event: str(raw.event) || DEFAULT_EVENT,
    photographer: str(raw.photographer) || DEFAULT_PHOTOGRAPHER,
  };
}

// 解析 CSV（Google 試算表發布的格式）：支援 "引號" 裡的逗號、換行和 "" 跳脫
function parseCSV(text) {
  text = text.replace(/^﻿/, "");
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));   // 略過完全空白的列
}

// 試算表欄位名稱（中英文都可以，英文不分大小寫）
const COLUMN_ALIASES = {
  url: "url", "照片": "url",
  title: "title", "標題": "title",
  coser: "coser",
  ig: "ig",
  event: "event", "活動": "event",
  photographer: "photographer", "攝影師": "photographer",
};

// 試算表的一格可以用逗號放好幾個值（多張照片、多位 Coser）
const splitCell = (v) => str(v).split(",");

function photosFromCSV(text) {
  const rows = parseCSV(text);
  if (!rows.length) throw new Error("試算表是空的");
  const keys = rows[0].map((h) => COLUMN_ALIASES[str(h).toLowerCase()] || null);
  if (!keys.includes("url")) throw new Error("試算表缺少 url（照片）欄位");
  return rows.slice(1).map((cells) => {
    const raw = {};
    keys.forEach((key, i) => { if (key && !(key in raw)) raw[key] = cells[i] ?? ""; });
    raw.url = splitCell(raw.url);
    raw.coser = splitCell(raw.coser);
    raw.ig = splitCell(raw.ig);
    return normalizePhoto(raw);
  });
}

async function loadFromSheet(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SHEET_TIMEOUT_MS);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const photos = photosFromCSV(await res.text()).filter((p) => p.images.length > 0);
    if (!photos.length) throw new Error("試算表裡沒有填照片的作品");
    return photos;
  } finally {
    clearTimeout(timer);
  }
}

function loadFromLocal() {
  const list = typeof cosplayPhotos !== "undefined" && Array.isArray(cosplayPhotos) ? cosplayPhotos : [];
  return list.map(normalizePhoto).filter((p) => p.images.length > 0);   // 沒填照片的作品先跳過
}

// 先讀 Google 試算表，讀不到就用 photos.js 的備用資料
async function loadPhotos() {
  const sheetUrl = typeof SHEET_CSV_URL === "string" ? SHEET_CSV_URL.trim() : "";
  if (sheetUrl) {
    try {
      const photos = await loadFromSheet(sheetUrl);
      console.info("[照片資料] 使用 Google 試算表，共 " + photos.length + " 則");
      return photos;
    } catch (err) {
      console.warn("[照片資料] 讀不到 Google 試算表，改用 photos.js 備用資料：", err && err.name === "AbortError" ? "逾時" : err);
    }
  }
  const photos = loadFromLocal();
  console.info("[照片資料] 使用 photos.js，共 " + photos.length + " 則");
  return photos;
}

/* ===================== 相片牆 ===================== */

// 做出一個 Coser 標籤：有 IG 就是可以點的連結，沒有就是單純文字
function makeCoserTag(c, className) {
  const tag = document.createElement(c.igUrl ? "a" : "span");
  tag.className = className;
  tag.textContent = c.name;
  if (c.igUrl) {
    tag.href = c.igUrl;
    tag.target = "_blank";
    tag.rel = "noopener noreferrer";
    tag.title = "到 Instagram 看 " + c.name;
    if (className === "coser-tag") tag.insertAdjacentHTML("beforeend", IG_ICON);
    tag.addEventListener("click", (e) => e.stopPropagation());   // 點標籤不要打開大圖
    tag.addEventListener("keydown", (e) => e.stopPropagation());
  }
  return tag;
}

// 在相片牆位置顯示一行提示文字（載入中、沒有作品…）
function showGalleryStatus(text) {
  gallery.innerHTML = "";
  const p = document.createElement("p");
  p.className = "gallery-status";
  p.textContent = text;
  gallery.appendChild(p);
}

// 照片捲動進畫面時淡入
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("show");
      revealObserver.unobserve(entry.target);
    }
  });
}, { rootMargin: "0px 0px -40px 0px" });

// 產生相片牆；list = 要顯示的作品（燈箱也只會在這些作品之間切換）
function renderGallery(list) {
  gallery.innerHTML = "";
  posts = list;
  posts.forEach((photo, index) => {
    const card = document.createElement("div");
    card.className = "photo-card";
    card.tabIndex = 0;

    const img = document.createElement("img");
    img.src = photo.images[0];   // 第一張當封面
    img.alt = photo.title;
    img.loading = "lazy";
    img.addEventListener("load", () => img.classList.add("loaded"));
    img.addEventListener("error", () => img.classList.add("broken"));

    const info = document.createElement("div");
    info.className = "photo-info";
    const title = document.createElement("div");
    title.className = "title";
    title.textContent = photo.title;
    const by = document.createElement("div");
    by.className = "by";
    by.textContent = "📷 " + photo.photographer;
    info.append(title, by);

    card.append(img, info);

    // 這則有多張照片：右上角顯示「多張」小圖示和張數
    if (photo.images.length > 1) {
      const badge = document.createElement("span");
      badge.className = "multi-badge";
      badge.innerHTML = MULTI_ICON;
      badge.append(String(photo.images.length));
      card.appendChild(badge);
    }

    // 有 coser 才顯示左上角標籤；有 ig 的話標籤可以點（多位 Coser 會各一個標籤）
    if (photo.cosers.length) {
      const tags = document.createElement("div");
      tags.className = "coser-tags";
      photo.cosers.forEach((c) => tags.appendChild(makeCoserTag(c, "coser-tag")));
      card.appendChild(tags);
    }
    card.addEventListener("click", () => openLightbox(index));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(index); }
    });
    gallery.appendChild(card);
    revealObserver.observe(card);
  });
}

/* ===================== 燈箱 ===================== */

// 換到第 index 則作品的第 slide 張
function showPhoto(index, slide = 0) {
  const total = posts.length;
  if (!total) return;
  currentIndex = (index + total) % total;   // 循環：最後一則的下一則回到第一則
  const photo = posts[currentIndex];
  const images = photo.images;
  currentSlide = slide < 0 ? images.length - 1 : Math.min(slide, images.length - 1);
  showSlide(images);
  lbImg.alt = photo.title;
  lbTitle.textContent = photo.title;
  lbCosers.innerHTML = "";
  photo.cosers.forEach((c) => {
    const tag = makeCoserTag(c, "lb-coser");
    tag.textContent = "Coser · " + c.name;
    if (c.igUrl) tag.insertAdjacentHTML("beforeend", IG_ICON);
    lbCosers.appendChild(tag);
  });
  lbBy.textContent = "📷 " + photo.photographer;
  lbCount.textContent = `第 ${currentIndex + 1} / ${total} 則`;
}

// 顯示這則作品目前那一張，並更新小圓點和左右小箭頭
function showSlide(images) {
  const src = images[currentSlide];
  lbImg.classList.add("fading");
  setTimeout(() => {
    lbImg.src = src;
    lbImg.onload = () => lbImg.classList.remove("fading");
    if (lbImg.complete) lbImg.classList.remove("fading");
  }, lightbox.classList.contains("open") ? 150 : 0);

  lbDots.innerHTML = "";
  if (images.length > 1) {
    images.forEach((_, i) => {
      const dot = document.createElement("span");
      dot.className = "lb-dot" + (i === currentSlide ? " active" : "");
      lbDots.appendChild(dot);
    });
  }
  lbSlidePrev.hidden = currentSlide === 0;
  lbSlideNext.hidden = currentSlide >= images.length - 1;
}

// 在同一則作品裡切換；滑到最後一張再往後，就跳到下一則
function changeSlide(step) {
  if (!posts.length) return;
  const images = posts[currentIndex].images;
  const next = currentSlide + step;
  if (next < 0) return showPhoto(currentIndex - 1, -1);              // 上一則的最後一張
  if (next >= images.length) return showPhoto(currentIndex + 1, 0); // 下一則的第一張
  currentSlide = next;
  showSlide(images);
}

function openLightbox(index) {
  showPhoto(index);
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";  // 開啟時鎖住背景捲動
}

function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

document.getElementById("lbClose").addEventListener("click", closeLightbox);
document.getElementById("lbPrev").addEventListener("click", (e) => { e.stopPropagation(); showPhoto(currentIndex - 1); });
document.getElementById("lbNext").addEventListener("click", (e) => { e.stopPropagation(); showPhoto(currentIndex + 1); });
lbSlidePrev.addEventListener("click", (e) => { e.stopPropagation(); changeSlide(-1); });
lbSlideNext.addEventListener("click", (e) => { e.stopPropagation(); changeSlide(1); });

// 點擊照片以外的黑色區域就關閉
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});

// 鍵盤操作：← → 一張一張看（看完這則會接著下一則）、Esc 關閉
document.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "ArrowLeft")  changeSlide(-1);
  if (e.key === "ArrowRight") changeSlide(1);
  if (e.key === "Escape")     closeLightbox();
});

// 手機左右滑動切換
let touchStartX = 0;
lightbox.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
lightbox.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 50) changeSlide(dx < 0 ? 1 : -1);
});

/* ===================== 啟動 ===================== */

document.getElementById("year").textContent = new Date().getFullYear();

// 所有頁面共用：資料讀好之後才顯示作品（分類頁由 portfolio.js 接手）
showGalleryStatus("載入中…");
window.photosReady = loadPhotos();
if (document.body.dataset.page !== "portfolio") {
  photosReady.then((photos) => {
    if (photos.length) renderGallery(photos);
    else showGalleryStatus("目前還沒有作品");
  });
}

/* ===================== 拍照技巧畫面切換 =====================
   網址最後是 #tips 或 #tip-xxx 時顯示「拍照技巧」，其他時候顯示首頁。
   同一個網頁內切換，不會開新視窗。 */
const homeView = document.getElementById("homeView");
const tipsView = document.getElementById("tipsView");
if (homeView && tipsView) {
  const navTips = document.getElementById("navTips");
  let lastWasTips = null;
  const showView = () => {
    const hash = location.hash;
    const isTips = hash === "#tips" || hash.startsWith("#tip-");
    homeView.hidden = isTips;
    tipsView.hidden = !isTips;
    if (navTips) {
      if (isTips) navTips.setAttribute("aria-current", "page");
      else navTips.removeAttribute("aria-current");
    }
    // 切換畫面時，捲到正確位置
    if (isTips !== lastWasTips) {
      const target = hash && hash !== "#tips" ? document.querySelector(hash) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo(0, 0);
    }
    lastWasTips = isTips;
  };
  window.addEventListener("hashchange", showView);
  showView();
}
