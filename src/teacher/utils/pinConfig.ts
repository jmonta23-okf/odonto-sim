/**
 * pinConfig.ts — estat del PIN docent (bloqueig pedagògic d'UX client-side).
 *
 * El PIN surt de `VITE_TEACHER_PIN`; si no hi és, s'usa el valor d'exemple
 * '1234'. Aquesta funció detecta quan s'està fent servir el valor d'exemple
 * perquè la UI ho pugui avisar (mai ha de semblar una protecció real).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

/** PIN d'exemple que fa servir l'app si no es defineix VITE_TEACHER_PIN. */
export const DEFAULT_TEACHER_PIN = '1234';

/** Cert si el valor rebut (normalment `import.meta.env.VITE_TEACHER_PIN`) és buit o el d'exemple. */
export function isDefaultTeacherPin(value: string | undefined | null): boolean {
  const pin = (value ?? '').trim();
  return pin.length === 0 || pin === DEFAULT_TEACHER_PIN;
}
