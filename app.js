const KEY = "chance_ai_history_v1";
const form = document.querySelector("#chance-form");
const queryEl = document.querySelector("#query");
const sourceEl = document.querySelector("#source-url");
const resultsEl = document.querySelector("#results");
const countEl = document.querySelector("#sources-count");

let officialSources = [];

function esc(v) {
  return String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function saveHistory(items) {
  localStorage.setItem(KEY, JSON.stringify(items.slice(0, 20)));
}

function matchSource(url) {
  const clean = url.trim().replace(/\/+$/, "").toLowerCase();
  if (!clean) return null;
  return (
    officialSources.find(
      (s) => s.active && String(s.url).replace(/\/+$/, "").toLowerCase() === clean
    ) || null
  );
}

function render() {
  const items = loadHistory();
  if (!items.length) {
    resultsEl.textContent = "لا توجد نتائج بعد.";
    return;
  }
  resultsEl.innerHTML = items
    .map(
      (x) => `
    <div class="item">
      <div><strong>المدخل:</strong> ${esc(x.query)}</div>
      <div class="muted">الثقة: ${x.confidence}% | ${esc(x.status)} | ${esc(x.date)}</div>
    </div>
  `
    )
    .join("");
}

async function initSources() {
  try {
    const res = await fetch("./data/sources.json");
    if (!res.ok) throw new Error();
    const data = await res.json();
    officialSources = Array.isArray(data) ? data : [];
    countEl.textContent = `المصادر الرسمية المعتمدة: ${officialSources.filter((s) => s.active).length}`;
  } catch {
    countEl.textContent = "تعذر تحميل قائمة المصادر الرسمية.";
  }
}

form?.addEventListener("submit", (e) => {
  e.preventDefault();
  const query = queryEl.value.trim();
  const sourceUrl = sourceEl.value.trim();
  if (!query) return;

  const matched = matchSource(sourceUrl);
  const isHttps = /^https:\/\//i.test(sourceUrl);
  const confidence = Math.min(
    99,
    Math.round(
      (0.45 +
        Math.min(query.length / 120, 1) * 0.3 +
        (matched ? 0.24 : isHttps ? 0.1 : 0)) *
        100
    )
  );
  const status = matched
    ? `معتمد: ${matched.name}`
    : isHttps
      ? "HTTPS غير مدرج بالقائمة"
      : "بدون مصدر رسمي";

  saveHistory([
    { query, confidence, status, date: new Date().toLocaleString("ar") },
    ...loadHistory(),
  ]);
  render();
  queryEl.value = "";
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

initSources();
render();
