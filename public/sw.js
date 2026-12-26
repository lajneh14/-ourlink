const CACHE_VERSION = 'eng-portal-v30';
const SHELL_CACHE = `shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `runtime-${CACHE_VERSION}`;
const FONTS_CACHE = `fonts-${CACHE_VERSION}`;

const CORE_PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/assets/committee_logo.jpeg',
  '/assets/committee-full.png',
  '/assets/committee-icon.png',
  '/assets/committee-white-icon.png',
  '/assets/committee-white-logo.png',
  '/assets/engineering-logo.png',
  '/assets/tasharak-logo.png',
  '/assets/tasharuk_logo.png',
  '/assets/tasharuk-icon.png',
];

// تُحقن ملفات البناء النهائي (JS/CSS) تلقائياً هنا أثناء vite build
const BUILD_ASSETS = [];

const PRECACHE_LIST = Array.from(new Set([...CORE_PRECACHE_URLS, ...BUILD_ASSETS]));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_LIST.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([SHELL_CACHE, RUNTIME_CACHE, FONTS_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (!validCaches.has(key)) {
              return caches.delete(key);
            }
            return Promise.resolve();
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

function shouldBypassRequest(url) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return true;
  }
  const host = url.hostname.toLowerCase();
  if (
    host.includes('firestore.googleapis.com') ||
    host.includes('identitytoolkit.googleapis.com') ||
    host.includes('securetoken.googleapis.com') ||
    host.includes('firebaseio.com') ||
    (host.includes('googleapis.com') && !host.includes('fonts.googleapis.com'))
  ) {
    return true;
  }
  return false;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (shouldBypassRequest(url)) return;

  // 1) الخطوط العربية من Google Fonts — Cache-First لتبقى متاحة دون إنترنت
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone()).catch(() => undefined);
          }
          return response;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 2) تنقلات الصفحات (Navigation) — Network-First مع الرجوع فوراً لـ /index.html المخزن عند انقطاع الإنترنت
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((c) => c.put('/index.html', copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          return (
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            Response.error()
          );
        })
    );
    return;
  }

  // 3) ملفات نفس النطاق: Network-First لملفات JS/CSS/JSON لضمان تطابق الهاتف واللابتوب، وSWR للصور والأيقونات
  if (url.origin === self.location.origin) {
    const isCodeOrManifest =
      url.pathname.endsWith('.js') ||
      url.pathname.endsWith('.css') ||
      url.pathname.endsWith('.json') ||
      url.pathname.endsWith('.html');

    if (isCodeOrManifest) {
      event.respondWith(
        caches.open(RUNTIME_CACHE).then(async (cache) => {
          try {
            const response = await fetch(request);
            if (response && response.ok) {
              cache.put(request, response.clone()).catch(() => undefined);
            }
            return response;
          } catch {
            return (await cache.match(request)) || (await caches.match(request)) || Response.error();
          }
        })
      );
      return;
    }

    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = (await cache.match(request)) || (await caches.match(request));
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response.clone()).catch(() => undefined);
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const fresh = await networkPromise;
        return fresh || Response.error();
      })
    );
  }
});
