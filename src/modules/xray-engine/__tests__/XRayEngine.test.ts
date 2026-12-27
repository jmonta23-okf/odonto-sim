/**
 * XRayEngine.test.ts
 * Proves del motor de física radiològica: coeficients d'atenuació, taula
 * d'angulacions FDI, Beer-Lambert, detecció d'errors i qualitat diagnòstica.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  generateRadiographicImage,
  beerLambertIntensity,
  OPTIMAL_ANGULATIONS,
} from '../XRayEngine';
import {
  RADIOLOGICAL_MATERIALS,
  RadiographicError,
  RadiographicTechnique,
  ReceptorSize,
  SimulationMode,
  type ClinicalScenario,
  type SimulationState,
  type Tooth,
} from '@/types';

const tooth = {
  type: 'molar',
  position: { x: 0, y: 0, z: 0 },
  restoration: undefined,
} as unknown as Tooth;

interface StateOverrides {
  angulation?: { vertical: number; horizontal: number };
  centering?: { deviationX: number; deviationY: number };
  exposure?: { kV: number; mA: number; time: number };
}

const OPTIMAL_V = 28;
const OPTIMAL_H = 30;

function makeState(overrides: StateOverrides = {}): SimulationState {
  const exposure = overrides.exposure ?? { kV: 70, mA: 8, time: 0.2 };
  const scenario = {
    id: 'test-scenario',
    title: 'Test',
    description: '',
    clinicalRequest: { type: 'periapical', region: 'Quadrant 1', tooth: '1.6', indication: 'Test' },
    patient: { teeth: [tooth] },
    optimalSettings: {
      angulation: { vertical: OPTIMAL_V, horizontal: OPTIMAL_H },
      // L'exposició òptima del cas SEMPRE és 70 kV / 8 mA / 0,2 s
      exposure: { kV: 70, mA: 8, time: 0.2, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size0,
      technique: RadiographicTechnique.BisectingAngle,
    },
    difficulty: 'bronze',
    simulationMode: SimulationMode.Tutorial,
    hiddenFindings: [],
  } as unknown as ClinicalScenario;

  return {
    currentSessionId: 'test-session',
    scenario,
    patient: null,
    angulation: overrides.angulation ?? { vertical: OPTIMAL_V, horizontal: OPTIMAL_H },
    centering: overrides.centering ?? { deviationX: 0, deviationY: 0 },
    receptorSize: ReceptorSize.Size0,
    technique: RadiographicTechnique.BisectingAngle,
    exposureSettings: { ...exposure, calculatedDose: 0, exposureIndex: 0 },
  };
}

describe('coeficients d\'atenuació (μ)', () => {
  it('estan ordenats de menys a més atenuació i el plom és infinit', () => {
    const m = RADIOLOGICAL_MATERIALS;
    expect(m.AIR.attenuationCoefficient).toBeLessThan(m.SOFT_TISSUE.attenuationCoefficient);
    expect(m.SOFT_TISSUE.attenuationCoefficient).toBeLessThan(m.BONE.attenuationCoefficient);
    expect(m.BONE.attenuationCoefficient).toBeLessThan(m.DENTIN.attenuationCoefficient);
    expect(m.DENTIN.attenuationCoefficient).toBeLessThan(m.ENAMEL.attenuationCoefficient);
    expect(m.ENAMEL.attenuationCoefficient).toBeLessThan(m.METAL.attenuationCoefficient);
    expect(m.LEAD.attenuationCoefficient).toBe(Infinity);
  });
});

describe('OPTIMAL_ANGULATIONS', () => {
  it('conté les 32 dents FDI (1.1–1.8, 2.1–2.8, 3.1–3.8, 4.1–4.8)', () => {
    const expected: string[] = [];
    for (const q of [1, 2, 3, 4]) {
      for (let n = 1; n <= 8; n++) expected.push(`${q}.${n}`);
    }
    expect(Object.keys(OPTIMAL_ANGULATIONS)).toHaveLength(32);
    for (const code of expected) {
      expect(OPTIMAL_ANGULATIONS[code], `falta ${code}`).toBeDefined();
    }
    // Maxil·lar positiu, mandíbula negativa
    expect(OPTIMAL_ANGULATIONS['1.6'].vertical).toBeGreaterThan(0);
    expect(OPTIMAL_ANGULATIONS['4.6'].vertical).toBeLessThan(0);
  });
});

describe('Llei de Beer-Lambert', () => {
  it('I = I₀·e^(-μx): a més gruix o més μ, menor intensitat', () => {
    expect(beerLambertIntensity(0)).toBe(1);
    // Més gruix (doble atenuació) → menys intensitat
    expect(beerLambertIntensity(2)).toBeLessThan(beerLambertIntensity(1));
    // Més μ (passar d'un material a un altre de més dens) → menys intensitat
    const x = 1.5;
    const os = beerLambertIntensity(RADIOLOGICAL_MATERIALS.BONE.attenuationCoefficient * x);
    const esmalt = beerLambertIntensity(RADIOLOGICAL_MATERIALS.ENAMEL.attenuationCoefficient * x);
    expect(esmalt).toBeLessThan(os);
    // El plom (μ = ∞) bloqueja completament el feix
    expect(beerLambertIntensity(RADIOLOGICAL_MATERIALS.LEAD.attenuationCoefficient)).toBe(0);
  });
});

describe('detecció d\'errors geomètrics i d\'exposició', () => {
  it('sense errors: angulació òptima, centrat i exposició òptima', async () => {
    const image = await generateRadiographicImage(makeState());
    expect(image.detectedErrors).toHaveLength(0);
    expect(image.quality.diagnosticAdequacy).toBe('apt');
    expect(image.quality.overallScore).toBe(100);
    expect(image.pixelData).toHaveLength(image.width * image.height);
  });

  it('elongació: angulació vertical < òptima − 5°', async () => {
    const image = await generateRadiographicImage(
      makeState({ angulation: { vertical: OPTIMAL_V - 10, horizontal: OPTIMAL_H } })
    );
    expect(image.detectedErrors).toContain(RadiographicError.Elongation);
    expect(image.detectedErrors).not.toContain(RadiographicError.Foreshortening);
    // 100 − 25 (elongació) − 2·10 (desviació) = 55 → limited
    expect(image.quality.overallScore).toBe(55);
    expect(image.quality.diagnosticAdequacy).toBe('limited');
    expect(image.quality.crownVisibility).toBe(false);
  });

  it('escurçament: angulació vertical > òptima + 5°', async () => {
    const image = await generateRadiographicImage(
      makeState({ angulation: { vertical: OPTIMAL_V + 10, horizontal: OPTIMAL_H } })
    );
    expect(image.detectedErrors).toContain(RadiographicError.Foreshortening);
    expect(image.quality.apexVisibility).toBe(false);
  });

  it('superposició: |error horitzontal| > 3°', async () => {
    const image = await generateRadiographicImage(
      makeState({ angulation: { vertical: OPTIMAL_V, horizontal: OPTIMAL_H + 6 } })
    );
    expect(image.detectedErrors).toContain(RadiographicError.Overlapping);
    expect(image.quality.interproximalClarity).toBe(false);
  });

  it('tall de con (cone cut): feix descentrat més enllà de la tolerància', async () => {
    const image = await generateRadiographicImage(
      makeState({ centering: { deviationX: 10, deviationY: 0 } })
    );
    expect(image.detectedErrors).toContain(RadiographicError.ConeCut);
    expect(image.quality.overallScore).toBeLessThan(80);
  });

  it('subexposició: kV·mA·t < 0,5× òptim', async () => {
    const image = await generateRadiographicImage(
      makeState({ exposure: { kV: 70, mA: 8, time: 0.05 } }) // 0,25× l'òptim (0,2 s)
    );
    expect(image.detectedErrors).toContain(RadiographicError.Underexposure);
    expect(image.quality.contrastAdequacy).toBe(false);
  });

  it('sobreexposició: kV·mA·t > 2,0× òptim', async () => {
    const image = await generateRadiographicImage(
      makeState({ exposure: { kV: 80, mA: 8, time: 0.6 } }) // > 2× l'òptim
    );
    expect(image.detectedErrors).toContain(RadiographicError.Overexposure);
    expect(image.quality.contrastAdequacy).toBe(false);
  });

  it('llindars de qualitat: apt ≥ 80, limited ≥ 50, not_apt < 50', async () => {
    // 100 − 30 (escurçament) − 20 (desviació 10°) = 50 → limited
    const limited = await generateRadiographicImage(
      makeState({ angulation: { vertical: OPTIMAL_V + 10, horizontal: OPTIMAL_H } })
    );
    expect(limited.quality.overallScore).toBe(50);
    expect(limited.quality.diagnosticAdequacy).toBe('limited');

    // Error gran (elongació + superposició + desviació) → < 50 → not_apt
    const notApt = await generateRadiographicImage(
      makeState({ angulation: { vertical: OPTIMAL_V - 10, horizontal: OPTIMAL_H + 8 } })
    );
    expect(notApt.quality.overallScore).toBeLessThan(50);
    expect(notApt.quality.diagnosticAdequacy).toBe('not_apt');
    expect(notApt.detectedErrors).toEqual(
      expect.arrayContaining([RadiographicError.Elongation, RadiographicError.Overlapping])
    );
  });
});
