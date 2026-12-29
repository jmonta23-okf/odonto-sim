/**
 * swSource.ts — generador pur del codi del Service Worker d'ODONTO-SIM.
 *
 * L'usa `odontoSimServiceWorker()` (vite.config.ts) en acabar el build.
 * El precache i el fallback de navegació fan servir `'/'` (mai
 * `'/index.html'`): Cloudflare Pages/Workers redirigeix `/index.html` → `/`,
 * i una resposta redirigida en una navegació offline provoca ERR_FAILED al
 * navegador. Per això, si una resposta cachejada arriba amb
 * `redirected === true`, es refà amb `new Response(...)` abans de retornar-la.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

export interface ServiceWorkerSourceOptions {
  /** Prefix de les cachés (p. ex. `odonto-sim-`). */
  cachePrefix: string;
  /** Versió (hash SHA-256 truncat de 12 hex). */
  version: string;
  /** Llista d'URLs precachejades (ha d'incloure `'/'` i no `'/index.html'`). */
  precache: readonly string[];
}

export function buildServiceWorkerSource({
  cachePrefix,
  version,
  precache,
}: ServiceWorkerSourceOptions): string {
  return `/* ODONTO-SIM · Service Worker generat per odontoSimServiceWorker() (v${version}) */
const VERSION = '${version}';
const CACHE_NAME = '${cachePrefix}' + VERSION;
const PRECACHE_URLS = ${JSON.stringify(precache, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('${cachePrefix}') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navegació SPA: network-first amb fallback a la còpia local de '/'.
  // (Mai el fitxer index.html: Cloudflare el redirigeix a '/' i el navegador
  // rebutja respostes redirigides en navegacions offline.)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          }
          return res;
        })
        .catch(async () => {
          const hit = await caches.match('/');
          if (!hit) {
            return new Response(
              '<!doctype html><meta charset="utf-8"><title>ODONTO-SIM</title><p>Sense connexió i sense còpia local disponible.</p>',
              { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
            );
          }
          if (hit.redirected) {
            return new Response(hit.body, {
              status: hit.status,
              statusText: hit.statusText,
              headers: hit.headers,
            });
          }
          return hit;
        })
    );
    return;
  }

  // Actius amb hash de /assets/*: cache-first
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Resta (manifest, icones, models, etc.): cache-first amb xarxa de reserva
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
`;
}
