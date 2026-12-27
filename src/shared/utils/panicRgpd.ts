/**
 * panicRgpd.ts
 * Neteja completa de les dades locals de l'ODONTO-SIM («Pànic RGPD»).
 *
 * Esborra: bases de dades IndexedDB de l'aplicació, localStorage,
 * sessionStorage i la Cache Storage del navegador (service worker / PWA).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

/** Bases de dades IndexedDB que l'aplicació pot haver creat mai. */
export const APP_INDEXEDDB_NAMES = [
  'OdontoSimDB',
  'AntigravityDentalSimulator', // nom antic de la BD de l'alumne (versions prèvies)
  'OdontoSimTeacherDB',
] as const;

export interface PanicRgpdResult {
  databases: { name: string; deleted: boolean }[];
  localStorageCleared: boolean;
  sessionStorageCleared: boolean;
  cachesDeleted: number;
}

type MaybeIndexedDB = {
  deleteDatabase?: (name: string) => IDBOpenDBRequest | undefined;
  databases?: () => Promise<{ name?: string }[]>;
};

function getIndexedDB(): MaybeIndexedDB | undefined {
  const idb = (globalThis as unknown as { indexedDB?: MaybeIndexedDB }).indexedDB;
  return idb && typeof idb.deleteDatabase === 'function' ? idb : undefined;
}

function getStorage(kind: 'localStorage' | 'sessionStorage'): Storage | undefined {
  const s = (globalThis as unknown as Record<string, Storage | undefined>)[kind];
  if (!s) return undefined;
  // Comprovació mínima de l'API Storage
  return typeof s.getItem === 'function' && typeof s.removeItem === 'function' ? s : undefined;
}

function getCaches(): { keys: () => Promise<string[]>; delete: (k: string) => Promise<boolean> } | undefined {
  const c = (globalThis as unknown as {
    caches?: { keys: () => Promise<string[]>; delete: (k: string) => Promise<boolean> };
  }).caches;
  return c && typeof c.keys === 'function' && typeof c.delete === 'function' ? c : undefined;
}

/** Llista de noms de BD a esborrar: les conegudes + les que reporti el navegador. */
export async function listAppDatabaseNames(): Promise<string[]> {
  const names = new Set<string>(APP_INDEXEDDB_NAMES);
  const idb = getIndexedDB();
  if (idb?.databases) {
    try {
      const list = await idb.databases();
      for (const db of list) {
        const n = db?.name;
        if (n && (/^OdontoSim/i.test(n) || /^Antigravity/i.test(n))) {
          names.add(n);
        }
      }
    } catch {
      // Alguns navegadors (privadesa) no permeten enumerar: continuem amb les conegudes
    }
  }
  return [...names];
}

function deleteDatabase(name: string): Promise<boolean> {
  return new Promise((resolve) => {
    const idb = getIndexedDB();
    if (!idb || typeof idb.deleteDatabase !== 'function') {
      resolve(true);
      return;
    }
    try {
      const req = idb.deleteDatabase(name);
      if (!req) {
        resolve(true);
        return;
      }
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      req.onsuccess = () => finish(true);
      req.onerror = () => finish(false);
      req.onblocked = () => finish(false);
    } catch {
      resolve(false);
    }
  });
}

function clearStorage(storage: Storage | undefined): boolean {
  if (!storage) return false;
  try {
    storage.clear();
    return true;
  } catch {
    // Fallback: eliminar claus de l'aplicació una a una
    try {
      const keys: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key?.(i);
        if (k) keys.push(k);
      }
      keys
        .filter((k) => /^odontosim/i.test(k))
        .forEach((k) => storage.removeItem(k));
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Executa la neteja completa de dades locals (botó «Pànic RGPD»).
 * No llança mai excepcions: retorna el resultat de cada operació.
 */
export async function executePanicRgpd(): Promise<PanicRgpdResult> {
  const names = await listAppDatabaseNames();
  const databases: PanicRgpdResult['databases'] = [];
  for (const name of names) {
    const deleted = await deleteDatabase(name);
    databases.push({ name, deleted });
  }

  const localStorageCleared = clearStorage(getStorage('localStorage'));
  const sessionStorageCleared = clearStorage(getStorage('sessionStorage'));

  let cachesDeleted = 0;
  const cacheStorage = getCaches();
  if (cacheStorage) {
    try {
      const keys = await cacheStorage.keys();
      for (const key of keys) {
            const ok = await cacheStorage.delete(key);
        if (ok) cachesDeleted++;
      }
    } catch {
      // Cache Storage no disponible o bloquejat
    }
  }

  return { databases, localStorageCleared, sessionStorageCleared, cachesDeleted };
}
