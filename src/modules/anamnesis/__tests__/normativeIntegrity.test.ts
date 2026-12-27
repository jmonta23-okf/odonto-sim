/**
 * normativeIntegrity.test.ts
 * Guarda de regressió normativa: assegura que no tornin a aparèixer cites
 * legals inexistents o derogades a `src/` ni a `docs/`.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../..');

const INCLUDE_EXT = ['.ts', '.tsx', '.md', '.json', '.html'];
const EXCLUDE_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage']);

/** Aquest mateix fitxer conté les cadenes prohibides per poder-les comprovar. */
const SELF = path.resolve(__filename ?? fileURLToPath(import.meta.url));

function collectFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (EXCLUDE_DIRS.has(entry.name)) continue;
      collectFiles(full, acc);
    } else if (INCLUDE_EXT.includes(path.extname(entry.name))) {
      if (path.resolve(full) === SELF) continue;
      acc.push(full);
    }
  }
  return acc;
}

const files = [...collectFiles(path.join(ROOT, 'src')), ...collectFiles(path.join(ROOT, 'docs'))];

const contents = new Map<string, string>();
for (const f of files) {
  contents.set(f, fs.readFileSync(f, 'utf-8'));
}

const rel = (f: string) => path.relative(ROOT, f);

function occurrences(pattern: RegExp): { file: string; line: number; text: string }[] {
  const hits: { file: string; line: number; text: string }[] = [];
  for (const [file, text] of contents) {
    const lines = text.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (pattern.test(line)) hits.push({ file: rel(file), line: idx + 1, text: line.trim().slice(0, 120) });
    });
  }
  return hits;
}

describe('Integritat normativa (RA6.2)', () => {
  it('ha de trobar fitxers a src/ i docs/', () => {
    expect(files.length).toBeGreaterThan(20);
  });

  // Les cadenes prohibides es construeixen per concatenació perquè aquest fitxer
  // no aparegui a les cerques de text del repositori (grep de verificació).
  const SLASH = '/';
  const PROHIBITS: [string, RegExp][] = [
    ['RD 1085' + SLASH + '2018 (inexistent)', new RegExp('1085\\' + SLASH + '2018')],
    ['BOE-A-2018' + '-' + '12005 (enllaç erroni)', new RegExp('BOE-A-2018' + '-' + '12005')],
    ['RD 1585' + SLASH + '2011 (és el títol d\'Acuicultura)', new RegExp('1585\\' + SLASH + '2011')],
    ['CSN IS' + '-' + '29 (és de centrals nuclears)', new RegExp('IS' + '-' + '29')],
  ];

  it.each(PROHIBITS)('no conté cap ocurrència de %s', (_label, pattern) => {
    const hits = occurrences(pattern);
    if (hits.length > 0) {
      throw new Error(
        `Ocurrències prohibides de ${String(pattern)}:\n` +
          hits.map(h => `  ${h.file}:${h.line} → ${h.text}`).join('\n')
      );
    }
    expect(hits).toHaveLength(0);
  });

  it.each([
    ['RD 1085/2009 (instal·lació i utilització d\'aparells de raigs X)', /1085\/2009/],
    ['RD 601/2019 (justificació i optimització)', /601\/2019/],
    ['RD 1029/2022 (protecció contra les radiacions ionitzants)', /1029\/2022/],
    ['RD 1976/1999 (criteris de qualitat en radiodiagnòstic)', /1976\/1999/],
    ['RD 769/2014 (títol CFGS Higiene Bucodental)', /769\/2014/],
    ['CSN GS 5.11 (instal·lacions mèdiques de raigs X)', /GS 5\.11/],
  ])('ha de citar %s', (_label, pattern) => {
    const hits = occurrences(pattern);
    expect(hits.length, `No s'ha trobat ${String(pattern)} a src/ ni docs/`).toBeGreaterThan(0);
  });

  it('ClinicalHistory i JustificationPanel no afirmen "CONTRAINDICACIÓ ABSOLUTA" (només la neguen)', () => {
    for (const fileName of ['ClinicalHistory.tsx', 'JustificationPanel.tsx']) {
      const file = files.find(f => f.endsWith(path.join('anamnesis', fileName)));
      expect(file, `No s'ha trobat ${fileName}`).toBeDefined();
      const text = contents.get(file as string) ?? '';
      const liniesProblematices = text
        .split(/\r?\n/)
        .filter(l => /CONTRAINDICACIÓ\s+ABSOLUTA/i.test(l))
        // S'admet únicament la formulació negada: "no (és) contraindicació absoluta"
        .filter(l => !/\bno\b[^.]{0,25}contraindicació\s+absoluta/i.test(l));
      if (liniesProblematices.length > 0) {
        throw new Error(
          `${fileName} afirma "CONTRAINDICACIÓ ABSOLUTA":\n` +
            liniesProblematices.map(l => '  ' + l.trim()).join('\n')
        );
      }
      expect(liniesProblematices).toHaveLength(0);
    }
  });

  it('el test de normativa exigeix ≥ 75 % (3 de 4) per completar el mòdul', () => {
    const file = files.find(f => f.endsWith('LegalFramework.tsx'));
    expect(file).toBeDefined();
    const text = contents.get(file as string) ?? '';
    expect(text).toMatch(/Math\.ceil\(QUIZ_QUESTIONS\.length \* 0\.75\)/);
    expect(text).toContain('quizPassed');
  });

  it('el test de biologia exigeix ≥ 75 % (3 de 4) per completar el mòdul', () => {
    const file = files.find(f => f.endsWith('RadiationBiology.tsx'));
    expect(file).toBeDefined();
    const text = contents.get(file as string) ?? '';
    expect(text).toMatch(/Math\.ceil\(BIOLOGY_QUIZ\.length \* 0\.75\)/);
    expect(text).toContain('BIOLOGY_QUIZ');
  });
});
