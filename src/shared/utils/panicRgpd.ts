/**
 * panicRgpd.ts
 * «Pànic RGPD» de l'ODONTO-SIM: neteja de dades locals en dos àmbits.
 *
 *  1) GLOBAL (`executePanicRgpd`) — botó dins el Taulell Docent (protegit pel
 *     PIN). Esborra les bases IndexedDB de l'app (OdontoSimDB, la de nom antic
 *     i OdontoSimTeacherDB), localStorage, sessionStorage i només les cachés de
 *     dades d'usuari (`odonto-sim-user-data*`).
 *  2) D'ALUMNE (`executeStudentPanic(studentId)`) — botó del Dashboard per a
 *     equips compartits. Esborra NOMÉS les files d'aquest alumne
 *     (`analytics`/`progress`, cerca insensible a majúscules), el seu
 *     `odontosim_student_name` i les seves exportacions locals. MAI no toca
 *     OdontoSimTeacherDB, ni les dades d'altres alumnes.
 *
 * En tots dos casos es PRESERVA la caché app-shell del Service Worker
 * (`odonto-sim-<hash>`), perquè l'aplicació continua funcionant 100 % offline
 * després del Pànic RGPD.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { db } from '@/data/database';

/** Bases de dades IndexedDB que l'aplicació pot haver creat mai. */
export const APP_INDEXEDDB_NAMES = [
  'OdontoSimDB',
  'AntigravityDentalSimulator', // nom antic de la BD de l'alumne (versions prèvies)
  'OdontoSimTeacherDB',
] as const;

/** Prefix de les cachés de l'app-shell del Service Worker (NO s'esborren mai). */
export const APP_SHELL_CACHE_PREFIX = 'odonto-sim-';
/** Prefix reservat a cachés de dades d'usuari (aquestes sí s'esborren). */
export const USER_DATA_CACHE_PREFIX = 'odonto-sim-user-data';

/** Claus de localStorage de l'aplicació */
const STUDENT_NAME_KEY = 'odontosim_student_name';
const SESSION_EXPORTS_KEY = 'odontosim_session_exports';

export interface PanicEnv {
  deleteDatabase: () => Promise<void>;
  clearLocalStorage: () => void;
  clearSessionStorage: () => void;
  clearCaches: () => Promise<number>;
}

export interface PanicRgpdResult {
  databases: { name: string; deleted: boolean }[];
  localStorageCleared: boolean;
  sessionStorageCleared: boolean;
  cachesDeleted: number;
  errors: string[];
}

export interface StudentPanicEnv {
  deleteStudentData: () => Promise<void>;
  clearStudentLocal: () => void;
}

