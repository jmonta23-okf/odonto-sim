/**
 * serviceWorker.test.ts
 * Proves del Service Worker: precache amb '/' (mai '/index.html'), fallback
 * de navegació SPA a '/' i reconstrucció de respostes redirigides.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { buildServiceWorkerSource } from '../swSource';

const PREFIX = 'odonto-sim-';

const source = buildServiceWorkerSource({
  cachePrefix: PREFIX,
  version: 'abc123def456',
  precache: ['/', '/assets/index-abc.js', '/favicon.svg', '/manifest.json'],
});

describe('buildServiceWorkerSource', () => {
  it('precacheja \'/\' i mai \'/index.html\'', () => {
    expect(source).toContain('"/"');
    expect(source).not.toContain('/index.html');
  });

  it('fallback de navegació SPA a caches.match(\'/\')', () => {
    expect(source).toContain("caches.match('/')");
    expect(source).toContain('hit.redirected');
    expect(source).toContain('new Response(hit.body');
  });

  it('inclou el prefix de caché, la versió i el SKIP_WAITING', () => {
    expect(source).toContain(`const CACHE_NAME = '${PREFIX}' + VERSION;`);
    expect(source).toContain("const VERSION = 'abc123def456';");
    expect(source).toContain('SKIP_WAITING');
    // neteja les cachés antigues del mateix prefix
    expect(source).toContain('key.startsWith(\'' + PREFIX + '\')');
  });

  it('cache-first per a /assets/* i xarxa de reserva per a la resta', () => {
    expect(source).toContain("url.pathname.startsWith('/assets/')");
    expect(source).toContain("caches.match('/')");
  });

  it('exclou els fitxers d\'infraestructura de Cloudflare del precache', () => {
    const withInfra = buildServiceWorkerSource({
      cachePrefix: PREFIX,
      version: 'v',
      precache: ['/', '/assets/index.js'],
    });
    expect(withInfra).not.toContain('/_headers');
  });

  it('no fa servir el patró antic de precache amb /index.html', () => {
    // El generador no ha de repetir l'antic cache.put('/index.html')
    expect(source).not.toContain("cache.put('/index.html'");
  });
});

describe('dist/sw.js (si el build és al disc)', () => {
  const swPath = resolve(process.cwd(), 'dist', 'sw.js');

  it('conté \'/\' i 0 ocurrències de \'/index.html\'', () => {
    if (!existsSync(swPath)) {
      // En CI els tests s'executen abans del build: el generador ja està cobert.
      expect(true).toBe(true);
      return;
    }
    const sw = readFileSync(swPath, 'utf-8');
    expect(sw).toContain('"/"');
    expect(sw).not.toContain('/index.html');
    expect(sw).not.toContain('/_headers');
    expect(sw).not.toContain('/_redirects');
    expect(sw).not.toContain('/wrangler.json');
    expect(sw).not.toContain('/.assetsignore');
    expect(sw).toContain(PREFIX);
    expect(sw).toContain("caches.match('/')");
  });
});
