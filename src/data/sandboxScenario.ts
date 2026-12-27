/**
 * sandboxScenario.ts
 * Escenari per a la «Pràctica ràpida 3D» (/sandbox): reutilitza les
 * plantilles reals (SCENARIO_TEMPLATES / generateRandomScenario) amb
 * simulationMode 'free', sense fase pre-clínica ni preparació.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { SimulationMode, type ClinicalScenario, type MissionDifficulty } from '@/types';
import { generateRandomScenario } from './patientGenerator';

/** Àlies genèric per a la pràctica ràpida (no demana el modal de registre) */
export const SANDBOX_ALIAS = 'DEMO3D';

/** Prefix del id d'escenari de sandbox (no compta com a missió) */
export const SANDBOX_ID_PREFIX = 'sandbox_';

/** Converteix el paràmetre d'URL :tier en un nivell vàlid (per defecte bronze) */
export function parseSandboxTier(param?: string | null): MissionDifficulty {
  return param === 'silver' || param === 'gold' ? param : 'bronze';
}

/**
 * Crea un escenari vàlid de pràctica lliure: mateix generador que les
 * missions reals (pacient nou + unitat de raigs X), però amb
 * `simulationMode: 'free'` i un id `sandbox_<tier>_<timestamp>` que no
 * es confon amb cap missió (bronze-1..3, silver-1..3, gold-1..3).
 */
export function createSandboxScenario(tier: MissionDifficulty = 'bronze'): ClinicalScenario {
  const base = generateRandomScenario(tier);
  const normalizedTier: MissionDifficulty =
    base.difficulty === 'silver' || base.difficulty === 'gold' ? base.difficulty : 'bronze';
  return {
    ...base,
    id: `${SANDBOX_ID_PREFIX}${normalizedTier}_${Date.now()}`,
    simulationMode: SimulationMode.Free,
  };
}

/** Cert si l'escenari és una pràctica ràpida de sandbox */
export function isSandboxScenario(scenario: ClinicalScenario | null | undefined): boolean {
  return Boolean(scenario && scenario.id.startsWith(SANDBOX_ID_PREFIX));
}
