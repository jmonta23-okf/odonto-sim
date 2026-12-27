/**
 * sandbox.test.ts
 * Proves de la «Pràctica ràpida 3D» (/sandbox): escenari vàlid en mode free
 * sense fase pre-clínica, àlies genèric i nota honesta (simulationOnly).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  createSandboxScenario,
  isSandboxScenario,
  parseSandboxTier,
  SANDBOX_ALIAS,
  SANDBOX_ID_PREFIX,
} from '../sandboxScenario';
import { computeScore } from '@/shared/utils/scoring';
import { SimulationMode } from '@/types';

describe('createSandboxScenario', () => {
  it('genera un escenari vàlid en mode free amb id de sandbox', () => {
    const scenario = createSandboxScenario();
    expect(scenario.simulationMode).toBe(SimulationMode.Free);
    expect(scenario.id.startsWith(SANDBOX_ID_PREFIX)).toBe(true);
    expect(scenario.difficulty).toBe('bronze');
    // Escenari complet i jugable
    expect(scenario.title.length).toBeGreaterThan(0);
    expect(scenario.patient?.teeth.length).toBeGreaterThan(0);
    expect(scenario.optimalSettings.exposure.kV).toBeGreaterThan(0);
    expect(scenario.optimalSettings.receptorSize).toBeDefined();
    expect(isSandboxScenario(scenario)).toBe(true);
  });

  it('el nivell :tier es respecta (silver / gold) i per defecte és bronze', () => {
    const silver = createSandboxScenario('silver');
    expect(silver.difficulty).toBe('silver');
    expect(silver.simulationMode).toBe(SimulationMode.Free);

    const gold = createSandboxScenario('gold');
    expect(gold.difficulty).toBe('gold');

    expect(parseSandboxTier(undefined)).toBe('bronze');
    expect(parseSandboxTier('silver')).toBe('silver');
    expect(parseSandboxTier('gold')).toBe('gold');
    expect(parseSandboxTier('bronze')).toBe('bronze');
    expect(parseSandboxTier('qualsevol-cosa')).toBe('bronze');
  });

  it('l\'id de sandbox no es confon amb cap missió (bronze-1..3)', () => {
    const scenario = createSandboxScenario('bronze');
    expect(scenario.id).not.toBe('bronze-1');
    expect(scenario.id).toMatch(/^sandbox_bronze_\d+$/);
    expect(isSandboxScenario(null)).toBe(false);
  });

  it('l\'àlies genèric és DEMO3D', () => {
    expect(SANDBOX_ALIAS).toBe('DEMO3D');
  });
});

describe('nota honesta de la pràctica ràpida (sense pre-clínica)', () => {
  it('computeScore retorna simulationOnly=true i nota = simulació', () => {
    const result = computeScore({
      preClinical: null,
      simulation: { ra5: 80, ra6: 100, imageQuality: 90 },
      inSafeZone: true,
    });
    expect(result.preClinicalCompleted).toBe(false);
    expect(result.simulationOnly).toBe(true);
    expect(result.preClinicalScore).toBeNull();
    expect(result.weights).toEqual({ preClinical: 0, simulation: 1 });
    // 80·0,40 + 100·0,35 + 90·0,25 = 32 + 35 + 22,5 = 89,5 → 90
    expect(result.overallScore).toBe(90);
    expect(result.passed).toBe(true);
  });

  it('si l\'operador no és a la zona segura, la pràctica tampoc no aprova', () => {
    const result = computeScore({
      preClinical: null,
      simulation: { ra5: 100, ra6: 50, imageQuality: 100 },
      inSafeZone: false,
    });
    expect(result.simulationOnly).toBe(true);
    expect(result.passed).toBe(false);
  });
});
