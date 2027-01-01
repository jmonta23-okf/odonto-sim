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
  computeHistogramStats,
  synthesizeRadiograph,
  toothKindFromFdi,
  type RadiographOptions,
} from '../RadiographSynthesizer';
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
    // La imatge no pot ser un gris pla: contrast real d'anatomia dental.
    // Amb A_MAX = 15,8 el rang radiopac superior (>195) és exclusiu d'amalgama,
    // metalls i implants: una presa sana sense restauració dona brightFraction = 0.
    // Per això el contrast es comprova per l'amplitud de l'histograma (fosc → esmalt).
    const stats = computeHistogramStats(image.pixelData);
    expect(stats.stdDev).toBeGreaterThan(40);
    expect(stats.max).toBeGreaterThan(185); // l'esmalt hi és, sense arribar a la banda metàl·lica
    expect(stats.darkFraction).toBeGreaterThan(0.05);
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


// ============================================================
// SÍNTESI RADIOGRÀFICA: CONTRAST I ANATOMIA REAL
// ============================================================
const SYNTH_BASE: RadiographOptions = {
  width: 320,
  height: 400,
  tooth: '1.6',
  requestType: 'periapical',
  technique: 'bisecting_angle',
  verticalError: 0,
  horizontalError: 0,
  centeringX: 0,
  centeringY: 0,
  exposureRatio: 1,
  receptorTolerance: 4,
  hasRestoration: false,
  findings: [],
  seed: 4242,
};

function meanAbsDiff(a: Uint8Array, b: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

function horizontalBandMeans(pixels: Uint8Array, width: number, height: number, bands: number): number[] {
  const out: number[] = [];
  for (let b = 0; b < bands; b++) {
    const y0 = Math.floor((b * height) / bands);
    const y1 = Math.floor(((b + 1) * height) / bands);
    let sum = 0;
    let n = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < width; x++) {
        sum += pixels[y * width + x];
        n++;
      }
    }
    out.push(sum / Math.max(1, n));
  }
  return out;
}

