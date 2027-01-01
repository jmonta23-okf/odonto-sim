/**
 * diagnosticUtils.test.ts
 * Proves de la capa diagnòstica del visor: finestra automàtica i histograma,
 * mesures calibrades en mm/graus i correcció de les marques de l'alumne
 * contra les zones reals de la placa.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  LUT_OPTIONS,
  DIAGNOSTIC_PRESETS,
  DIAGNOSTIC_CATEGORIES,
  computeDistanceMm,
  computeAngleDeg,
  gradeDiagnosticMarks,
  type DiagnosticMark,
} from '../diagnosticUtils';
import {
  computeAutoWindow,
  computeHistogramStats,
  getReceptorDimensionsMm,
  type DiagnosticLUT,
} from '@/modules/xray-engine/ImageRenderer';
import { ReceptorSize, type DiagnosticZone, type RadiographicImage } from '@/types';

function imageWithReceptor(size: ReceptorSize): RadiographicImage {
  return {
    id: 'img_test',
    sessionId: 'sess_test',
    timestamp: new Date('2026-01-01T10:00:00Z'),
    pixelData: new Uint8Array(4),
    width: 2,
    height: 2,
    metadata: {
      technique: 'paralleling',
      tooth: '1.6',
      quadrant: 1,
      exposure: { kV: 70, mA: 8, time: 0.2, calculatedDose: 0.05, exposureIndex: 100 },
      angulation: { vertical: 0, horizontal: 0 },
      receptor: size,
    },
    detectedErrors: [],
    quality: {
      apexVisibility: true,
      crownVisibility: true,
      interproximalClarity: true,
      contrastAdequacy: true,
      overallScore: 100,
      diagnosticAdequacy: 'apt',
    },
  } as unknown as RadiographicImage;
}

/** Imatge sintètica: degradat horitzontal 0→255 amb N columnes */
function ramp(width: number, height: number): Uint8Array {
  const px = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      px[y * width + x] = Math.round((x / (width - 1)) * 255);
    }
  }
  return px;
}

describe('receptors: dimensions reals en mm', () => {
  it('Size0 = 22×35, Size1 = 24×40 i Size2 = 31×41 mm', () => {
    expect(getReceptorDimensionsMm(ReceptorSize.Size0)).toEqual({ widthMm: 22, heightMm: 35 });
    expect(getReceptorDimensionsMm(ReceptorSize.Size1)).toEqual({ widthMm: 24, heightMm: 40 });
    expect(getReceptorDimensionsMm(ReceptorSize.Size2)).toEqual({ widthMm: 31, heightMm: 41 });
  });
});

describe('histograma i finestra automàtica', () => {
  it('un degradat ple ocupa tot el rang: stdDev alt, 256 bins i percentils 2–98 informatius', () => {
    const stats = computeHistogramStats(ramp(64, 8));
    expect(stats.bins).toHaveLength(256);
    expect(stats.min).toBe(0);
    expect(stats.max).toBe(255);
    expect(stats.mean).toBeCloseTo(127.5, 1);
    expect(stats.stdDev).toBeGreaterThan(60);
    // Suma de bins = nombre de píxels
    expect(stats.bins.reduce((a, b) => a + b, 0)).toBe(64 * 8);
    // Percentils: el 2% i el 98% del degradat se separen clarament
    expect(stats.p2).toBeLessThan(20);
    expect(stats.p98).toBeGreaterThan(235);
  });

  it('una imatge plana no té contrast (stdDev 0) i concentra tots els píxels en un sol bin', () => {
    const flat = new Uint8Array(256).fill(128);
    const stats = computeHistogramStats(flat);
    expect(stats.stdDev).toBe(0);
    expect(stats.mean).toBe(128);
    expect(stats.bins[128]).toBe(256);
    expect(stats.maxCount).toBe(256);
    expect(stats.p2).toBe(128);
    expect(stats.p98).toBe(128);
  });

  it('la finestra automàtica és coherent: nivell dins del rang i amplada dins de 24–255', () => {
    const { windowLevel, windowWidth } = computeAutoWindow(ramp(64, 8));
    expect(windowLevel).toBeGreaterThanOrEqual(0);
    expect(windowLevel).toBeLessThanOrEqual(255);
    expect(windowWidth).toBeGreaterThanOrEqual(24);
    expect(windowWidth).toBeLessThanOrEqual(255);
    expect(windowWidth).toBeGreaterThanOrEqual(200); // un degradat ple ha de demanar finestra àmplia
  });

  it('una imatge plana rep l’amplada mínima de finestra (24)', () => {
    const { windowWidth } = computeAutoWindow(new Uint8Array(256).fill(90));
    expect(windowWidth).toBe(24);
  });
});

