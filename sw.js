/* 안성청년ON 서비스 워커 — HTML/JS/CSS는 네트워크 우선(새 버전이 바로 보이게) */
const CACHE = 'cheongnyeon-on-v21';
const CORE = [
  './',
  './index.html',
  './app.css?v=24',
  './app.js?v=24',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isAppShell (url) {
  return url.pathname.endsWith('/') ||
    /\.(html|css|js|webmanifest)$/.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 다른 출처(Supabase CDN·공용 DB API·실시간 연결)는 서비스 워커가 손대지 않고 그대로 통과시킨다
  if (url.origin !== self.location.origin) return;

  // 앱 화면/코드: 네트워크 먼저, 실패하면 캐시
  if (req.mode === 'navigate' || isAppShell(url)) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // 아이콘 등 나머지: 캐시 먼저
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        return res;
      });
    })
  );
});
