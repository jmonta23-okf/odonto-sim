/**
 * scoring.ts
 * Motor de puntuació pur i unificat de l'ODONTO-SIM.
 *
 * Fórmula (acord amb el PRD i el Taulell Docent):
 *   - Pre-Clínica (45 %): (RA4 + RA5.6 + RA6.1 + RA6.2) / 4
 *       · RA4   → història clínica + anamnesi (8 preguntes)
 *       · RA5.6 → selecció de la tècnica radiogràfica
 *       · RA6.1 → mòdul de biologia de la radiació (teoria + test ≥ 75 %)
 *       · RA6.2 → mòdul de normativa (documents llegits + test ≥ 75 %)
 *   - Simulació (55 %): RA5·0,40 + RA6·0,35 + Qualitat d'imatge·0,25
 *       · RA6 → 25 armilla + 25 collar tiroidal + 50 zona segura de l'operador
 *       · RA5 → precisió geomètrica (vertical, horitzontal, centratge)
 *
 * Si l'alumne NO ha completat la fase pre-clínica (p. ex. mode lliure o salt
 * directe a la simulació), la nota es calcula NOMÉS amb la simulació i es
 * marca `simulationOnly: true` perquè la UI ho avisi clarament.
 *
 * Llindars oficials d'FP (mateixos que csvExporter):
 *   ≥ 90 Excel·lent · ≥ 75 Notable · ≥ 50 Apte (5,0/10) · < 50 No apte.
 * `passed` exigeix, a més, que l'operador fos a la zona segura.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

export type Grade = 'Excel·lent' | 'Notable' | 'Apte' | 'No Apte';

export const PASS_SCORE = 50;
export const PRE_CLINICAL_WEIGHT = 0.45;
export const SIMULATION_WEIGHT = 0.55;
export const SIM_RA5_WEIGHT = 0.4;
export const SIM_RA6_WEIGHT = 0.35;
export const SIM_IMAGE_QUALITY_WEIGHT = 0.25;

/** Puntuacions (0–100) dels quatre resultats d'aprenentatge de la fase pre-clínica */
export interface PreClinicalScores {
  ra4: number;
  ra56: number;
  ra61: number;
  ra62: number;
}

/** Dades mínimes necessàries per puntuar la fase pre-clínica */
export interface PreClinicalInput {
  historyReviewed: boolean;
  anamnesisResponsesCount: number;
  techniqueSelected: boolean;
  biologyCompleted: boolean;
  legalCompleted: boolean;
}

/** Puntuacions (0–100) de la simulació */
export interface SimulationScores {
  ra5: number;
  ra6: number;
  imageQuality: number;
}

export interface ScoreInput {
  /** `null` = fase pre-clínica no completada (es pondera només la simulació) */
  preClinical?: PreClinicalScores | null;
  simulation: SimulationScores;
  inSafeZone: boolean;
}

export interface ScoreResult {
  preClinicalCompleted: boolean;
  preClinicalScore: number | null;
  simulationScore: number;
  overallScore: number;
  grade: Grade;
  passed: boolean;
  /** Pesos aplicats (0,45/0,55 o 0/1 si no hi ha pre-clínica) */
  weights: { preClinical: number; simulation: number };
  /** Cert quan la nota s'ha calculat només amb la simulació (sense pre-clínica) */
  simulationOnly: boolean;
}

/** Qualificació oficial d'FP a partir de la nota (0–100) */
export function gradeFor(score: number): Grade {
  if (score >= 90) return 'Excel·lent';
  if (score >= 75) return 'Notable';
  if (score >= 50) return 'Apte';
  return 'No Apte';
}

/** RA6 de la simulació: 25 armilla + 25 collar tiroidal + 50 zona segura */
export function scoreRadioprotection(input: {
  leadApronPlaced: boolean;
  thyroidCollarPlaced: boolean;
  inSafeZone: boolean;
}): number {
  return (
    (input.leadApronPlaced ? 25 : 0) +
    (input.thyroidCollarPlaced ? 25 : 0) +
    (input.inSafeZone ? 50 : 0)
  );
}

/** Puntua la fase pre-clínica (0–100 cada RA) */
export function scorePreClinical(input: PreClinicalInput): PreClinicalScores {
  const ra4 = Math.round(
    (input.historyReviewed ? 50 : 0) + Math.min(50, Math.max(0, input.anamnesisResponsesCount) * 10)
  );
  return {
    ra4,
    ra56: input.techniqueSelected ? 100 : 0,
    ra61: input.biologyCompleted ? 100 : 0,
    ra62: input.legalCompleted ? 100 : 0,
  };
}

/** Mitjana dels quatre RA de la pre-clínica */
export function averagePreClinical(scores: PreClinicalScores): number {
  return Math.round((scores.ra4 + scores.ra56 + scores.ra61 + scores.ra62) / 4);
}

/** Puntua la simulació: RA5·0,40 + RA6·0,35 + qualitat·0,25 */
export function scoreSimulation(scores: SimulationScores): number {
  return Math.round(
    scores.ra5 * SIM_RA5_WEIGHT +
      scores.ra6 * SIM_RA6_WEIGHT +
      scores.imageQuality * SIM_IMAGE_QUALITY_WEIGHT
  );
}

/**
 * Nota global: 45 % pre-clínica + 55 % simulació.
 * Sense pre-clínica completada: només simulació (simulationOnly = true).
 */
export function computeScore(input: ScoreInput): ScoreResult {
  const preClinicalCompleted = Boolean(input.preClinical);
  const preClinicalScore =
    input.preClinical !== null && input.preClinical !== undefined
      ? averagePreClinical(input.preClinical)
      : null;
  const simulationScore = scoreSimulation(input.simulation);

  const overallScore =
    preClinicalCompleted && preClinicalScore !== null
      ? Math.round(preClinicalScore * PRE_CLINICAL_WEIGHT + simulationScore * SIMULATION_WEIGHT)
      : simulationScore;

  const weights = preClinicalCompleted
    ? { preClinical: PRE_CLINICAL_WEIGHT, simulation: SIMULATION_WEIGHT }
    : { preClinical: 0, simulation: 1 };

  return {
    preClinicalCompleted,
    preClinicalScore,
    simulationScore,
    overallScore,
    grade: gradeFor(overallScore),
    passed: overallScore >= PASS_SCORE && input.inSafeZone,
    weights,
    simulationOnly: !preClinicalCompleted,
  };
}
