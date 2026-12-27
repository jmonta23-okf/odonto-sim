/**
 * panicRgpd.test.ts
 * Proves del botó «Pànic RGPD»: neteja de debò d'IndexedDB, localStorage,
 * sessionStorage i Cache Storage (amb mocks, sense navegador).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { executePanicRgpd, APP_INDEXEDDB_NAMES } from '../panicRgpd';

function makeStorage(): Storage {
  const map = new Map<string, string>();
  const storage = {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
  };
  return storage as unknown as Storage;
}

function makeIndexedDBMock(extraDatabases: string[] = []) {
  const deleted: string[] = [];
  const idb = {
    deleteDatabase: (name: string) => {
      deleted.push(name);
      const req: { onsuccess?: () => void; onerror?: () => void; onblocked?: () => void } = {};
      // Simula la finalització asíncrona de la petició
      queueMicrotask(() => req.onsuccess?.());
      return req;
    },
    databases: async () => extraDatabases.map((name) => ({ name })),
  };
  return { idb, deleted };
}

function makeCachesMock(initialKeys: string[]) {
  const keys = [...initialKeys];
  const cacheApi = {
    keys: vi.fn(async () => [...keys]),
    delete: vi.fn(async (k: string) => {
      const i = keys.indexOf(k);
      if (i >= 0) keys.splice(i, 1);
      return i >= 0;
    }),
  };
  return { cacheApi, keys };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('executePanicRgpd', () => {
  it('esborra les bases de dades IndexedDB de l\'app (inclosa la de nom antic)', async () => {
    const { idb, deleted } = makeIndexedDBMock(['OdontoSimDB', 'AltresApp', 'OdontoSimExtra']);
    vi.stubGlobal('indexedDB', idb);

    const result = await executePanicRgpd();

    // Les conegudes + les que reporta el navegador amb prefix OdontoSim
    expect(deleted).toEqual(
      expect.arrayContaining([
        'OdontoSimDB',
        'AntigravityDentalSimulator',
        'OdontoSimTeacherDB',
        'OdontoSimExtra',
      ])
    );
    // No es toca cap BD aliena a l'aplicació
    expect(deleted).not.toContain('AltresApp');
    expect(result.databases.every((d) => d.deleted)).toBe(true);
  });

  it('buida localStorage i sessionStorage (inclosa la sessió docent)', async () => {
    const { idb } = makeIndexedDBMock();
    const local = makeStorage();
    const session = makeStorage();
    local.setItem('odontosim_student_name', 'HBD01');
    local.setItem('odontosim_session_exports', '[]');
    session.setItem('odontosim_teacher_session', '{"role":"docent"}');
    vi.stubGlobal('indexedDB', idb);
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);

    const result = await executePanicRgpd();

    expect(result.localStorageCleared).toBe(true);
    expect(result.sessionStorageCleared).toBe(true);
    expect(local.length).toBe(0);
    expect(session.length).toBe(0);
    expect(local.getItem('odontosim_student_name')).toBeNull();
    expect(session.getItem('odontosim_teacher_session')).toBeNull();
  });

  it('esborra totes les Cache Storage del navegador', async () => {
    const { idb } = makeIndexedDBMock();
    const { cacheApi, keys } = makeCachesMock(['precache-v1', 'runtime-images']);
    vi.stubGlobal('indexedDB', idb);
    vi.stubGlobal('caches', cacheApi);

    const result = await executePanicRgpd();

    expect(cacheApi.keys).toHaveBeenCalled();
    expect(cacheApi.delete).toHaveBeenCalledWith('precache-v1');
    expect(cacheApi.delete).toHaveBeenCalledWith('runtime-images');
    expect(result.cachesDeleted).toBe(2);
    expect(keys).toEqual([]);
  });

  it('no falla si no existeix caches (entorn sense PWA / Node)', async () => {
    const { idb } = makeIndexedDBMock();
    vi.stubGlobal('indexedDB', idb);
    // sense caches

    const result = await executePanicRgpd();
    expect(result.cachesDeleted).toBe(0);
    expect(result.databases.length).toBeGreaterThanOrEqual(APP_INDEXEDDB_NAMES.length);
  });

  it('no falla si no hi ha indexedDB (entorn mínim)', async () => {
    // Sense indexedDB: retorna les BD conegudes marcades com a no esborrades
    // i no llança cap excepció.
    const result = await executePanicRgpd();
    expect(result.databases.map((d) => d.name)).toEqual([...APP_INDEXEDDB_NAMES]);
    expect(typeof result.localStorageCleared).toBe('boolean');
    expect(typeof result.sessionStorageCleared).toBe('boolean');
    expect(result.cachesDeleted).toBe(0);
  });
});
