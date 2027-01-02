/**
 * csvExporter.test.ts
 * Proves de l'exportació CSV del SAGA: 13 columnes, separador ';',
 * decimal amb ',', BOM UTF-8 i vinculació pel NIA (o NIA simulat).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { generateSAGACSV, downloadCSV, generateSummaryCSV } from '../csvExporter';
import { csvCell } from '@/shared/utils/csvSafety';
import type { ImportedStudent, StudentSession, TeacherSettings } from '../../types';

function makeSession(name: string, score = 80): StudentSession {
  return {
    id: `id-${name}`,
    sessionId: `sess-${name}`,
    studentName: name,
    cohortId: 'default-2026',
    scenarioTitle: 'Periapical 1.6',
    scenarioLevel: 'Bronze',
    mode: 'Tutoria',
    exportDate: '2026-06-18T09:00:00.000Z',
    radioprotection: {
      score,
      leadApronPlaced: true,
      thyroidCollarPlaced: true,
      operatorInSafeZone: true,
      criticalErrors: 0,
    },
    geometricAccuracy: {
      overallScore: score,
      verticalAngulationError: 0,
      horizontalAngulationError: 0,
      centeringError: 0,
    },
    imageQuality: {
      score,
      diagnosticAdequacy: 'apt',
      apexVisibility: true,
      crownVisibility: true,
      interproximalClarity: true,
      contrastAdequacy: true,
    },
    efficiency: { timeToComplete: 60, attemptsCount: 1, protocolAdherence: score },
    scoring: {
      overallScore: score,
      grade: 'Apte',
      ra5Score: score,
      ra6Score: score,
      passed: score >= 50,
    },
    integrity: { hash: 'deadbeef' },
    errors: {
      elongation: false,
      foreshortening: false,
      overlapping: false,
      coneCut: false,
      underexposure: false,
      overexposure: false,
    },
  };
}

const settings: TeacherSettings = {
  theme: 'light',
  language: 'ca',
  defaultCohortId: null,
  gradingWeights: { radioprotection: 0.3, geometricAccuracy: 0.35, imageQuality: 0.25, efficiency: 0.1 },
  passingScore: 50,
};

const BASE_OPTIONS = {
  settings,
  cohortName: 'CFGS Higiene Bucodental 2026-2027',
  academicYear: '2026-2027',
  moduleCode: '0732',
  moduleTitle: 'Exploració de la cavitat oral',
};

const STUDENT: ImportedStudent = {
  nia: '12345678',
  name: 'GARCIA PUIG, MARIA',
  firstName: 'MARIA',
  lastName: 'GARCIA PUIG',
  documentId: '****678A',
  importedAt: '2026-06-18T09:00:00.000Z',
  source: 'SAGA',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('generateSAGACSV', () => {
  it('té 13 columnes separades per ";"', () => {
    const csv = generateSAGACSV({ ...BASE_OPTIONS, sessions: [makeSession('GARCIA PUIG, MARIA')] });
    const files = csv.split('\n');
    const header = files[0].split(';');
    expect(header).toHaveLength(13);
    expect(header).toEqual([
      'NIA',
      'COGNOMS_NOM',
      'MODUL',
      'RA5_PrecisióGeomètrica',
      'RA5_QualitatImatge',
      'RA6_Radioprotecció',
      'RA5_NotaFinal',
      'RA6_NotaFinal',
      'NOTA_GLOBAL_MODUL',
      'QUALIFICACIO',
      'SESSIONS_REALITZADES',
      'DATA_EXPORTACIO',
      'OBSERVACIONS',
    ]);
    expect(files[1].split(';')).toHaveLength(13);
  });

  it('usa decimal amb coma i calcula la nota global amb els pesos', () => {
    const csv = generateSAGACSV({ ...BASE_OPTIONS, sessions: [makeSession('GARCIA PUIG, MARIA', 80)] });
    const cols = csv.split('\n')[1].split(';');
    expect(cols[3]).toBe('8,00'); // RA5 geometria (0-10)
    expect(cols[4]).toBe('8,00'); // RA5 imatge
    expect(cols[5]).toBe('8,00'); // RA6
    expect(cols[6]).toBe('8,00'); // RA5 nota final (0,6·8 + 0,4·8)
    expect(cols[8]).toBe('8,00'); // nota global del mòdul
    expect(cols[9]).toBe('APTE');
  });

  it('vincula la sessió amb l\'alumne importat del SAGA pel NIA', () => {
    const csv = generateSAGACSV({
      ...BASE_OPTIONS,
      sessions: [makeSession('GARCIA PUIG, MARIA', 80)],
      importedStudents: [STUDENT],
    });
    const cols = csv.split('\n')[1].split(';');
    expect(cols[0]).toBe('12345678');
    expect(cols[1]).toBe('GARCIA PUIG, MARIA');
  });

  it('si no troba el NIA, genera un NIA simulat (any + 0001)', () => {
    const csv = generateSAGACSV({
      ...BASE_OPTIONS,
      sessions: [makeSession('ALUMNE SENSE SAGA', 80)],
      importedStudents: [STUDENT],
    });
    const cols = csv.split('\n')[1].split(';');
    expect(cols[0]).toBe('202620270001');
  });

  it('qualifica NO APTE per sota dels 50 punts (5,0/10)', () => {
    const csv = generateSAGACSV({ ...BASE_OPTIONS, sessions: [makeSession('GARCIA PUIG, MARIA', 40)] });
    const cols = csv.split('\n')[1].split(';');
    expect(cols[8]).toBe('4,00');
    expect(cols[9]).toBe('NO APTE');
  });
});

describe('downloadCSV', () => {
  it('afegeix el BOM UTF-8 i dispara la descàrrega', async () => {
    let captured: Blob | undefined;
    const click = vi.fn();
    const createObjectURL = vi.fn((blob: Blob) => {
      captured = blob;
      return 'blob:test';
    });
    const revokeObjectURL = vi.fn();

    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.stubGlobal('document', {
      createElement: () => ({ href: '', download: '', click }),
      body: { appendChild: vi.fn(), removeChild: vi.fn() },
    });

    downloadCSV('NIA;COGNOMS_NOM\n12345678;GARCIA PUIG, MARIA', 'notes.csv');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(captured).toBeDefined();
    // Blob.text() elimina el BOM en descodificar: cal mirar els bytes
    const bytes = new Uint8Array(await (captured as Blob).arrayBuffer());
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]); // BOM UTF-8
    const text = await (captured as Blob).text();
    expect(text).toContain('12345678;GARCIA PUIG, MARIA');
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');
  });
});

describe('csvCell · protecció contra fórmules (CSV injection)', () => {
  it.each(['=1+1', '+1+1', '-1+1', '@SUM(A1:A2)', ' =1+1', '  =1+1', '\n=1+1', '\t=1+1', '\r=1+1'])(
    'neutralitza la fórmula %j amb un apòstrof davant',
    (value) => {
      const cell = csvCell(value);
      const unquoted = cell.replace(/^"|"$/g, '');
      expect(unquoted.startsWith("'")).toBe(true);
    }
  );

  it('entrecomilla si hi ha punt i coma, cometes o salts i escapa les cometes', () => {
    expect(csvCell('GARCIA PUIG, MARIA')).toBe('GARCIA PUIG, MARIA');
    expect(csvCell('PUIG; MARIA')).toBe('"PUIG; MARIA"');
    expect(csvCell('DIT "LA PETITA"')).toBe('"DIT ""LA PETITA"""');
    expect(csvCell('línia1\nlínia2')).toBe('"línia1\nlínia2"');
  });

  it('no toca els textos normals ni els números', () => {
    expect(csvCell('APTE')).toBe('APTE');
    expect(csvCell('8,00')).toBe('8,00');
    expect(csvCell('')).toBe('');
    expect(csvCell('—')).toBe('—');
  });

  it('un nom maliciós amb fórmula surt neutralitzat al CSV del SAGA', () => {
    const evil = makeSession('=cmd|/c calc.exe');
    const csv = generateSAGACSV({ ...BASE_OPTIONS, sessions: [evil] });
    expect(csv).toContain("'=cmd|/c calc.exe");
    expect(csv).not.toMatch(/(^|;)=cmd\|/);
  });

  it('sense sessions: el CSV del SAGA mostra una fila de «—» (mai zeros falsos)', () => {
    const csv = generateSAGACSV({ ...BASE_OPTIONS, sessions: [] });
    const rows = csv.split('\n');
    expect(rows).toHaveLength(2);
    expect(rows[1].split(';').every((c) => c === '—')).toBe(true);
  });

  it('sense sessions: el resum mostra «—» a les mitjanes i a la taxa', () => {
    const csv = generateSummaryCSV({ ...BASE_OPTIONS, sessions: [] });
    expect(csv).toContain('Mitjana RA5;—');
    expect(csv).toContain('Mitjana RA6;—');
    expect(csv).toContain('Taxa aprovats;—');
    expect(csv).toContain('Total sessions;0');
  });
});
