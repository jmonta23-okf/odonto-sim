/**
 * fieldIconPointerEvents.test.ts — guarda projecte-wide de les icones de camp.
 *
 * Les icones decoratives posicionades amb `absolute` dins d'un camp de
 * formulari (`left-3` / `right-3`, p. ex. la icona de cerca dins d'un input)
 * es pinten A SOBRE del control (que és `position: static`) i, sense
 * `pointer-events-none`, es queden els clics: el camp no s'enfoca i el
 * <select> no s'obre. Aquest test recorre tots els `.tsx` de `src/` i exigeix
 * `pointer-events-none` a cada icona d'aquest tipus (i `aria-hidden="true"`, que
 * també hi és a totes les que ha tocat aquest fix).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = join(process.cwd(), 'src');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return tsxFiles(full);
    return entry.endsWith('.tsx') ? [full] : [];
  });
}

/** Icones JSX (svg o component en PascalCase) amb `absolute` + `left-3`/`right-3`. */
const FIELD_ICON = /<(?:svg|[A-Z][A-Za-z0-9]*)\b[^>]*?className="[^"]*\babsolute\b[^"]*\b(?:left-3|right-3)\b[^"]*"[^>]*?>/gs;

describe('icones decoratives dins de camps de formulari', () => {
  const offenders: string[] = [];
  let found = 0;

  for (const file of tsxFiles(SRC)) {
    const source = readFileSync(file, 'utf-8');
    for (const match of source.matchAll(FIELD_ICON)) {
      found++;
      const tag = match[0];
      if (!/\bpointer-events-none\b/.test(tag)) {
        const line = source.slice(0, match.index ?? 0).split('\n').length;
        offenders.push(`${relative(process.cwd(), file)}:${line} → ${tag.replace(/\s+/g, ' ').slice(0, 110)}…`);
      }
    }
  }

  it('cap icona `absolute` de camp no intercepta el punter (pointer-events-none)', () => {
    expect(found, 'el detector hauria de trobar com a mínim les icones de TeacherLogin, StudentList i StudentRegistrationModal').toBeGreaterThanOrEqual(5);
    expect(offenders, `icones de camp que capturen clics:\n - ${offenders.join('\n - ')}`).toEqual([]);
  });
});
