const CACHE = "cookbook-v303";
const ASSETS = [
  "./",
  "./index.html",
  "./config.js", "./images.js",
  "./manifest.webmanifest",
  "./icons/icon.svg"
];

self.addEventListener("install", (e) => {
  // cache:"reload" 繞過瀏覽器 HTTP 快取，確保預快取拿到的是最新版
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("cookbook-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Google API 一律走網路，不快取
  if (url.hostname.endsWith("googleapis.com") || url.hostname === "accounts.google.com") return;
  if (e.request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  // 頁面本體與程式檔：網路優先（no-cache 強制向伺服器確認新版），
  // 沒網路時才用快取，保留離線看食譜。避免舊版 cache-first 要刷多次才更新。
  const isAppShell =
    e.request.mode === "navigate" ||
    /\.(html|js|webmanifest)$/.test(url.pathname) ||
    url.pathname.endsWith("/");
  if (isAppShell) {
    e.respondWith(
      fetch(url.href, { cache: "no-cache", credentials: "same-origin" })
        .then((res) => {
          if (res.status >= 500) return caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || res);
          if (res.ok) {
            const copy = res.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put(new URL(url.pathname, url.origin).href, copy)));
          }
          return res;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }

  // 圖示等靜態資源：先給快取，背景更新
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const network = fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
