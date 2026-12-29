/**
 * urlSafety.ts — validació d'URLs externes (bloqueja javascript:, data:, etc.).
 *
 * Només s'admeten enllaços http/https. És una salvaguarda de defensa en
 * profunditat per als enllaços que es pinten des de dades (documentació,
 * normativa): si una URL no és segura, no es converteix en <a href>.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

/** Cert si `url` és una URL http o https absoluta i ben formada. */
export function isSafeHttpUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length === 0) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