export interface StudentPanicReport {
  indexedDb: boolean;
  localStorage: boolean;
  errors: string[];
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
      for (const dbInfo of list) {
        const n = dbInfo?.name;
        if (n && (/^OdontoSim/i.test(n) || /^Antigravity/i.test(n))) names.add(n);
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
      // Sense IndexedDB no s'ha pogut esborrar res: no ho podem reportar com a èxit
      resolve(false);
      return;
    }
    try {
      const req = idb.deleteDatabase(name);
      if (!req) {
        resolve(false);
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

/**
 * Esborra les BD de l'aplicació. Propaga els errors a l'array `errors` i
 * retorna si l'operació ha estat completament neta (`ok`).
 */
export async function deleteIndexedDbSafe(
  errors: string[] = []
): Promise<{ ok: boolean; databases: { name: string; deleted: boolean }[] }> {
  const names = await listAppDatabaseNames();
  const databases: { name: string; deleted: boolean }[] = [];
  let ok = true;
  for (const name of names) {
    let deleted = false;
    try {
      deleted = await deleteDatabase(name);
    } catch (e) {
      errors.push(`IndexedDB (${name}): ${(e as Error).message}`);
    }
    if (!deleted) {
      ok = false;
      errors.push(`IndexedDB (${name}): no s'ha pogut esborrar`);
    }
    databases.push({ name, deleted });
  }
  if (names.length === 0) ok = false;
  return { ok, databases };
}

/**
 * Esborra NOMÉS les cachés de dades d'usuari (`odonto-sim-user-data*`).
 * Mai no esborra les cachés de l'app-shell del Service Worker
 * (`odonto-sim-<hash>`), de manera que l'aplicació continua funcionant
 * offline després del pànic. Retorna quantes cachés ha esborrat.
 */
export async function clearCachesSafe(
  errors: string[] = [],
  cacheStorage: Pick<CacheStorage, 'keys' | 'delete'> | undefined = getCaches() as
    | Pick<CacheStorage, 'keys' | 'delete'>
    | undefined
): Promise<number> {
  if (!cacheStorage) return 0;
  try {
    const keys = await cacheStorage.keys();
    const userDataKeys = keys.filter((key) => key.startsWith(USER_DATA_CACHE_PREFIX));
    for (const key of userDataKeys) {
      await cacheStorage.delete(key);
    }
    return userDataKeys.length;
  } catch (e) {
    errors.push(`Caches: ${(e as Error).message}`);
    return 0;
  }
}

/**
 * Entorn real del navegador. Propaga l'array `errors` de `deleteIndexedDbSafe`
 * i `clearCachesSafe` i llança si alguna part falla, perquè `executePanicRgpd()`
 * no retorni mai falsament un resultat net.
 */
export const defaultPanicEnv: PanicEnv = {
  deleteDatabase: async () => {
    const errors: string[] = [];
    const { ok } = await deleteIndexedDbSafe(errors);
    if (!ok || errors.length > 0) {
      throw new Error(errors.join(' · ') || "No s'ha pogut esborrar IndexedDB.");
    }
  },
  clearLocalStorage: () => {
    globalThis.localStorage?.clear();
  },
  clearSessionStorage: () => {
    globalThis.sessionStorage?.clear();
  },
  clearCaches: async () => {
    const errors: string[] = [];
    const deleted = await clearCachesSafe(errors);
    if (errors.length > 0) {
      throw new Error(errors.join(' · '));
    }
    return deleted;
  },
};

/**
 * Executa l'esborrat GLOBAL (botó del Taulell Docent). Sense arguments usa el
 * navegador; amb `env` es pot injectar un entorn fals (tests).
 */
export async function executePanicRgpd(env: PanicEnv = defaultPanicEnv): Promise<PanicRgpdResult> {
  const errors: string[] = [];
  const result: PanicRgpdResult = {
    databases: [],
    localStorageCleared: false,
    sessionStorageCleared: false,
    cachesDeleted: 0,
    errors,
  };

  try {
    await env.deleteDatabase();
    const names = await listAppDatabaseNames();
    result.databases = names.map((name) => ({ name, deleted: true }));
  } catch (e) {
    errors.push(`IndexedDB: ${(e as Error).message}`);
    const names = await listAppDatabaseNames();
    result.databases = names.map((name) => ({ name, deleted: false }));
  }

  try {
    env.clearLocalStorage();
    result.localStorageCleared = true;
  } catch (e) {
    errors.push(`localStorage: ${(e as Error).message}`);
  }

  try {
    env.clearSessionStorage();
    result.sessionStorageCleared = true;
  } catch (e) {
    errors.push(`sessionStorage: ${(e as Error).message}`);
  }

  try {
    result.cachesDeleted = await env.clearCaches();
  } catch (e) {
    errors.push(`caches: ${(e as Error).message}`);
  }

  return result;
}

// ─── Pànic de l'alumne actiu (equips compartits) ────────────────────────────

function normalizeId(id: string): string {
  return id.trim().toUpperCase();
}

/** Files d'una taula que pertanyen a l'alumne indicat (insensible a majúscules). */
export function filterStudentRows<T extends { studentId?: unknown }>(rows: T[], studentId: string): T[] {
  const id = normalizeId(studentId);
  if (!id) return [];
  return rows.filter((row) => normalizeId(String(row?.studentId ?? '')) === id);
}

/**
 * Torna el JSON d'exportacions locals sense les de l'alumne indicat, o `null`
 * si no en queda cap. Mai no esborra les exportacions d'altres alumnes.
 */
export function stripStudentSessionExports(raw: string, studentId: string): string | null {
  const id = normalizeId(studentId);
  if (!id) return raw;
  try {
    const parsed = JSON.parse(raw) as Array<{
      student?: string;
      data?: { metadata?: { student?: { studentId?: string; name?: string } } };
    }>;
    if (!Array.isArray(parsed)) return raw;
    const kept = parsed.filter((item) => {
      const studentIdInItem = normalizeId(String(item?.data?.metadata?.student?.studentId ?? ''));
      const studentNameInItem = normalizeId(String(item?.student ?? ''));
      return studentIdInItem !== id && studentNameInItem !== id;
    });
    if (kept.length === parsed.length) return raw;
    if (kept.length === 0) return null;
    return JSON.stringify(kept);
  } catch {
    // JSON corrupte: es deixa com està (no és d'aquest alumne amb certesa)
    return raw;
  }
}

/**
 * Entorn real del Pànic de l'alumne: esborra NOMÉS les dades de l'alumne
 * actiu. NO toca OdontoSimTeacherDB, ni les dades d'altres alumnes, ni la
 * caché offline de l'app (app-shell del Service Worker).
 */
export function defaultStudentPanicEnv(studentId: string): StudentPanicEnv {
  const id = normalizeId(studentId);
  return {
    deleteStudentData: async () => {
      if (!id) return;
      // Cerca insensible a majúscules a les dues taules de l'alumne
      const analyticsRows = filterStudentRows(await db.analytics.toArray(), id);
      if (analyticsRows.length > 0) {
        await db.analytics.bulkDelete(analyticsRows.map((row) => row.id));
      }

      const progressRows = filterStudentRows(
        (await db.progress.toArray()) as Array<{ studentId?: string }>,
        id
      );
      if (progressRows.length > 0) {
        await db.progress.bulkDelete(progressRows.map((row) => String(row.studentId ?? '')));
      }
    },
    clearStudentLocal: () => {
      const ls = getStorage('localStorage');
      if (!ls) return;
      // Només el nom d'alumne actiu si correspon a aquest alumne
      const stored = ls.getItem(STUDENT_NAME_KEY);
      if (stored && normalizeId(stored) === id) {
        ls.removeItem(STUDENT_NAME_KEY);
      }
      // Exportacions locals: fora les d'aquest alumne (les d'altres es conserven)
      const raw = ls.getItem(SESSION_EXPORTS_KEY);
      if (raw) {
        const remaining = stripStudentSessionExports(raw, id);
        if (remaining === null) ls.removeItem(SESSION_EXPORTS_KEY);
        else if (remaining !== raw) ls.setItem(SESSION_EXPORTS_KEY, remaining);
      }
    },
  };
}

/** Executa el Pànic de l'alumne actiu (idempotent i tolerant a errors). */
export async function executeStudentPanic(
  studentId: string,
  env: StudentPanicEnv = defaultStudentPanicEnv(studentId)
): Promise<StudentPanicReport> {
  const errors: string[] = [];
  const report: StudentPanicReport = { indexedDb: false, localStorage: false, errors };
  try {
    await env.deleteStudentData();
    report.indexedDb = true;
  } catch (e) {
    errors.push(`IndexedDB (alumne): ${(e as Error).message}`);
  }
  try {
    env.clearStudentLocal();
    report.localStorage = true;
  } catch (e) {
    errors.push(`localStorage (alumne): ${(e as Error).message}`);
  }
  return report;
}
