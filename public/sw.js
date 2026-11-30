const CACHE_NAME = 'financas-app-shell-v1';

// Regra crítica: nunca interceptar/cachear rotas /api ou usar fallback HTML para chamadas de API.
const navigateFallbackDenylist = [/^\/api/];

const APP_SHELL_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/Icon.ico',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
];

function matchesApiDenylist(pathname) {
  return navigateFallbackDenylist.some((pattern) => pattern.test(pathname));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((obsoleteKey) => caches.delete(obsoleteKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignora requisições de outras origens e métodos de mutação.
  if (url.origin !== self.location.origin || request.method !== 'GET') {
    return;
  }

  // Estratégia NetworkOnly estrita para /api/*: preserva cookies HttpOnly e dados em tempo real.
  if (matchesApiDenylist(url.pathname)) {
    return;
  }

  // Navegações SPA (NetworkFirst com fallback para "/" apenas fora da denylist).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', responseClone));
          }
          return response;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Ativos estáticos do build (/assets/*, ícones, fontes, manifest): Stale-While-Revalidate.
  const isStaticAsset =
    url.pathname.startsWith('/assets/') ||
    /\.(?:png|ico|svg|webp|woff2|css|js|webmanifest)$/i.test(url.pathname);

  if (!isStaticAsset) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const networkFetch = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || networkFetch;
    })
  );
});
