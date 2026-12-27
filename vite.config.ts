import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

/**
 * Plugin propi de PWA (mateix patró que FARMA-SIM): després del build genera
 * `dist/sw.js` amb la llista REAL de fitxers del bundle i una versió de caché
 * derivada del contingut (sha256 truncat). Així no calen noms hash-ejats a mà
 * i cada build invalida les cachés antigues (`odonto-sim-*`).
 *
 * Estratègies:
 *   - navegació SPA → network-first amb fallback `/index.html`
 *   - `/assets/*` → cache-first
 *   - resta same-origin → network-first amb còpia local
 *   - `activate` neteja les cachés `odonto-sim-*` antigues
 *   - missatge `SKIP_WAITING` per activar la versió nova a l'instant
 */
function odontoSimServiceWorker(): Plugin {
  let outDir = resolve(process.cwd(), 'dist');
  let log = false;

  const swTemplate = (version: string, precache: string[]) => `/* ODONTO-SIM · Service Worker generat pel build (v${version}) */
const VERSION = '${version}';
const CACHE_NAME = 'odonto-sim-' + VERSION;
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
            .filter((key) => key.startsWith('odonto-sim-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isCacheFirst(url) {
  return url.pathname.startsWith('/assets/');
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put('/index.html', response.clone());
    }
    return response;
  } catch (error) {
    const cached = await cache.match('/index.html');
    if (cached) return cached;
    return new Response(
      '<!doctype html><meta charset="utf-8"><title>ODONTO-SIM</title><p>Sense connexió i sense còpia local disponible.</p>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function networkFirstAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (isCacheFirst(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(networkFirstAsset(request));
});
`;

  return {
    name: 'odonto-sim-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      log = config.logLevel !== 'silent';
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const entry of readdirSync(dir)) {
          const full = join(dir, entry);
          if (statSync(full).isDirectory()) walk(full);
          else files.push(relative(outDir, full).split(sep).join('/'));
        }
      };
      walk(outDir);

      const precache = files
        // fora el propi sw.js i fitxers ocults (.DS_Store, etc.)
        .filter((f) => f !== 'sw.js' && !f.split('/').some((part) => part.startsWith('.')))
        .sort()
        .map((f) => `/${f}`);

      const hash = createHash('sha256');
      for (const f of precache) {
        hash.update(f);
        hash.update(readFileSync(join(outDir, f.slice(1))));
      }
      const version = hash.digest('hex').slice(0, 12);

      writeFileSync(join(outDir, 'sw.js'), swTemplate(version, precache), 'utf-8');
      if (log) {
        const kb = (
          precache.reduce((sum, f) => sum + statSync(join(outDir, f.slice(1))).size, 0) / 1024
        ).toFixed(0);
        console.log(
          `\n  sw.js generat · versió ${version} · ${precache.length} fitxers precachejats (${kb} kB)`
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    // PWA pròpia: service worker generat al build (offline real sobre dist/)
    odontoSimServiceWorker(),
  ],
  // '/' és obligatori per a BrowserRouter amb rutes com /teacher/* i
  // /debriefing/:id a Cloudflare Pages (les rutes no són fitxers reals).
  base: '/',
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.hdr'],
  server: {
    port: 5174,
    strictPort: false, // Si 5174 està ocupat, prova automàticament 5175, 5176...
    open: true,
    host: true, // Permet accés des de altres dispositius de la xarxa local
  },
  build: {
    target: 'esnext',
    sourcemap: false, // No publicar els .map a producció (~5 MB menys)
    outDir: 'dist',
    assetsDir: 'assets',
    // Genera un sol fitxer CSS per simplificar la distribució
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        manualChunks: {
          // Separa les llibreries 3D per millorar el temps de càrrega
          three: ['three'],
          react: ['react', 'react-dom', 'react-router-dom'],
          vendor: ['zustand', 'dexie', 'i18next'],
        },
      },
    },
  },
});
