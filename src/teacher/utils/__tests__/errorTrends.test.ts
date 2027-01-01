/**
 * errorTrends.test.ts
 * Proves de les tendències d'errors de la cohort (agrupació temporal per dia,
 * per setmana i per seqüència) i de la comparativa per alumne del Taulell Docent.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  buildErrorTrendSeries,
  buildStudentComparisons,
  computeErrorRates,
  hasRA6Error,
  sessionHasError,
} from '../errorTrends';
import type { StudentSession } from '../../types';

interface SessionOverrides {
  id?: string;
  studentName?: string;
  exportDate?: string;
  elongation?: boolean;
  overlapping?: boolean;
  coneCut?: boolean;
  ra5?: number;
  ra6?: number;
  overall?: number;
  passed?: boolean;
  criticalErrors?: number;
  leadApronPlaced?: boolean;
  thyroidCollarPlaced?: boolean;
  operatorInSafeZone?: boolean;
}

function session(overrides: SessionOverrides = {}): StudentSession {
  const o = {
    id: 's1',
    studentName: 'HBD01',
    exportDate: '2026-01-10T09:00:00.000Z',
    elongation: false,
    overlapping: false,
    coneCut: false,
    ra5: 80,
    ra6: 70,
    overall: 75,
    passed: true,
    criticalErrors: 0,
    leadApronPlaced: true,
    thyroidCollarPlaced: true,
    operatorInSafeZone: true,
    ...overrides,
  };
  return {
    id: o.id,
    sessionId: `session_${o.id}`,
    studentName: o.studentName,
    cohortId: 'cohort_1',
    scenarioTitle: 'Periapical 1.6',
    scenarioLevel: 'Bronze',
    mode: 'Tutoria',
    exportDate: o.exportDate,
    radioprotection: {
      score: 100,
      leadApronPlaced: o.leadApronPlaced,
      thyroidCollarPlaced: o.thyroidCollarPlaced,
      operatorInSafeZone: o.operatorInSafeZone,
      criticalErrors: o.criticalErrors,
    },
    geometricAccuracy: {
      overallScore: 80,
      verticalAngulationError: 0,
      horizontalAngulationError: 0,
      centeringError: 0,
    },
    imageQuality: {
      score: 90,
      diagnosticAdequacy: 'apt',
      apexVisibility: true,
      crownVisibility: true,
      interproximalClarity: true,
      contrastAdequacy: true,
    },
    efficiency: { timeToComplete: 60, attemptsCount: 1, protocolAdherence: 100 },
    scoring: {
      overallScore: o.overall,
      grade: 'Apte',
      ra5Score: o.ra5,
      ra6Score: o.ra6,
      passed: o.passed,
    },
    integrity: { hash: 'hash_test' },
    errors: {
      elongation: o.elongation,
      foreshortening: false,
      overlapping: o.overlapping,
      coneCut: o.coneCut,
      underexposure: false,
      overexposure: false,
    },
  };
}

describe('estat buit', () => {
  it('sense sessions no hi ha sèrie temporal ni comparativa', () => {
    expect(buildErrorTrendSeries([])).toEqual([]);
    expect(buildStudentComparisons([])).toEqual([]);
  });

  it('sense sessions les taxes són zero (mai NaN)', () => {
    const res = computeErrorRates([]);
    expect(res.counts).toEqual({ elongation: 0, overlapping: 0, coneCut: 0, ra6: 0 });
    expect(res.rates).toEqual({ elongation: 0, overlapping: 0, coneCut: 0, ra6: 0 });
  });
});

describe('detecció d’errors per sessió', () => {
  it('els errors geomètrics provenen del camp errors', () => {
    const s = session({ elongation: true, coneCut: true });
    expect(sessionHasError(s, 'elongation')).toBe(true);
    expect(sessionHasError(s, 'coneCut')).toBe(true);
    expect(sessionHasError(s, 'overlapping')).toBe(false);
  });

  it('ra6 marca qualsevol deficiència de radioprotecció', () => {
    expect(hasRA6Error(session())).toBe(false);
    expect(hasRA6Error(session({ leadApronPlaced: false }))).toBe(true);
    expect(hasRA6Error(session({ thyroidCollarPlaced: false }))).toBe(true);
    expect(hasRA6Error(session({ operatorInSafeZone: false }))).toBe(true);
    expect(hasRA6Error(session({ criticalErrors: 1 }))).toBe(true);
  });

  it('computeErrorRates calcula percentatges sobre les sessions rebudes', () => {
    const sessions = [
      session({ id: 'a', elongation: true }),
      session({ id: 'b', elongation: true, overlapping: true }),
      session({ id: 'c' }),
      session({ id: 'd', criticalErrors: 2 }),
    ];
    const res = computeErrorRates(sessions);
    expect(res.counts.elongation).toBe(2);
    expect(res.counts.overlapping).toBe(1);
    expect(res.counts.coneCut).toBe(0);
    expect(res.counts.ra6).toBe(1);
    expect(res.rates.elongation).toBe(50);
    expect(res.rates.overlapping).toBe(25);
    expect(res.rates.ra6).toBe(25);
  });
});

describe('sèrie temporal d’errors', () => {
  it('sessions del mateix dia amb poques dades: un punt per sessió (S1, S2…)', () => {
    const sessions = [
      session({ id: 'a', exportDate: '2026-01-10T08:00:00.000Z' }),
      session({ id: 'b', exportDate: '2026-01-10T09:00:00.000Z', elongation: true }),
    ];
    const series = buildErrorTrendSeries(sessions);
    expect(series).toHaveLength(2);
    expect(series[0].label).toBe('S1');
    expect(series[1].label).toBe('S2');
    expect(series.map((p) => p.totalSessions)).toEqual([1, 1]);
    expect(series[1].counts.elongation).toBe(1);
    expect(series[1].rates.elongation).toBe(100);
  });

  it('moltes sessions del mateix dia s’agrupen en blocs de com a màxim 10 punts', () => {
    const sessions = Array.from({ length: 25 }, (_, i) =>
      session({ id: `s${i}`, exportDate: `2026-01-10T${String(8 + (i % 10)).padStart(2, '0')}:00:00.000Z` })
    );
    const series = buildErrorTrendSeries(sessions);
    expect(series.length).toBeLessThanOrEqual(10);
    expect(series.reduce((sum, p) => sum + p.totalSessions, 0)).toBe(25);
    expect(series[0].label).toMatch(/^S1–\d+$/);
  });

  it('diversos dies: ordena cronològicament i agrupa per dia', () => {
    const sessions = [
      session({ id: 'c', exportDate: '2026-01-12T10:00:00.000Z' }),
      session({ id: 'a', exportDate: '2026-01-10T10:00:00.000Z', elongation: true }),
      session({ id: 'b', exportDate: '2026-01-10T12:00:00.000Z', overlapping: true }),
    ];
    const series = buildErrorTrendSeries(sessions);
    expect(series).toHaveLength(2);
    expect(series[0].bucketKey).toBe('2026-01-10');
    expect(series[0].totalSessions).toBe(2);
    expect(series[0].counts.elongation).toBe(1);
    expect(series[0].counts.overlapping).toBe(1);
    expect(series[1].bucketKey).toBe('2026-01-12');
    expect(series[1].totalSessions).toBe(1);
  });

  it('amb més de 10 dies diferents agrupa per setmana (dilluns)', () => {
    const sessions = Array.from({ length: 14 }, (_, i) =>
      session({
        id: `d${i}`,
        exportDate: new Date(Date.UTC(2026, 0, 5 + i, 9, 0, 0)).toISOString(), // 5–18 de gener
      })
    );
    const series = buildErrorTrendSeries(sessions);
    expect(series.length).toBeLessThan(14);
    expect(series.length).toBeLessThanOrEqual(4);
    for (const point of series) {
      const d = new Date(`${point.bucketKey}T00:00:00.000Z`);
      expect(d.getUTCDay(), `bucket ${point.bucketKey} no és dilluns`).toBe(1);
    }
    expect(series.reduce((sum, p) => sum + p.totalSessions, 0)).toBe(14);
  });

  it('calcula la mitjana de RA5 i RA6 per punt agrupat (12 sessions → blocs de 2)', () => {
    const sessions = Array.from({ length: 12 }, (_, i) =>
      session({
        id: `m${i}`,
        exportDate: `2026-01-10T${String(8 + i).padStart(2, '0')}:00:00.000Z`,
        ra5: i % 2 === 0 ? 90 : 70,
        ra6: i % 2 === 0 ? 60 : 100,
      })
    );
    const series = buildErrorTrendSeries(sessions);
    expect(series).toHaveLength(6);
    for (const point of series) {
      expect(point.totalSessions).toBe(2);
      expect(point.avgRA5).toBeCloseTo(80, 5);
      expect(point.avgRA6).toBeCloseTo(80, 5);
    }
  });
});

describe('comparativa per alumne', () => {
  const cohort = [
    session({ id: '1', studentName: 'HBD01', exportDate: '2026-01-10T09:00:00Z', overall: 90, ra5: 90, ra6: 80, elongation: true }),
    session({ id: '2', studentName: 'hbd01 ', exportDate: '2026-01-11T09:00:00Z', overall: 70, ra5: 70, ra6: 60 }),
    session({ id: '3', studentName: 'HBD02', exportDate: '2026-01-10T09:00:00Z', overall: 60, ra5: 60, ra6: 50, passed: false, criticalErrors: 1 }),
  ];

  it('agrupa per alumne (sense distingir majúscules ni espais) i ordena per nota creixent', () => {
    const res = buildStudentComparisons(cohort);
    expect(res).toHaveLength(2);
    expect(res[0].studentName).toBe('HBD02'); // pitjor nota primer
    expect(res[1].studentName).toBe('HBD01');
    expect(res[1].sessionCount).toBe(2);
  });

  it('dona mitjanes per alumne i referència de cohort', () => {
    const res = buildStudentComparisons(cohort);
    const hbd01 = res.find((s) => s.studentName === 'HBD01');
    expect(hbd01?.avgRA5).toBeCloseTo(80, 5);
    expect(hbd01?.avgRA6).toBeCloseTo(70, 5);
    expect(hbd01?.avgScore).toBeCloseTo(80, 5);
    expect(hbd01?.passRate).toBe(100);
    expect(hbd01?.cohortAvgRA5).toBeCloseTo((90 + 70 + 60) / 3, 5);
    expect(hbd01?.cohortPassRate).toBeCloseTo((2 / 3) * 100, 5);
    // Taxes d'error pròpies vs cohort
    expect(hbd01?.errorRates.elongation).toBe(50);
    expect(hbd01?.cohortErrorRates.elongation).toBeCloseTo((1 / 3) * 100, 5);
  });

  it('conserva les sessions ordenades cronològicament dins de cada alumne', () => {
    const res = buildStudentComparisons(cohort);
    const hbd01 = res.find((s) => s.studentName === 'HBD01');
    expect(hbd01?.sessions.map((s) => s.id)).toEqual(['1', '2']);
  });
});
