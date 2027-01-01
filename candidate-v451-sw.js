/* Cookbook v451 候選頁專用 Service Worker。
   註冊 scope 只限 ./candidate-v451.html；正式版 sw.js scope 為 ./，
   瀏覽器以最長 scope 決定控制者，因此候選頁由本 SW 控制，正式頁仍由正式 SW 控制。
   Cache 名稱刻意不用 "cookbook-" 前綴：正式 sw.js activate 會刪除所有 cookbook-*
   且非自己版本的快取；本 SW 也只刪自己的 candidate-v451-* 前綴，兩邊互不清對方快取。
   離線／5xx fallback 只查本 SW 自己的 CACHE，不用全域 caches.match()，
   避免跨到正式版快取；資產缺失回 504，不拿 HTML 充數。 */
const CACHE = "candidate-v451-v1";
const ASSETS = [
  "./candidate-v451.html",
  "./candidate-v451.webmanifest",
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
        .filter((k) => k.startsWith("candidate-v451-") && k !== CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.hostname.endsWith("googleapis.com") || url.hostname === "accounts.google.com") return;
  if (e.request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  const path = url.pathname;
  const isCompareAsset =
    path.endsWith("/candidate-v451.html") ||
    path.endsWith("/candidate-v451.webmanifest") ||
    path.endsWith("/config.js") ||
    path.endsWith("/images.js") ||
    path.endsWith("/icons/icon.svg");
  if (!isCompareAsset) return;

  const isNavigation = e.request.mode === "navigate" || e.request.destination === "document";
  const cacheKey = new URL(url.pathname, url.origin).href;
  const ownMatch = (key) => caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true }));
  const offlineAsset = () => new Response("candidate-v451 asset unavailable offline", {
    status: 504,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });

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
          return ownMatch(new URL("./candidate-v451.html", self.location.href).href)
            .then((html) => html || offlineAsset());
        }
        return offlineAsset();
      }))
  );
});
