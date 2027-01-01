/**
 * scatterRadiation.test.ts
 * Proves de la física del mapa de radiació dispersa: llei inversa del quadrat,
 * ombra de la mampara plomada (2 mm Pb) i mapa de color tèrmic.
 *
 * © ODONTO-SIM v1.0 · Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  SCATTER_BARRIER_TRANSMISSION,
  SCATTER_FALLOFF_SCALE,
  isBehindLeadBarrier,
  scatterHeatColor,
  scatterIntensityAt,
  type ScatterField,
} from '../scatterRadiation';
import { createScatterRadiationTexture } from '../clinicalTextures';

const FIELD: ScatterField = { originX: 0.02, originZ: 0.132, barrierX: 3.5, barrierHalfZ: 1.5 };

describe('llei inversa del quadrat', () => {
  it('la intensitat és 1 sobre el focus i baixa amb la distància', () => {
    expect(scatterIntensityAt(FIELD.originX, FIELD.originZ, FIELD)).toBeCloseTo(1, 6);
    const distancies = [0.5, 1, 2, 3, 4];
    let anterior = Infinity;
    for (const d of distancies) {
      const intensitat = scatterIntensityAt(FIELD.originX + d, FIELD.originZ, FIELD);
      expect(intensitat).toBeLessThan(anterior);
      expect(intensitat).toBeGreaterThan(0);
      anterior = intensitat;
    }
  });

  it('dins de la zona calenta la intensitat és alta (> 0,55 a menys d’1 m)', () => {
    expect(scatterIntensityAt(FIELD.originX + 0.5, FIELD.originZ, FIELD)).toBeGreaterThan(0.55);
    expect(scatterIntensityAt(FIELD.originX + 3, FIELD.originZ, FIELD)).toBeLessThan(0.28);
  });

  it('és radialment simètrica al voltant del focus', () => {
    const r = 1.4;
    const dx = scatterIntensityAt(FIELD.originX + r, FIELD.originZ, FIELD);
    const dz = scatterIntensityAt(FIELD.originX, FIELD.originZ - r, FIELD);
    expect(dx).toBeCloseTo(dz, 6);
  });

  it('la distància característica és la de la caiguda (escala 0,85 m)', () => {
    expect(SCATTER_FALLOFF_SCALE).toBe(0.85);
    // A x = escala, l'exponent eleva 1 → intensitat = 1 / (1 + 1) = 0,5
    expect(scatterIntensityAt(FIELD.originX + SCATTER_FALLOFF_SCALE, FIELD.originZ, FIELD)).toBeCloseTo(0.5, 6);
  });
});

describe('ombra de la mampara plomada (2 mm Pb)', () => {
  it('transmet només el 4 % (≈ 25× menys) rere la mampara', () => {
    expect(SCATTER_BARRIER_TRANSMISSION).toBe(0.04);
    const shadow: ScatterField = { ...FIELD, barrierX: 100, barrierHalfZ: 100 }; // sense barrera
    const x = 4.5;
    const z = 0.5;
    const sense = scatterIntensityAt(x, z, shadow);
    const amb = scatterIntensityAt(x, z, FIELD);
    expect(amb).toBeCloseTo(sense * 0.04, 8);
  });

  it('només atenua darrere la mampara i dins de la seva amplada', () => {
    expect(isBehindLeadBarrier(4.5, 0.5, FIELD)).toBe(true);
    expect(isBehindLeadBarrier(4.5, 3.0, FIELD)).toBe(false); // fora de la semiamplada (1,5 m)
    expect(isBehindLeadBarrier(2.0, 0.5, FIELD)).toBe(false); // davant la mampara
    expect(isBehindLeadBarrier(FIELD.barrierX, 0.5, FIELD)).toBe(false); // just al pla
  });

  it('si el pacient és darrere la barrera no hi ha ombra (no s’aplica)', () => {
    const invertit: ScatterField = { ...FIELD, originX: 5, barrierX: 3 };
    expect(isBehindLeadBarrier(6, 0.5, invertit)).toBe(false);
  });

  it('la zona segura rere el plom queda per sota del llindar tèrmic (0,08)', () => {
    expect(scatterIntensityAt(4.6, 0, FIELD)).toBeLessThan(0.08);
    expect(scatterIntensityAt(4.6, 0, FIELD)).toBeGreaterThan(0);
  });
});

describe('mapa de color tèrmic', () => {
  it('intensitat molt baixa i sense atenuació → transparent', () => {
    expect(scatterHeatColor(0.02, false, 6.4)).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });

  it('zona calenta → vermell (banda alta)', () => {
    const c = scatterHeatColor(0.9, false, 0.6);
    expect(c.r).toBeGreaterThanOrEqual(220);
    expect(c.g).toBeLessThan(130);
    expect(c.b).toBe(38);
    expect(c.a).toBeGreaterThanOrEqual(115);
  });

  it('banda mitjana → taronja i banda baixa → groc-verd', () => {
    const mitjana = scatterHeatColor(0.4, false, 2.2);
    expect(mitjana.r).toBe(245);
    expect(mitjana.g).toBeGreaterThan(110);
    expect(mitjana.g).toBeLessThan(160);

    // 0,15 → u = (0,15 − 0,08) / 0,2 = 0,35 → r = 52 + 0,35·185 ≈ 117
    const baixa = scatterHeatColor(0.15, false, 5);
    expect(baixa.r).toBeGreaterThan(100);
    expect(baixa.r).toBeLessThan(150);
    expect(baixa.g).toBeGreaterThan(170);
    expect(baixa.b).toBeLessThan(70);
  });

  it('l’ombra de la mampara pinta el verd segur només si és a prop', () => {
    expect(scatterHeatColor(0.03, true, 4.5)).toEqual({ r: 16, g: 185, b: 129, a: 38 });
    expect(scatterHeatColor(0.03, true, 6.0)).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });

  it('l’opacitat creix amb la intensitat (dins de la mateixa banda)', () => {
    const poc = scatterHeatColor(0.6, false, 1);
    const molt = scatterHeatColor(0.95, false, 0.9);
    expect(molt.a).toBeGreaterThan(poc.a);
  });
});

describe('integració amb la textura procedural', () => {
  it('clinicalTextures exporta el generador de textura (canvas 2D, sense xarxa)', () => {
    expect(typeof createScatterRadiationTexture).toBe('function');
  });
});
