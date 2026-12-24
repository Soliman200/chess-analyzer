const CACHE = 'chess-analysis-v1';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'
];
const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.wasm.js',
  'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.wasm'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL).catch(() => {});
    for (const u of CDN_ASSETS) {
      try { await c.add(new Request(u, { mode: 'cors' })); } catch (err) {}
    }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isApi = /lichess\.org|chess\.com/.test(url.hostname);
  if (isApi) return; // always live for game data
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return hit || Response.error();
    }
  })());
});