describe('mesures calibrades', () => {
  it('la distància de vora a vora correspon a l’amplada real del receptor', () => {
    const img = imageWithReceptor(ReceptorSize.Size2); // 31 × 41 mm
    expect(computeDistanceMm({ x: 0, y: 0.5 }, { x: 1, y: 0.5 }, img)).toBe(31);
    expect(computeDistanceMm({ x: 0.5, y: 0 }, { x: 0.5, y: 1 }, img)).toBe(41);
    expect(computeDistanceMm({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, img)).toBe(0);
  });

  it('l’angle entre dos vectors perpendiculars és 90° i entre oposats 180°', () => {
    const img = imageWithReceptor(ReceptorSize.Size2);
    expect(computeAngleDeg({ x: 0.5, y: 0.5 }, { x: 1, y: 0.5 }, { x: 0.5, y: 1 }, img)).toBe(90);
    expect(computeAngleDeg({ x: 0.5, y: 0.5 }, { x: 1, y: 0.5 }, { x: 0, y: 0.5 }, img)).toBe(180);
    // Vectors degenerats (longitud zero) → 0, mai NaN
    expect(computeAngleDeg({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, { x: 1, y: 0.5 }, img)).toBe(0);
  });

  it('la calibració depèn del receptor: la mateixa distància normalitzada dona menys mm en Size0', () => {
    const mitad = { x: 0, y: 0.5 };
    const final = { x: 1, y: 0.5 };
    expect(computeDistanceMm(mitad, final, imageWithReceptor(ReceptorSize.Size0))).toBe(22);
    expect(computeDistanceMm(mitad, final, imageWithReceptor(ReceptorSize.Size1))).toBe(24);
  });
});

describe('correcció de marques diagnòstiques', () => {
  const zones: DiagnosticZone[] = [
    {
      id: 'z_caries_1.6',
      category: 'caries',
      toothFdi: '1.6',
      label: 'Càries proximal (1.6)',
      description: 'Falca radiolúcida',
      x: 0.3,
      y: 0.4,
      radius: 0.1,
    },
    {
      id: 'z_lesion_1.6',
      category: 'lesion',
      toothFdi: '1.6',
      label: 'Lesió periapical (1.6)',
      description: 'Àrea radiolúcida apical',
      x: 0.7,
      y: 0.8,
      radius: 0.12,
    },
  ];

  it('una marca dins del radi de la seva categoria encerta, amb l’etiqueta de la zona', () => {
    const hit: DiagnosticMark = { id: 'm1', category: 'caries', x: 0.32, y: 0.41 };
    const res = gradeDiagnosticMarks([hit], zones);
    expect(res.hits).toBe(1);
    expect(res.falsePositives).toBe(0);
    expect(res.misses).toBe(1);
    expect(res.totalZones).toBe(2);
    expect(res.marks[0].status).toBe('hit');
    expect(res.marks[0].matchedZoneLabel).toBe('Càries proximal (1.6)');
  });

  it('una marca de la mateixa dent però categoria diferent és fals positiu', () => {
    const fp: DiagnosticMark = { id: 'm2', category: 'bone_loss', x: 0.3, y: 0.4 };
    const res = gradeDiagnosticMarks([fp], zones);
    expect(res.hits).toBe(0);
    expect(res.falsePositives).toBe(1);
    expect(res.marks[0].status).toBe('false_positive');
    expect(res.missedZones).toHaveLength(2);
  });

  it('una segona marca sobre la mateixa zona no torna a encertar (una zona, un hit)', () => {
    const marks: DiagnosticMark[] = [
      { id: 'a', category: 'caries', x: 0.3, y: 0.4 },
      { id: 'b', category: 'caries', x: 0.31, y: 0.4 },
    ];
    const res = gradeDiagnosticMarks(marks, zones);
    expect(res.hits).toBe(1);
    expect(res.falsePositives).toBe(1);
  });

  it('sense zones reals: encert perfecte si no es marca res i penalització per falsos positius', () => {
    const net = gradeDiagnosticMarks([], []);
    expect(net.accuracy).toBe(100);
    expect(net.totalZones).toBe(0);
    expect(net.misses).toBe(0);

    const fp = gradeDiagnosticMarks([{ id: 'x', category: 'caries', x: 0.1, y: 0.1 }], []);
    expect(fp.falsePositives).toBe(1);
    expect(fp.accuracy).toBe(65);
  });

  it('l’exactitud baixa quan hi ha zones no trobades', () => {
    const res = gradeDiagnosticMarks([{ id: 'm1', category: 'caries', x: 0.3, y: 0.4 }], zones);
    expect(res.accuracy).toBe(50); // 1 encert de 2 zones
  });
});

describe('catàleg de LUT i presets clínics', () => {
  it('les 4 taules de color diagnòstiques tenen opció al selector', () => {
    const expected: DiagnosticLUT[] = ['grayscale', 'endodontic', 'caries', 'bone'];
    expect(LUT_OPTIONS.map((l) => l.id).sort()).toEqual([...expected].sort());
  });

  it('tots els presets apunten a una LUT existent i tenen finestra vàlida', () => {
    const luts = new Set(DIAGNOSTIC_PRESETS.map((p) => p.lut));
    for (const lut of luts) {
      expect(LUT_OPTIONS.some((l) => l.id === lut), `LUT sense opció: ${lut}`).toBe(true);
    }
    for (const preset of DIAGNOSTIC_PRESETS) {
      expect(preset.windowWidth).toBeGreaterThan(0);
      expect(preset.windowLevel).toBeGreaterThanOrEqual(0);
      expect(preset.gamma).toBeGreaterThan(0);
    }
  });

  it('hi ha una categoria de marca per a cada zona diagnòstica possible', () => {
    const cats = DIAGNOSTIC_CATEGORIES.map((c) => c.id).sort();
    expect(cats).toEqual(['bone_loss', 'caries', 'lesion', 'restoration']);
  });
});
