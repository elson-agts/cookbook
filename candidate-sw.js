/* Cookbook 正式整合候選專用 Service Worker（issue #14 驗收入口隔離）。
   註冊 scope 只限 ./candidate-integration.html（同源下 scope 只能比 SW 所在目錄窄；
   正式版 sw.js scope 為 ./，瀏覽器以最長 scope 決定控制者，候選頁由本 SW 控制，
   正式頁仍由正式 SW 控制）。
   Cache 名稱刻意不用 "cookbook-" 前綴：正式 sw.js activate 會刪除所有 cookbook-*
   且非自己版本的快取；本 SW activate 也只刪自己的 candidate-integration-* 前綴，
   兩邊互不清對方快取。
   離線／5xx fallback 只查本 SW 自己的 CACHE（cache.match），不用全域
   caches.match()：全域查找會跨到正式 cookbook-v434 快取，若舊候選
   （未隔離版）曾被正式 SW 快取，離線可能取到未隔離舊 HTML。
   資產缺失不回 HTML 充數：只有候選 navigation 請求給離線 HTML，
   JS/CSS/圖片等資產缺失回 504 純文字。 */
const CACHE = "candidate-integration-v2";
const ASSETS = [
  "./candidate-integration.html",
  "./candidate-manifest.webmanifest",
  "./config.js",
  "./images.js",
  "./icons/icon.svg"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith("candidate-integration-") && k !== CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.hostname.endsWith("googleapis.com") || url.hostname === "accounts.google.com") return;
  if (e.request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;
  // 只處理候選入口與其資產；正式版頁面（index.html 等）不攔截、不寫入候選快取。
  const path = url.pathname;
  const isCandidateAsset =
    path.endsWith("/candidate-integration.html") ||
    path.endsWith("/candidate-manifest.webmanifest") ||
    path.endsWith("/config.js") ||
    path.endsWith("/images.js") ||
    path.endsWith("/icons/icon.svg");
  if (!isCandidateAsset) return;

  const isNavigation = e.request.mode === "navigate" || e.request.destination === "document";
  const cacheKey = new URL(url.pathname, url.origin).href;
  // 只查自己的 CACHE，絕不跨到正式版或其他快取。
  const ownMatch = (key) => caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true }));
  const offlineAsset = () => new Response("candidate asset unavailable offline", {
    status: 504,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });

  // 網路優先（與正式版一致），離線才用候選自己的快取。
  e.respondWith(
    fetch(url.href, { cache: "no-cache", credentials: "same-origin" })
      .then((res) => {
        if (res.status >= 500) {
          return ownMatch(cacheKey).then((hit) => hit || res);
        }
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(cacheKey, copy)));
        }
        return res;
      })
      .catch(() => ownMatch(cacheKey).then((hit) => {
        if (hit) return hit;
        if (isNavigation) {
          return ownMatch(new URL("./candidate-integration.html", self.location.href).href)
            .then((html) => html || offlineAsset());
        }
        return offlineAsset();
      }))
  );
});
