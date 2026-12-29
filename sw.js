// Only cache public files belonging to this GitHub Pages project.
const root = self.registration.scope;
const prefix = 'as-tuition-center:public:';
const version = prefix + 'v7';
const home = new URL('index.html', root).href;
const files = new Set([
  'study/english-11-12.pdf',
  'study/english-6-8.pdf',
  'study/english-9-10.pdf',
  'study/maths-11-12.pdf',
  'study/maths-6-8.pdf',
  'study/maths-9-10.pdf',
  'study/science-11-12.pdf',
  'study/science-6-8.pdf',
  'study/science-9-10.pdf',
  'practice.js', 'features.js', 'features.css', 'images/website.png',
  'index.html', 'style.css', 'script.js', 'offline.js', 'analytics.js', 'manifest.webmanifest',
  'icons/gold-app-192.png', 'icons/gold-app-512.png', 'icons/gold-maskable-512.png',
  'public/as-gold-160.webp', 'public/as-gold-640.webp', 'images/classroom-480.webp', 'images/classroom-800.webp',
  'images/classroom.webp', 'images/gpay.png', 'images/google-review.png'
].map(path => new URL(path, root).href));

async function refresh() {
  const cache = await caches.open(version);
  // addAll commits the batch only if every file is available.
  await cache.addAll(Array.from(files, url => new Request(url, {
    cache: 'no-cache', credentials: 'omit', redirect: 'error'
  })));
}

self.addEventListener('install', event => event.waitUntil(refresh()));
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data !== 'refresh-public-files' || !event.ports[0]) return;
  event.waitUntil(refresh().then(
    () => event.ports[0].postMessage(true),
    () => event.ports[0].postMessage(false)
  ));
});

async function serve(request, key) {
  let response;
  try {
    response = await fetch(request, {cache:'no-cache'});
  } catch {
    // A failed connection can also occur while navigator.onLine is true.
  }
  if (response && response.status < 500) {
    if (response.status === 200 && !response.redirected && (request.url === key || request.url === root) &&
        !/no-store|private/i.test(response.headers.get('Cache-Control') || '')) {
      try {
        const cache = await caches.open(version);
        await cache.put(key, response.clone());
      } catch { /* A full cache must not prevent an online visit. */ }
    }
    return response;
  }
  const cached = await caches.match(key, {cacheName:version});
  return cached || response || Response.error();
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range') ||
      request.headers.has('authorization')) return;
  let key = request.url;
  if (request.mode === 'navigate') {
    const url = new URL(key);
    url.search = '';
    url.hash = '';
    if (url.href !== root && url.href !== home) return;
    key = home;
  }
  if (files.has(key)) event.respondWith(serve(request, key));
});
