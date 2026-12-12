/* =====================================================================
   作品分類頁：依「活動」與「Coser」篩選（一般不需要修改）
   要放在 photos.js、script.js 之後載入。
   ===================================================================== */

(function () {
  const eventBox  = document.getElementById("eventFilters");
  const coserBox  = document.getElementById("coserFilters");
  const countText = document.getElementById("resultCount");
  const emptyText = document.getElementById("emptyState");

  let allPhotos = [];
  const state = { event: null, coser: null };   // null = 全部

  const matches = (p, s) =>
    (s.event === null || p.event === s.event) &&
    (s.coser === null || p.cosers.some((c) => c.name === s.coser));

  // 依首次出現的順序列出不重複的值，並計算每個值有幾則作品
  function countValues(getValues) {
    const counts = new Map();
    allPhotos.forEach((p) => {
      new Set(getValues(p)).forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
    });
    return counts;
  }

  function makeChip(label, count, value, key) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.dataset.key = key;
    btn.setAttribute("aria-pressed", "false");
    btn.textContent = label;
    const num = document.createElement("span");
    num.className = "chip-count";
    num.textContent = String(count);
    btn.appendChild(num);
    btn.addEventListener("click", () => {
      state[key] = value;
      update();
    });
    btn._value = value;
    return btn;
  }

  function buildRow(box, key, counts) {
    box.innerHTML = "";
    box.appendChild(makeChip("全部", allPhotos.length, null, key));
    counts.forEach((n, v) => box.appendChild(makeChip(v, n, v, key)));
  }

  function readUrl(events, cosers) {
    const params = new URLSearchParams(location.search);
    const ev = params.get("event");
    const co = params.get("coser");
    state.event = ev !== null && events.has(ev) ? ev : null;   // 網址裡的值不存在就當「全部」
    state.coser = co !== null && cosers.has(co) ? co : null;
  }

  function writeUrl() {
    const params = new URLSearchParams();
    if (state.event !== null) params.set("event", state.event);
    if (state.coser !== null) params.set("coser", state.coser);
    const qs = params.toString();
    try {
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    } catch (err) {
      console.warn("[分類] 無法更新網址：", err);
    }
  }

  function update() {
    document.querySelectorAll(".filters .chip").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn._value === state[btn.dataset.key]));
    });
    const list = allPhotos.filter((p) => matches(p, state));
    renderGallery(list);
    countText.textContent = "共 " + list.length + " 則作品";
    emptyText.hidden = list.length > 0;
    writeUrl();
  }

  photosReady.then((photos) => {
    allPhotos = photos;
    const events = countValues((p) => [p.event]);
    const cosers = countValues((p) => p.cosers.map((c) => c.name));
    buildRow(eventBox, "event", events);
    buildRow(coserBox, "coser", cosers);
    readUrl(events, cosers);
    update();
  });
})();