describe('síntesi radiogràfica realista (v1.1)', () => {
  it('la periapical òptima té anatomia: foscos, grisos i blancs (mai gris pla)', () => {
    const img = synthesizeRadiograph(SYNTH_BASE);
    const s = img.stats;
    // Corba A_MAX = 15,8: esmalt sa fins a ~195 (sd ≈ 44); la banda >195 queda
    // reservada per a amalgama/metalls, així que no s'exigeix brightFraction.
    expect(s.stdDev).toBeGreaterThan(40);
    expect(s.darkFraction).toBeGreaterThan(0.05);
    expect(s.max).toBeGreaterThan(185);
    expect(s.max).toBeLessThanOrEqual(195); // esmalt mai saturat de blanc
    expect(s.min).toBeLessThan(60);
    expect(s.mean).toBeGreaterThan(50);
    expect(s.mean).toBeLessThan(200);
  });

  it('les corones (blanc, sota) contrasten amb l\'os i el si (gris fosc, a dalt)', () => {
    const img = synthesizeRadiograph(SYNTH_BASE);
    const bands = horizontalBandMeans(img.pixelData, img.width, img.height, 5);
    // Molar superior: corones a la banda inferior, os/si a la banda 2a
    expect(bands[4]).toBeGreaterThan(bands[1] + 40);
    expect(bands[3]).toBeGreaterThan(bands[1] + 20);
  });

  it('morfologia per tipus de dent: incisiva, canina, premolar i molar', () => {
    expect(toothKindFromFdi('1.1')).toBe('incisor');
    expect(toothKindFromFdi('2.3')).toBe('canine');
    expect(toothKindFromFdi('1.5')).toBe('premolar');
    expect(toothKindFromFdi('3.6')).toBe('molar');
    const incisor = synthesizeRadiograph({ ...SYNTH_BASE, tooth: '1.1' });
    const molar = synthesizeRadiograph({ ...SYNTH_BASE, tooth: '1.6' });
    // Diferent anatomia → imatges mesurablement diferents
    expect(meanAbsDiff(incisor.pixelData, molar.pixelData)).toBeGreaterThan(3);
  });

  it('elongació i escurçament canvien realment la imatge', () => {
    const optimal = synthesizeRadiograph(SYNTH_BASE);
    const elongated = synthesizeRadiograph({ ...SYNTH_BASE, verticalError: -15 });
    const foreshortened = synthesizeRadiograph({ ...SYNTH_BASE, verticalError: 15 });
    expect(meanAbsDiff(optimal.pixelData, elongated.pixelData)).toBeGreaterThan(4);
    expect(meanAbsDiff(optimal.pixelData, foreshortened.pixelData)).toBeGreaterThan(4);
    expect(meanAbsDiff(elongated.pixelData, foreshortened.pixelData)).toBeGreaterThan(4);
  });

  it('la superposició encavalca les corones (diferència mesurable)', () => {
    const optimal = synthesizeRadiograph(SYNTH_BASE);
    const overlapped = synthesizeRadiograph({ ...SYNTH_BASE, horizontalError: 12 });
    expect(meanAbsDiff(optimal.pixelData, overlapped.pixelData)).toBeGreaterThan(2);
  });

  it('el tall de con deixa una cantonada blanca no exposada', () => {
    const img = synthesizeRadiograph({ ...SYNTH_BASE, centeringX: 10 });
    // Cantonada superior esquerra blanca (no exposada)
    let cornerSum = 0;
    let n = 0;
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 20; x++) {
        cornerSum += img.pixelData[y * img.width + x];
        n++;
      }
    }
    expect(cornerSum / n).toBeGreaterThan(225);
    // El centre conserva l'anatomia (fosc i grisos dentals). Amb A_MAX = 15,8 el
    // rang >195 només pot venir de metall o de la zona no exposada, per la qual
    // cosa es comprova la distribució de foscos i no una fracció "brillant".
    expect(img.stats.stdDev).toBeGreaterThan(40);
    expect(img.stats.darkFraction).toBeGreaterThan(0.05);
    expect(img.stats.mean).toBeLessThan(150);
  });

  it('l\'amalgama és clarament més radiopaca que l\'esmalt sa (banda metàl·lica)', () => {
    const meanWindow = (
      img: { pixelData: Uint8Array; width: number; height: number },
      cx: number,
      cy: number,
      r: number
    ): { mean: number; max: number } => {
      let sum = 0;
      let count = 0;
      let max = 0;
      for (let y = cy - r; y <= cy + r; y++) {
        for (let x = cx - r; x <= cx + r; x++) {
          if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
          const v = img.pixelData[y * img.width + x];
          sum += v;
          count++;
          if (v > max) max = v;
        }
      }
      return { mean: sum / Math.max(1, count), max };
    };

    const sana = synthesizeRadiograph(SYNTH_BASE);
    const ambAmalgama = synthesizeRadiograph({ ...SYNTH_BASE, hasRestoration: true });

    // La zona diagnòstica de restauració marca on és l'obturació d'amalgama
    const zona = ambAmalgama.diagnosticZones.find(
      (z) => z.category === 'restoration' && z.toothFdi === SYNTH_BASE.tooth
    );
    expect(zona).toBeDefined();
    const cx = Math.round((zona?.x ?? 0) * ambAmalgama.width);
    const cy = Math.round((zona?.y ?? 0) * ambAmalgama.height);

    const restauracio = meanWindow(ambAmalgama, cx, cy, 5);
    const esmaltSa = meanWindow(sana, cx, cy, 5);

    // L'amalgama arriba a la banda radiopac superior (metall) i satura
    expect(restauracio.mean).toBeGreaterThanOrEqual(230);
    expect(restauracio.max).toBe(255);
    // L'esmalt sa es queda a la banda de teixit dur: mai no satura de blanc
    expect(esmaltSa.mean).toBeLessThan(195);
    expect(esmaltSa.max).toBeLessThan(195);
    // Diferència clarament mesurable entre restauració i esmalt (~90 nivells)
    expect(restauracio.mean - esmaltSa.mean).toBeGreaterThan(60);

    // Cap píxel d'esmalt sa no entra a la banda metàl·lica (>195)
    expect(sana.stats.max).toBeLessThanOrEqual(195);
    expect(sana.stats.brightFraction).toBe(0);
    // En canvi, amb l'amalgama la banda metàl·lica sí que apareix
    expect(ambAmalgama.stats.brightFraction).toBeGreaterThan(0.01);
    expect(ambAmalgama.stats.max).toBe(255);
  });

  it('la càries interproximal i la restauració són visibles', () => {
    const clean = synthesizeRadiograph({ ...SYNTH_BASE, tooth: '1.5', requestType: 'bitewing', technique: 'bitewing' });
    const caries = synthesizeRadiograph({
      ...SYNTH_BASE,
      tooth: '1.5',
      requestType: 'bitewing',
      technique: 'bitewing',
      findings: [{ type: 'caries', size: 2 }],
    });
    // La falca de càries és local: es mesura per píxels afectats, no per mitjana global
    let affected = 0;
    let maxDrop = 0;
    for (let i = 0; i < clean.pixelData.length; i++) {
      const drop = clean.pixelData[i] - caries.pixelData[i];
      if (drop > 12) affected++;
      if (drop > maxDrop) maxDrop = drop;
    }
    expect(affected).toBeGreaterThan(200);
    expect(maxDrop).toBeGreaterThan(25);

    const restored = synthesizeRadiograph({ ...SYNTH_BASE, hasRestoration: true });
    const without = synthesizeRadiograph({ ...SYNTH_BASE });
    let saturatedWith = 0;
    let saturatedWithout = 0;
    for (let i = 0; i < restored.pixelData.length; i++) {
      if (restored.pixelData[i] >= 250) saturatedWith++;
      if (without.pixelData[i] >= 250) saturatedWithout++;
    }
    expect(saturatedWith).toBeGreaterThan(saturatedWithout + 500);
  });

  it('el quist periapical afegeix una zona fosca a l\'àpex', () => {
    const clean = synthesizeRadiograph(SYNTH_BASE);
    const cyst = synthesizeRadiograph({ ...SYNTH_BASE, findings: [{ type: 'cyst', size: 2 }] });
    let darker = 0;
    for (let i = 0; i < clean.pixelData.length; i++) {
      if (clean.pixelData[i] - cyst.pixelData[i] > 12) darker++;
    }
    expect(darker).toBeGreaterThan(100);
  });

  it('subexposició i sobreexposició canvien la lluminositat global', () => {
    const optimal = synthesizeRadiograph(SYNTH_BASE);
    const under = synthesizeRadiograph({ ...SYNTH_BASE, exposureRatio: 0.25 });
    const over = synthesizeRadiograph({ ...SYNTH_BASE, exposureRatio: 2.6 });
    expect(under.stats.mean).toBeLessThan(optimal.stats.mean - 15);
    expect(over.stats.mean).toBeGreaterThan(optimal.stats.mean + 15);
  });

  it('és determinista (mateixa presa → mateixa imatge) i ràpida (< 500 ms)', () => {
    const t0 = Date.now();
    const a = synthesizeRadiograph(SYNTH_BASE);
    const elapsed = Date.now() - t0;
    const b = synthesizeRadiograph(SYNTH_BASE);
    expect(elapsed).toBeLessThan(500);
    expect(Array.from(a.pixelData)).toEqual(Array.from(b.pixelData));
  });
});
