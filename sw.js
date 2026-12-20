/* 모두의메타교회 (v1.0.4) 서비스 워커 · 캐시 online-church-v1.0.4
   네트워크 우선(최신 반영) + 오프라인 폴백 캐시 */
const CACHE = 'online-church-v1.0.4';
const CORE = [
  './', './index.html', './styles.css?v=1.0.4',
  './js/main.js?v=1.0.4', './js/world.js?v=1.0.4', './js/angel-shape.js?v=1.0.4', './js/avatar.js', './js/audio.js', './js/strings.js', './js/data.js', './js/live.js',
  './vendor/three.module.min.js', './manifest.json', './assets/cross-main.webp', './assets/angel-statue.webp', './assets/angel-statue-normal.webp', './assets/woncheol-lab-logo.png', './assets/bgm.m4a',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png'
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  ev.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
