/**
 * exportMetrics.test.ts
 * Exportació pseudonimitzada per defecte, reflexió metacognitiva i compatibilitat
 * amb el validador del Taulell Docent (jsonValidator).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  buildSessionMetrics,
  MAX_REFLECTION_LENGTH,
  sanitizeStudentAlias,
} from '../exportMetrics';
import { validateStudentJSON } from '@/teacher/utils/jsonValidator';
import { SimulationMode, type ClinicalScenario, type LearningAnalytics } from '@/types';

const PATIENT_REAL_NAME = 'Maria Garcia Puig';

const analytics: LearningAnalytics = {
  sessionId: 'session-test-1',
  studentId: 'hbd01',
  timestamp: new Date('2026-06-18T09:00:00Z'),
  radioprotection: {
    leadApronPlaced: true,
    thyroidCollarPlaced: true,
    operatorInSafeZone: true,
    criticalErrors: 0,
    score: 100,
    achieved: true,
  },
  geometricAccuracy: {
    verticalAngulation: { actual: 28, optimal: 28, error: 0, score: 100 },
    horizontalAngulation: { actual: 30, optimal: 30, error: 0, score: 100 },
    centering: { deviation_mm: 0, tolerance: 3, score: 100 },
    overallScore: 100,
  },
  imageQuality: {
    apexVisibility: true,
    crownVisibility: true,
    interproximalClarity: true,
    contrastAdequacy: true,
    diagnosticAdequacy: 'apt',
    pathologiesDiscovered: [],
    score: 95,
  },
  efficiency: { timeToComplete: 95, attemptsCount: 1, protocolAdherence: 100 },
};

const scenario = {
  id: 'sc-1',
  title: 'Periapical del 1.6',
  description: '',
  clinicalRequest: { type: 'periapical', region: 'Quadrant 1', tooth: '1.6', indication: 'Dolor' },
  patient: { type: 'adult', age: 34, name: PATIENT_REAL_NAME },
  difficulty: 'bronze',
  simulationMode: SimulationMode.Tutorial,
} as unknown as ClinicalScenario;

const START = new Date('2026-06-18T09:00:00Z');

describe('buildSessionMetrics · pseudonimització', () => {
  it('per defecte exporta ANONIMITZAT: sense nom d\'alumne ni nom real del pacient', () => {
    const metrics = buildSessionMetrics(analytics, scenario, 'HBD01', START);

    expect(metrics.metadata.student.name).toBeUndefined();
    expect(metrics.metadata.student.studentId).toBe('hbd01');
    expect(metrics.metadata.scenario.patient.name).toBe('Pacient simulat');

    const serialized = JSON.stringify(metrics);
    expect(serialized).not.toContain(PATIENT_REAL_NAME);
    expect(serialized).not.toContain('"HBD01"');
  });

  it('amb anonymized=false conserva el nom de l\'alumne i el del pacient', () => {
    const metrics = buildSessionMetrics(analytics, scenario, 'Maria Garcia Puig', START, undefined, undefined, {
      anonymized: false,
    });

    expect(metrics.metadata.student.name).toBe('Maria Garcia Puig');
    expect(metrics.metadata.scenario.patient.name).toBe(PATIENT_REAL_NAME);
    expect(metrics.metadata.student.studentId).toBe('maria_garcia_puig');
  });

  it('sanititza el codi/àlies de l\'alumne com a identificador segur', () => {
    expect(sanitizeStudentAlias('HBD-01 / grup A')).toBe('hbd_01_grup_a');
    expect(sanitizeStudentAlias('  ')).toBe('alumne');
    expect(sanitizeStudentAlias('José Àngel')).toBe('jose_angel');
  });
});

describe('buildSessionMetrics · reflexió metacognitiva', () => {
  it('inclou la reflexió retallada (trim) si és dins del límit', () => {
    const metrics = buildSessionMetrics(analytics, scenario, 'HBD01', START, undefined, undefined, {
      reflection: '  He millorat l\'angulació vertical.  ',
    });
    expect(metrics.reflection).toBe("He millorat l'angulació vertical.");
  });

  it('retalla la reflexió a 1.000 caràcters', () => {
    const llarga = 'a'.repeat(MAX_REFLECTION_LENGTH + 250);
    const metrics = buildSessionMetrics(analytics, scenario, 'HBD01', START, undefined, undefined, {
      reflection: llarga,
    });
    expect(metrics.reflection).toHaveLength(MAX_REFLECTION_LENGTH);
  });

  it('omet el camp reflection si no se n\'ha passat cap', () => {
    const metrics = buildSessionMetrics(analytics, scenario, 'HBD01', START);
    expect(metrics.reflection).toBeUndefined();
    expect('reflection' in metrics).toBe(false);
  });
});

describe('jsonValidator · accepta JSON pseudonimitzat', () => {
  it('valida un JSON pseudonimitzat (sense student.name) i agafa el studentId', () => {
    const metrics = buildSessionMetrics(analytics, scenario, 'HBD01', START);
    const result = validateStudentJSON(metrics);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.session?.studentName).toBe('hbd01');
    expect(result.session?.scoring.grade).toBe('Excel·lent');
  });

  it('valida un JSON pseudonimitzat amb reflexió i la retalla a 1.000', () => {
    const metrics = buildSessionMetrics(analytics, scenario, 'HBD01', START, undefined, undefined, {
      reflection: 'x'.repeat(1500),
    });
    const result = validateStudentJSON(metrics);

    expect(result.valid).toBe(true);
    expect(result.session?.reflection).toHaveLength(1000);
  });

  it('rebutja un JSON sense cap identificador d\'alumne', () => {
    const metrics = buildSessionMetrics(analytics, scenario, 'HBD01', START);
    const senseNom = JSON.parse(JSON.stringify(metrics));
    delete senseNom.metadata.student;
    const result = validateStudentJSON(senseNom);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => /codi o àlies/i.test(e))).toBe(true);
  });
});
