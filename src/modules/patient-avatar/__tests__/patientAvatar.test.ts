/**
 * patientAvatar.test.ts
 * Coherència anatòmica del fantoma (v5.0): coll visible, cabell que mai no
 * tapa els ulls, boca ampla (sense torus de xumet) i clatell recolzat al
 * reposacaps.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  PATIENT_GEOMETRY as G,
  VISIBLE_NECK_HEIGHT,
  SHOULDER_TOP_Y,
  CHIN_LOCAL_Y,
  HEAD_RADIUS,
  HEAD_SCALE,
  HAIR,
  hairMaxZAtY,
} from '../patientGeometry';
import {
  PATIENT_ROOT,
  HEAD_CENTER,
  ORAL_TARGET,
  NAPE_POINT,
  HEADREST_POSITION,
  HEADREST_PAD_FRONT_Z,
} from '@/modules/environment/sceneLayout';

describe('coll real', () => {
  it('deixa almenys 0,08 m de coll visible entre espatlles i mentó', () => {
    expect(VISIBLE_NECK_HEIGHT).toBeGreaterThanOrEqual(0.08);
    expect(SHOULDER_TOP_Y).toBeCloseTo(0.523, 3);
    expect(CHIN_LOCAL_Y).toBeCloseTo(0.628, 3);
  });

  it('el coll neix dins del tors i acaba dins del crani (no el travessa)', () => {
    expect(G.NECK_BASE_Y).toBeLessThan(SHOULDER_TOP_Y);
    expect(G.NECK_TOP_Y).toBeGreaterThan(CHIN_LOCAL_Y);
    const skullTop = G.HEAD_LOCAL_Y + 0.012 + HEAD_SCALE[1] * HEAD_RADIUS;
    expect(G.NECK_TOP_Y).toBeLessThan(skullTop - 0.1);
  });

  it('el cap no està enfonsat a les espatlles', () => {
    const headBottom = G.HEAD_LOCAL_Y - HEAD_SCALE[1] * HEAD_RADIUS;
    expect(headBottom).toBeGreaterThan(SHOULDER_TOP_Y + 0.08);
  });

  it('el collar tiroidal és una banda fina a la base del coll, sota el mentó', () => {
    expect(G.COLLAR_HEIGHT).toBeGreaterThanOrEqual(0.038);
    expect(G.COLLAR_HEIGHT).toBeLessThanOrEqual(0.042);
    expect(G.COLLAR_Y + G.COLLAR_HEIGHT / 2).toBeLessThan(CHIN_LOCAL_Y - 0.03);
    expect(G.COLLAR_RADIUS).toBeGreaterThan(G.NECK_RADIUS);
  });
});

describe('cabell fora de la cara', () => {
  it('el casquet no supera mig radi esfèric (thetaLength ≤ 0,46π)', () => {
    expect(HAIR.thetaLength).toBeLessThanOrEqual(Math.PI * 0.46);
    expect(HAIR.scaleFactor).toBeGreaterThanOrEqual(1.03);
    expect(HAIR.tiltX).toBeLessThan(0);
  });

  it('a l\'alçada dels ulls, el cabell queda clarament darrere la cara', () => {
    for (const y of [G.EYE.y - 0.015, G.EYE.y, G.EYE.y + 0.015]) {
      const maxZ = hairMaxZAtY(y);
      expect(maxZ, `y=${y}`).toBeLessThan(G.EYE.z - 0.02);
    }
  });

  it('a l\'alçada de les celles tampoc no arriba a la superfície frontal', () => {
    expect(hairMaxZAtY(G.BROW.y)).toBeLessThan(G.BROW.z - 0.01);
  });
});

describe('boca ampla (fora el xumet)', () => {
  it('l\'amplada és més de 1,8 vegades l\'alçada', () => {
    expect(G.MOUTH.width / G.MOUTH.height).toBeGreaterThan(1.8);
    expect(G.MOUTH.width).toBeGreaterThanOrEqual(0.068);
    expect(G.MOUTH.height).toBeGreaterThanOrEqual(0.028);
    expect(G.MOUTH.height).toBeLessThanOrEqual(0.034);
  });

  it('la boca és al terç inferior de la cara, per damunt del mentó', () => {
    expect(G.MOUTH.y).toBeLessThan(G.EYE.y - 0.04);
    expect(G.MOUTH.y).toBeGreaterThan(G.CHIN_OFFSET_Y + 0.03);
  });
});

describe('clatell i reposacaps', () => {
  it('el clatell és a menys de 0,05 m del coixí blau', () => {
    expect(Math.abs(NAPE_POINT[2] - HEADREST_PAD_FRONT_Z)).toBeLessThanOrEqual(0.05);
  });

  it('l\'alçada del clatell cau dins del coixí', () => {
    expect(Math.abs(NAPE_POINT[1] - HEADREST_POSITION[1])).toBeLessThan(0.065);
  });
});

describe('coherència amb sceneLayout', () => {
  it('HEAD_CENTER surt de PATIENT_ROOT + HEAD_LOCAL_Y', () => {
    expect(HEAD_CENTER[1]).toBeCloseTo(PATIENT_ROOT[1] + G.HEAD_LOCAL_Y, 6);
    expect(HEAD_CENTER[2]).toBeCloseTo(PATIENT_ROOT[2], 6);
  });

  it('ORAL_TARGET apunta a la boca (terç inferior i per davant)', () => {
    expect(ORAL_TARGET[1]).toBeCloseTo(HEAD_CENTER[1] + G.MOUTH.y - 0.004, 2);
    expect(ORAL_TARGET[2]).toBeGreaterThan(HEAD_CENTER[2] + 0.05);
    // El punt d'impacte queda entre el mentó (en món) i el centre del cap
    expect(ORAL_TARGET[1]).toBeGreaterThan(PATIENT_ROOT[1] + CHIN_LOCAL_Y);
    expect(ORAL_TARGET[1]).toBeLessThan(HEAD_CENTER[1]);
  });
});
