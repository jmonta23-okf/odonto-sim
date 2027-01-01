import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { buildServiceWorkerSource } from './src/shared/utils/swSource';

/** Prefix de les cachés del Service Worker (mai s'esborren amb el Pànic RGPD) */
const CACHE_PREFIX = 'odonto-sim-';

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

      // Fitxers d'infraestructura de Cloudflare Pages que NO es serveixen per HTTP
      // (un 404 a cache.addAll() invalidaria tot el precache)
      const infraFiles = new Set(['sw.js', '_headers', '_redirects', 'wrangler.json', '.assetsignore']);
      const precache = files
        // fora el propi sw.js, la configuració de Cloudflare i fitxers ocults (.DS_Store, etc.)
        .filter(
          (f) =>
            !infraFiles.has(f) &&
            !infraFiles.has(f.split('/')[f.split('/').length - 1]) &&
            !f.split('/').some((part) => part.startsWith('.'))
        )
        .sort()
        // Cloudflare Pages redirigeix /index.html → /: es precacheja '/' (mai /index.html)
        .map((f) => (f === 'index.html' ? '/' : `/${f}`));

      const hash = createHash('sha256');
      for (const f of precache) {
        hash.update(f);
        hash.update(readFileSync(join(outDir, f === '/' ? 'index.html' : f.slice(1))));
      }
      const version = hash.digest('hex').slice(0, 12);

      writeFileSync(
        join(outDir, 'sw.js'),
        buildServiceWorkerSource({ cachePrefix: CACHE_PREFIX, version, precache }),
        'utf-8'
      );
      if (log) {
        const kb = (
          precache.reduce(
            (sum, f) => sum + statSync(join(outDir, f === '/' ? 'index.html' : f.slice(1))).size,
            0
          ) / 1024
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
          // jsPDF només cal en exportar el debriefing: chunk propi (>500 kB)
          // perquè no penalitzi la càrrega inicial de la PWA.
          'vendor-pdf': ['jspdf'],
        },
      },
    },
  },
});
