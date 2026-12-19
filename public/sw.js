// Typing Word PWA Service Worker
// 离线缓存：应用壳 + 静态资源（JS/CSS/图片/声音/翻译词典）

const CACHE_NAME = 'typing-word-v2';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './logo.jpg',
];

const STATIC_PREFIXES = ['/assets/', '/sound/', '/translate/'];
const STATIC_EXACT = ['/logo.jpg', '/manifest.json'];

function isStaticAsset(url) {
  const p = url.pathname;
  return (
    STATIC_EXACT.includes(p) ||
    STATIC_PREFIXES.some((pre) => p.startsWith(pre))
  );
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const resp = await fetch(request);
    if (resp.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, resp.clone());
    }
    return resp;
  } catch (e) {
    return cached || new Response('', { status: 503, statusText: 'offline' });
  }
}

async function networkFirst(request) {
  try {
    const resp = await fetch(request);
    return resp;
  } catch (e) {
    const cached = await caches.match(request);
    if (cached) return cached;
    return new Response('', { status: 503, statusText: 'offline' });
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(event.request));
  } else {
    event.respondWith(networkFirst(event.request));
  }
});
