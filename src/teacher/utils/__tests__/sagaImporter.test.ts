/**
 * sagaImporter.test.ts
 * Proves d'importació del CSV del SAGA amb privadesa (sense DNI/NIE en clar).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import { importSAGACSV, obfuscateDocument } from '../sagaImporter';

const HEADER = '#;"ALUMNE";"DOCUMENT IDENTITAT"';
const DNI_A = '12345678A';
const DNI_B = '23456789B';

function csv(lines: string[], withBom = false): string {
  const body = [HEADER, ...lines].join('\r\n');
  return (withBom ? '\uFEFF' : '') + body;
}

describe('sagaImporter · privadesa del document d\'identitat', () => {
  it('llegeix un CSV amb BOM UTF-8 i retorna els alumnes amb el document OFUSCAT', () => {
    const result = importSAGACSV(csv([
      `12345678;"GARCIA PUIG, MARIA";"${DNI_A}"`,
      `23456789;"MARTINEZ LOPEZ, JOAN";"${DNI_B}"`,
    ], true));

    expect(result.errors).toHaveLength(0);
    expect(result.stats.validStudents).toBe(2);
    expect(result.students[0].nia).toBe('12345678');
    expect(result.students[0].name).toBe('GARCIA PUIG, MARIA');
    expect(result.students[0].firstName).toBe('MARIA');
    expect(result.students[0].lastName).toBe('GARCIA PUIG');
    // Només els últims 4 caràcters, mai el document complet
    expect(result.students[0].documentId).toBe('****678A');
    expect(result.students[1].documentId).toBe('****789B');
  });

  it('NO deixa el DNI/NIE complet enlloc del resultat (ni als avisos ni a estadístiques)', () => {
    const result = importSAGACSV(csv([
      `12345678;"GARCIA PUIG, MARIA";"${DNI_A}"`,
      `23456789;"MARTINEZ LOPEZ, JOAN";"23456789B"`,
      `34567890;"FERNANDEZ RIERA, ANNA";"34567890B"`, // document duplicat
      `45678901;"SOLER VILANOVA, MARC";"1234ZZ"`,     // format invàlid
    ], true));

    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(DNI_A);
    expect(serialized).not.toContain('23456789B');
    expect(serialized).not.toContain('34567890B');
    // El document invàlid tampoc no ha de sortir en text pla
    expect(serialized).not.toContain('1234ZZ');

    expect(result.students.every(s => s.documentId === '' || s.documentId.startsWith('****'))).toBe(true);
  });

  it('detecta NIA duplicat', () => {
    const result = importSAGACSV(csv([
      `12345678;"GARCIA PUIG, MARIA";"${DNI_A}"`,
      `12345678;"ALTRA PERSONA, DUPLICADA";"23456789B"`,
    ]));

    const dup = result.warnings.find(w => w.type === 'duplicate_nia');
    expect(dup).toBeDefined();
    expect(result.stats.duplicates).toBe(1);
    expect(result.students).toHaveLength(1);
  });

  it('detecta document (DNI/NIE) duplicat i l\'avís surt ofuscat', () => {
    const result = importSAGACSV(csv([
      `12345678;"GARCIA PUIG, MARIA";"${DNI_A}"`,
      `23456789;"MARTINEZ LOPEZ, JOAN";"${DNI_A}"`,
    ]));

    const dup = result.warnings.find(w => w.type === 'duplicate_document');
    expect(dup).toBeDefined();
    expect(dup?.message).toContain('****678A');
    expect(dup?.message).not.toContain(DNI_A);
  });

  it('avisa del document amb format invàlid sense mostrar-lo sencer', () => {
    const result = importSAGACSV(csv([
      `12345678;"GARCIA PUIG, MARIA";"1234ZZ"`,
    ]));

    const warn = result.warnings.find(w => w.type === 'invalid_document');
    expect(warn).toBeDefined();
    expect(warn?.message).not.toContain('1234ZZ');
  });

  it('alumne sense document: avís missing_document i documentId buit', () => {
    const result = importSAGACSV(csv([
      `12345678;"GARCIA PUIG, MARIA"`,
    ]));

    expect(result.warnings.some(w => w.type === 'missing_document')).toBe(true);
    expect(result.students[0].documentId).toBe('');
  });

  it('rebutja NIA invàlid i fitxer buit', () => {
    const bad = importSAGACSV(csv([
      `!!;"GARCIA PUIG, MARIA";"${DNI_A}"`,
    ]));
    expect(bad.errors.some(e => e.type === 'invalid_nia')).toBe(true);

    const empty = importSAGACSV('');
    expect(empty.errors[0].type).toBe('parse_error');
    expect(empty.students).toHaveLength(0);
  });

  it('obfuscateDocument és idempotent i robust', () => {
    expect(obfuscateDocument('')).toBe('');
    expect(obfuscateDocument('12')).toBe('****');
    expect(obfuscateDocument(DNI_A)).toBe('****678A');
    expect(obfuscateDocument('****678A')).toBe('****678A');
    expect(obfuscateDocument('x1234567a')).toBe('****567A');
  });
});

describe('sagaImporter · parser RFC-4180 quote-aware', () => {
  it('respecta els punts i coma dins de cometes dobles i les cometes escapades', () => {
    // Nom amb ';' dins les cometes + cometa escapada; el document també porta ';'
    const result = importSAGACSV(csv([
      `98765432;"PUIG, MARIA ""LA PETITA""; GARCIA";"12345678A"`,
    ]));

    expect(result.errors).toHaveLength(0);
    expect(result.stats.validStudents).toBe(1);
    const student = result.students[0];
    expect(student.nia).toBe('98765432');
    expect(student.name).toBe('PUIG, MARIA "LA PETITA"; GARCIA');
    expect(student.lastName).toBe('PUIG');
    expect(student.firstName).toBe('MARIA "LA PETITA"; GARCIA');
    expect(student.documentId).toBe('****678A');
  });

  it('treu el BOM i no trenca la primera línia ni amb BOM ni amb ; dins cometes', () => {
    const result = importSAGACSV(csv([`11112222;"SENSE;COMA, ANNA";"23456789B"`], true));
    expect(result.errors).toHaveLength(0);
    expect(result.students).toHaveLength(1);
    expect(result.students[0].name).toBe('SENSE;COMA, ANNA');
    expect(result.students[0].documentId).toBe('****789B');
  });
});
