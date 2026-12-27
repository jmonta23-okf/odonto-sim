/**
 * scoring.test.ts
 * Proves del motor de puntuació pur: 45/55, fallback sense pre-clínica,
 * llindars oficials (50/75/90) i la regla de zona segura.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  computeScore,
  gradeFor,
  scorePreClinical,
  averagePreClinical,
  scoreSimulation,
  scoreRadioprotection,
  PASS_SCORE,
  PRE_CLINICAL_WEIGHT,
  SIMULATION_WEIGHT,
} from '../scoring';

const perfectSimulation = { ra5: 100, ra6: 100, imageQuality: 100 };

describe('ponderacions', () => {
  it('45 % pre-clínica + 55 % simulació i ponderacions internes 40/35/25', () => {
    expect(PRE_CLINICAL_WEIGHT).toBe(0.45);
    expect(SIMULATION_WEIGHT).toBe(0.55);
    expect(PASS_SCORE).toBe(50);
    // RA5·0,40 + RA6·0,35 + Qualitat·0,25
    expect(scoreSimulation({ ra5: 80, ra6: 100, imageQuality: 60 })).toBe(82);
  });
});

describe('fase pre-clínica', () => {
  it('RA4: 50 per història revisada + 10 per resposta (màxim 50)', () => {
    expect(
      scorePreClinical({
        historyReviewed: true,
        anamnesisResponsesCount: 5,
        techniqueSelected: true,
        biologyCompleted: true,
        legalCompleted: true,
      })
    ).toEqual({ ra4: 100, ra56: 100, ra61: 100, ra62: 100 });

    expect(
      scorePreClinical({
        historyReviewed: true,
        anamnesisResponsesCount: 2,
        techniqueSelected: false,
        biologyCompleted: false,
        legalCompleted: true,
      })
    ).toEqual({ ra4: 70, ra56: 0, ra61: 0, ra62: 100 });
  });

  it('mitjana dels quatre RA', () => {
    expect(averagePreClinical({ ra4: 100, ra56: 100, ra61: 80, ra62: 100 })).toBe(95);
    expect(averagePreClinical({ ra4: 70, ra56: 0, ra61: 0, ra62: 100 })).toBe(43);
  });
});

describe('nota global', () => {
  it('amb pre-clínica: 45 % pre-clínica + 55 % simulació', () => {
    // Pre-clínica 95 · Simulació 100 → 0,45·95 + 0,55·100 = 97,75 → 98
    const result = computeScore({
      preClinical: { ra4: 100, ra56: 100, ra61: 80, ra62: 100 },
      simulation: perfectSimulation,
      inSafeZone: true,
    });
    expect(result.preClinicalCompleted).toBe(true);
    expect(result.preClinicalScore).toBe(95);
    expect(result.simulationScore).toBe(100);
    expect(result.overallScore).toBe(98);
    expect(result.weights).toEqual({ preClinical: 0.45, simulation: 0.55 });
    expect(result.simulationOnly).toBe(false);
    expect(result.grade).toBe('Excel·lent');
  });

  it('pre-clínica baixa i simulació perfecta: la pre-clínica arrossega la nota', () => {
    // Pre-clínica 50 · Simulació 100 → 0,45·50 + 55 = 77,5 → 78 (Notable)
    const result = computeScore({
      preClinical: { ra4: 50, ra56: 100, ra61: 50, ra62: 0 },
      simulation: perfectSimulation,
      inSafeZone: true,
    });
    expect(result.preClinicalScore).toBe(50);
    expect(result.overallScore).toBe(78);
    expect(result.grade).toBe('Notable');
  });

  it('sense pre-clínica: es pondera NOMÉS la simulació i es marca simulationOnly', () => {
    const result = computeScore({
      preClinical: null,
      simulation: { ra5: 80, ra6: 100, imageQuality: 60 },
      inSafeZone: true,
    });
    expect(result.preClinicalCompleted).toBe(false);
    expect(result.preClinicalScore).toBeNull();
    expect(result.overallScore).toBe(82);
    expect(result.weights).toEqual({ preClinical: 0, simulation: 1 });
    expect(result.simulationOnly).toBe(true);
  });

  it('si no es passa pre-clínica (undefined) també fa el fallback', () => {
    const result = computeScore({ simulation: { ra5: 60, ra6: 60, imageQuality: 60 }, inSafeZone: true });
    expect(result.simulationOnly).toBe(true);
    expect(result.overallScore).toBe(60);
  });
});

describe('llindars oficials d\'FP', () => {
  it('90 Excel·lent · 75 Notable · 50 Apte · 49 No Apte', () => {
    expect(gradeFor(90)).toBe('Excel·lent');
    expect(gradeFor(89.9)).toBe('Notable');
    expect(gradeFor(75)).toBe('Notable');
    expect(gradeFor(74.9)).toBe('Apte');
    expect(gradeFor(50)).toBe('Apte');
    expect(gradeFor(49.9)).toBe('No Apte');
    expect(gradeFor(0)).toBe('No Apte');
  });

  it('el llindar de 50 dona passed=true només amb zona segura', () => {
    const safe = computeScore({
      preClinical: { ra4: 50, ra56: 50, ra61: 50, ra62: 50 }, // 50
      simulation: { ra5: 50, ra6: 50, imageQuality: 50 },      // 50
      inSafeZone: true,
    });
    expect(safe.overallScore).toBe(50);
    expect(safe.grade).toBe('Apte');
    expect(safe.passed).toBe(true);

    const unsafe = computeScore({
      preClinical: { ra4: 50, ra56: 50, ra61: 50, ra62: 50 },
      simulation: { ra5: 50, ra6: 50, imageQuality: 50 },
      inSafeZone: false,
    });
    expect(unsafe.overallScore).toBe(50);
    expect(unsafe.passed).toBe(false);
  });

  it('inSafeZone === false mai no aprova, ni amb 100', () => {
    const result = computeScore({
      preClinical: { ra4: 100, ra56: 100, ra61: 100, ra62: 100 },
      simulation: perfectSimulation,
      inSafeZone: false,
    });
    expect(result.overallScore).toBe(100);
    expect(result.grade).toBe('Excel·lent');
    expect(result.passed).toBe(false);
  });
});

describe('RA6 de la simulació', () => {
  it('25 armilla + 25 collar + 50 zona segura', () => {
    expect(
      scoreRadioprotection({ leadApronPlaced: true, thyroidCollarPlaced: true, inSafeZone: true })
    ).toBe(100);
    expect(
      scoreRadioprotection({ leadApronPlaced: true, thyroidCollarPlaced: false, inSafeZone: true })
    ).toBe(75);
    expect(
      scoreRadioprotection({ leadApronPlaced: false, thyroidCollarPlaced: false, inSafeZone: false })
    ).toBe(0);
  });
});
