/**
 * documentationContent.test.ts
 * Proves del contingut de la secció «Documentació» del Dashboard:
 * 4 apartats amb contingut no buit, glossari ≥ 19 termes trilingües,
 * cap cita legal prohibida i cercador insensible a majúscules i accents.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  docSections,
  glossaryTerms,
  filterGlossaryTerms,
  getDocSection,
  normalizeSearchText,
  DOC_LINKS,
  type DocSectionId,
} from '../documentationContent';

const SLASH = '/';
const PROHIBITS: [string, RegExp][] = [
  ['decret inexistent de 2018', new RegExp('1085' + SLASH + '2018')],
  ['títol d\'Acuicultura', new RegExp('1585' + SLASH + '2011')],
  ['instrucció del CSN de centrals nuclears', new RegExp('IS' + '-' + '29')],
];

describe('docSections · els 4 apartats', () => {
  it('hi ha exactament les 4 seccions amb els ids esperats', () => {
    const ids: DocSectionId[] = ['prd', 'manual', 'guia', 'glossari'];
    expect(docSections.map((s) => s.id)).toEqual(ids);
    for (const id of ids) {
      expect(getDocSection(id), `falta la secció ${id}`).toBeDefined();
    }
  });

  it('cada secció té títol, subtítol i blocs amb contingut no buit', () => {
    for (const section of docSections) {
      expect(section.title.trim().length, section.id).toBeGreaterThan(2);
      expect(section.subtitle.trim().length, section.id).toBeGreaterThan(5);
      expect(section.blocks.length, section.id).toBeGreaterThanOrEqual(1);

      const texts: string[] = [];
      for (const block of section.blocks) {
        expect(block.heading.trim().length, section.id).toBeGreaterThan(2);
        texts.push(...(block.paragraphs ?? []), ...(block.bullets ?? []));
      }
      expect(texts.length, `${section.id} sense text`).toBeGreaterThan(0);
      for (const text of texts) {
        expect(text.trim().length, `${section.id} té un text buit`).toBeGreaterThan(10);
      }
    }
  });

  it('els enllaços externs són del repositori i fan servir https', () => {
    for (const section of docSections) {
      for (const link of section.links ?? []) {
        expect(link.href.startsWith('https://github.com/jmonta23-okf/odonto-sim')).toBe(true);
        expect(link.label.trim().length).toBeGreaterThan(3);
      }
    }
    expect(DOC_LINKS.prd).toContain('/blob/main/docs/PRD.md');
    expect(DOC_LINKS.manualDocent).toContain('/blob/main/docs/MANUAL_DOCENT.md');
  });

  it('el contingut és fidel a la v1.0.0: 9 missions, 6 insígnies, 2 patologies al motor', () => {
    const all = JSON.stringify(docSections);
    expect(all).toContain('9 reals');
    expect(all).toContain('6 reals');
    expect(all).toContain('2 al motor');
    expect(all).toContain('45 % pre-clínica + 55 % simulació');
  });
});

describe('glossari', () => {
  it('té com a mínim 19 termes i tots tres idiomes plens', () => {
    expect(glossaryTerms.length).toBeGreaterThanOrEqual(19);
    for (const term of glossaryTerms) {
      expect(term.ca.trim().length, JSON.stringify(term)).toBeGreaterThan(0);
      expect(term.es.trim().length, JSON.stringify(term)).toBeGreaterThan(0);
      expect(term.en.trim().length, JSON.stringify(term)).toBeGreaterThan(0);
    }
  });

  it('inclou els termes clau del PRD §18.1 i la normativa de referència', () => {
    const caTerms = glossaryTerms.map((t) => t.ca).join(' | ');
    for (const expected of ['Angulació vertical', 'Tall de con', 'Armilla de plom', 'Justificació ALARA']) {
      expect(caTerms).toContain(expected);
    }
    for (const expected of ['RD 1085' + SLASH + '2009', 'RD 601' + SLASH + '2019', 'RD 1029' + SLASH + '2022']) {
      expect(caTerms).toContain(expected);
    }
  });
});

describe('cap cita legal prohibida a la documentació', () => {
  it.each(PROHIBITS)('no apareix %s ni al glossari ni als apartats', (_label, pattern) => {
    const serialized = JSON.stringify({ docSections, glossaryTerms });
    expect(pattern.test(serialized)).toBe(false);
  });

  it('tampoc no promet Electron ni ray tracing WebGL', () => {
    const serialized = JSON.stringify({ docSections, glossaryTerms });
    expect(serialized).not.toContain('Electron');
    expect(serialized).not.toContain('ray tracing WebGL/GLSL)');
  });
});

describe('cercador del glossari (filterGlossaryTerms)', () => {
  it('amb consulta buida retorna tots els termes', () => {
    expect(filterGlossaryTerms('')).toHaveLength(glossaryTerms.length);
    expect(filterGlossaryTerms('   ')).toHaveLength(glossaryTerms.length);
  });

  it('filtra per català, castellà i anglès indistintament', () => {
    expect(filterGlossaryTerms('bisectriu').length).toBeGreaterThanOrEqual(1);
    expect(filterGlossaryTerms('bisectriz').length).toBeGreaterThanOrEqual(1); // es
    expect(filterGlossaryTerms('bitewing').length).toBeGreaterThanOrEqual(1); // en
    expect(filterGlossaryTerms('apron').length).toBeGreaterThanOrEqual(1); // en: lead apron
    expect(filterGlossaryTerms('apron').map((t) => t.ca)).toContain('Armilla de plom');
  });

  it('és insensible a majúscules', () => {
    expect(filterGlossaryTerms('BISECTRIU')).toEqual(filterGlossaryTerms('bisectriu'));
    expect(filterGlossaryTerms('AlArA').length).toBeGreaterThanOrEqual(2);
  });

  it('és insensible als accents (ca i es)', () => {
    // 'apex' ha de trobar «Àpex dental»; 'angulacion' ha de trobar «Angulación vertical»
    expect(filterGlossaryTerms('apex').map((t) => t.ca)).toContain('Àpex dental');
    expect(filterGlossaryTerms('angulacion').map((t) => t.es)).toContain('Angulación vertical');
    expect(filterGlossaryTerms('radiopac').length).toBeGreaterThanOrEqual(2);
  });

  it('no retorna res si no hi ha coincidència', () => {
    expect(filterGlossaryTerms('paraulaque no existeix')).toHaveLength(0);
  });

  it('normalizeSearchText treu accents i passa a minúscules', () => {
    expect(normalizeSearchText('Àpex ÀÉÍÒÚ')).toBe('apex aeiou');
  });
});
