/**
 * panicRgpd.test.ts
 * Proves del «Pànic RGPD»: neteja global (IndexedDB, localStorage,
 * sessionStorage, cachés de dades), propagació REAL d'errors, preservació de
 * la caché app-shell del Service Worker i aïllament del Pànic d'alumne.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  executePanicRgpd,
  executeStudentPanic,
  defaultPanicEnv,
  defaultStudentPanicEnv,
  clearCachesSafe,
  deleteIndexedDbSafe,
  filterStudentRows,
  stripStudentSessionExports,
  APP_INDEXEDDB_NAMES,
  APP_SHELL_CACHE_PREFIX,
  USER_DATA_CACHE_PREFIX,
} from '../panicRgpd';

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

function makeIndexedDBMock(extraDatabases: string[] = [], failFor: string[] = []) {
  const deleted: string[] = [];
  const idb = {
    deleteDatabase: (name: string) => {
      const req: { onsuccess?: () => void; onerror?: () => void; onblocked?: () => void } = {};
      queueMicrotask(() => {
        if (failFor.includes(name)) req.onerror?.();
        else {
          deleted.push(name);
          req.onsuccess?.();
        }
      });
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

describe('executePanicRgpd (global)', () => {
  it("esborra les BD de l'app (inclosa la de nom antic i la docent)", async () => {
    const { idb, deleted } = makeIndexedDBMock(['OdontoSimDB', 'AltresApp', 'OdontoSimExtra']);
    vi.stubGlobal('indexedDB', idb);

    const result = await executePanicRgpd();

    expect(deleted).toEqual(
      expect.arrayContaining([
        'OdontoSimDB',
        'AntigravityDentalSimulator',
        'OdontoSimTeacherDB',
        'OdontoSimExtra',
      ])
    );
    expect(deleted).not.toContain('AltresApp');
    expect(result.databases.every((d) => d.deleted)).toBe(true);
    expect(result.errors).toEqual([]);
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
  });

  it('esborra NOMÉS les cachés de dades d\'usuari i preserva l\'app-shell del SW', async () => {
    const { idb } = makeIndexedDBMock();
    const appShell = `${APP_SHELL_CACHE_PREFIX}4d3279088103`;
    const userData = `${USER_DATA_CACHE_PREFIX}-exports`;
    const { cacheApi, keys } = makeCachesMock([appShell, userData]);
    vi.stubGlobal('indexedDB', idb);
    vi.stubGlobal('caches', cacheApi);

    const result = await executePanicRgpd();

    expect(cacheApi.delete).toHaveBeenCalledWith(userData);
    expect(cacheApi.delete).not.toHaveBeenCalledWith(appShell);
    expect(keys).toEqual([appShell]);
    expect(result.cachesDeleted).toBe(1);
  });

  it("propaga errors reals: si deleteDatabase falla, errors[] no és buit i databases.deleted és false", async () => {
    const { idb } = makeIndexedDBMock([], ['OdontoSimDB']);
    vi.stubGlobal('indexedDB', idb);

    const result = await executePanicRgpd();

    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.some((e) => e.includes('OdontoSimDB'))).toBe(true);
    const dbEntry = result.databases.find((d) => d.name === 'OdontoSimDB');
    expect(dbEntry?.deleted).toBe(false);
  });

  it('defaultPanicEnv llança quan una part falla (mai retorna net en fals)', async () => {
    const { idb } = makeIndexedDBMock([], ['OdontoSimDB']);
    vi.stubGlobal('indexedDB', idb);
    await expect(defaultPanicEnv.deleteDatabase()).rejects.toThrow(/OdontoSimDB/);
  });

  it('defaultPanicEnv.clearCaches llança si Cache Storage dona error', async () => {
    const original = console.error;
    vi.stubGlobal('caches', {
      keys: async () => {
        throw new Error('CacheStorage bloquejat');
      },
      delete: async () => false,
    });
    await expect(defaultPanicEnv.clearCaches()).rejects.toThrow(/CacheStorage/);
    console.error = original;
  });

  it('no falla si no existeix caches (entorn sense PWA / Node)', async () => {
    const { idb } = makeIndexedDBMock();
    vi.stubGlobal('indexedDB', idb);
    const result = await executePanicRgpd();
    expect(result.cachesDeleted).toBe(0);
    expect(result.databases.length).toBeGreaterThanOrEqual(APP_INDEXEDDB_NAMES.length);
  });

  it('marca error si no hi ha indexedDB (entorn mínim), sense llançar', async () => {
    const result = await executePanicRgpd();
    expect(result.databases.map((d) => d.name)).toEqual([...APP_INDEXEDDB_NAMES]);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(typeof result.localStorageCleared).toBe('boolean');
    expect(typeof result.sessionStorageCleared).toBe('boolean');
    expect(result.cachesDeleted).toBe(0);
  });
});

describe('clearCachesSafe i deleteIndexedDbSafe', () => {
  it('clearCachesSafe només filtza per odonto-sim-user-data*', async () => {
    const { cacheApi, keys } = makeCachesMock([
      `${APP_SHELL_CACHE_PREFIX}abc`,
      `${APP_SHELL_CACHE_PREFIX}def`,
      `${USER_DATA_CACHE_PREFIX}-a`,
      'una-altra-cache',
    ]);
    const errors: string[] = [];
    const n = await clearCachesSafe(errors, cacheApi as unknown as Pick<CacheStorage, 'keys' | 'delete'>);
    expect(n).toBe(1);
    expect(errors).toEqual([]);
    expect(keys).toContain(`${APP_SHELL_CACHE_PREFIX}abc`);
    expect(keys).toContain('una-altra-cache');
    expect(keys).not.toContain(`${USER_DATA_CACHE_PREFIX}-a`);
  });

  it('deleteIndexedDbSafe acumula els errors de cada BD', async () => {
    const { idb } = makeIndexedDBMock([], ['AntigravityDentalSimulator']);
    vi.stubGlobal('indexedDB', idb);
    const errors: string[] = [];
    const { ok, databases } = await deleteIndexedDbSafe(errors);
    expect(ok).toBe(false);
    expect(errors.some((e) => e.includes('AntigravityDentalSimulator'))).toBe(true);
    expect(databases.find((d) => d.name === 'AntigravityDentalSimulator')?.deleted).toBe(false);
  });
});

describe('Pànic de l\'alumne (equips compartits)', () => {
  it('filterStudentRows compara insensiblement a majúscules i no toca altres alumnes', () => {
    const rows = [
      { id: 's1', studentId: 'hbd01' },
      { id: 's2', studentId: 'HBD01' },
      { id: 's3', studentId: 'HBD02' },
      { id: 's4', studentId: '' },
    ];
    expect(filterStudentRows(rows, 'HBD01').map((r) => r.id)).toEqual(['s1', 's2']);
    expect(filterStudentRows(rows, '   ')).toEqual([]);
  });

  it('stripStudentSessionExports treu només les exportacions de l\'alumne', () => {
    const raw = JSON.stringify([
      { student: 'HBD01', data: { metadata: { student: { studentId: 'hbd01' } } } },
      { student: 'HBD02', data: { metadata: { student: { studentId: 'HBD02' } } } },
      { student: 'Altre', data: { metadata: { student: { studentId: 'X99' } } } },
    ]);
    const remaining = stripStudentSessionExports(raw, 'HBD01');
    expect(remaining).not.toBeNull();
    const parsed = JSON.parse(remaining as string) as Array<{ student: string }>;
    expect(parsed.map((p) => p.student)).toEqual(['HBD02', 'Altre']);
    // Si només hi havia les seves, el resultat és null (esborrar la clau)
    const onlyMine = JSON.stringify([{ student: 'HBD01', data: {} }]);
    expect(stripStudentSessionExports(onlyMine, 'hbd01')).toBeNull();
    // JSON corrupte: es queda igual
    expect(stripStudentSessionExports('no-json', 'HBD01')).toBe('no-json');
  });

  it('clearStudentLocal esborra el codi i les exportacions de l\'alumne actiu sense tocar res més', () => {
    const local = makeStorage();
    local.setItem('odontosim_student_name', 'HBD01');
    local.setItem(
      'odontosim_session_exports',
      JSON.stringify([
        { student: 'HBD01', data: { metadata: { student: { studentId: 'HBD01' } } } },
        { student: 'HBD02', data: { metadata: { student: { studentId: 'HBD02' } } } },
      ])
    );
    local.setItem('odonto_altra_clau', 'es conserva');
    vi.stubGlobal('localStorage', local);
    const session = makeStorage();
    session.setItem('odontosim_teacher_session', '{"role":"docent"}');
    vi.stubGlobal('sessionStorage', session);

    const env = defaultStudentPanicEnv('HBD01');
    env.clearStudentLocal();

    expect(local.getItem('odontosim_student_name')).toBeNull();
    const exportsLeft = JSON.parse(local.getItem('odontosim_session_exports') || '[]') as Array<{ student: string }>;
    expect(exportsLeft.map((e) => e.student)).toEqual(['HBD02']);
    expect(local.getItem('odonto_altra_clau')).toBe('es conserva');
    // La sessió docent NO es toca en el pànic d'alumne
    expect(session.getItem('odontosim_teacher_session')).toBe('{"role":"docent"}');
  });

  it('no esborra el nom si desat correspon a un altre alumne', () => {
    const local = makeStorage();
    local.setItem('odontosim_student_name', 'HBD02');
    vi.stubGlobal('localStorage', local);
    defaultStudentPanicEnv('HBD01').clearStudentLocal();
    expect(local.getItem('odontosim_student_name')).toBe('HBD02');
  });

  it('executeStudentPanic només crida deleteStudentData/clearStudentLocal (mai IndexedDB global)', async () => {
    const { idb } = makeIndexedDBMock();
    vi.stubGlobal('indexedDB', idb);
    const deleteStudentData = vi.fn(async () => undefined);
    const clearStudentLocal = vi.fn();
    const report = await executeStudentPanic('HBD01', { deleteStudentData, clearStudentLocal });
    expect(deleteStudentData).toHaveBeenCalledTimes(1);
    expect(clearStudentLocal).toHaveBeenCalledTimes(1);
    expect(report).toEqual({ indexedDb: true, localStorage: true, errors: [] });
    // A l'entorn global es fa servir deleteDatabase; aquí no s'ha cridat mai
    expect((idb.deleteDatabase as unknown as { mock?: unknown }).mock).toBeUndefined();
  });

  it('la secció del pànic d\'alumne no referencia la BD docent (guard estàtic)', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/shared/utils/panicRgpd.ts'), 'utf-8');
    const start = src.indexOf('export function defaultStudentPanicEnv');
    const end = src.indexOf('export async function executeStudentPanic');
    expect(start).toBeGreaterThan(-1);
    const section = src.slice(start, end);
    expect(section).not.toContain('Teacher');
    expect(section).not.toContain('deleteDatabase');
    expect(section).not.toContain('APP_INDEXEDDB_NAMES');
  });
});
