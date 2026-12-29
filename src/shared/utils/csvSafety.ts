/**
 * csvSafety.ts — protecció contra CSV injection (fórmules) i quoting RFC-4180.
 *
 * Els fulls de càlcul (Excel/LibreOffice/Sheets) interpreten com a fórmula
 * qualsevol cel·la que comenci per =, +, -, @ (fins i tot amb espais o salts
 * inicials). `csvCell()` hi anteposa un apòstrof i, si cal, entrecomilla la
 * cel·la respectant `;` i `"` (``""`` escapat).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

/** Neutralitza fórmules i entrecomilla si conté separador, cometes o salts de línia. */
export function csvCell(value: unknown): string {
  let v = String(value ?? '');
  if (/^\s*[=+\-@]/.test(v) || /^[\t\r]/.test(v)) {
    v = `'${v}`;
  }
  return /[;"\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Valor buit de mostra quan no hi ha dades (mai un 0 o 0,00 enganyós). */
export const EMPTY_CELL = '—';
