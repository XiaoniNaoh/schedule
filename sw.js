/* 我的课表 · Service Worker —— 离线缓存 */
const VERSION = "v4.20.0";
const CACHE = "course-schedule-" + VERSION;
const ASSETS = [
  "./index.html",
  "./css/style.css",
  "./js/motion.js",
  "./js/core.js",
  "./js/holidays.js",
  "./js/data.js",
  "./js/private.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
];

// 每次发布（包括只改课表数据）都要更新 VERSION。完整安装后等旧页面关闭。
const files = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll([...files].map(url => new Request(url, { cache: "reload" })))
  ));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith("course-schedule-") && k !== CACHE).map(k => caches.delete(k))
  )));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") {
    url.search = "";
    url.hash = "";
    if (url.href === self.registration.scope) url.pathname += "index.html";
  }
  if (!files.has(url.href)) return;
  e.respondWith(caches.match(url.href, { cacheName: CACHE }).catch(() => null)
    .then(hit => hit || fetch(req)));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ("focus" in c) return c.focus(); }
      if (self.clients.openWindow) return self.clients.openWindow("./index.html");
    })
  );
});
