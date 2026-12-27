/**
 * patientAvatar.test.ts
 * Coherència anatòmica del fantoma (v6.0): coll proporcionat, cap d'un sol
 * perfil, trets sobre la superfície, cabell que mai no tapa els ulls, boca
 * ampla i clatell recolzat al reposacaps.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  PATIENT_GEOMETRY as G,
  VISIBLE_NECK_HEIGHT,
  SHOULDER_TOP_Y,
  CHIN_LOCAL_Y,
  HEAD_PROFILE,
  HAIR,
  headRadiusAtY,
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

describe('coll proporcionat (fora efecte girafa)', () => {
  it('coll visible entre 0,055 i 0,065 m i radi 0,056-0,060 m', () => {
    expect(VISIBLE_NECK_HEIGHT).toBeGreaterThanOrEqual(0.055);
    expect(VISIBLE_NECK_HEIGHT).toBeLessThanOrEqual(0.065);
    expect(G.NECK_RADIUS).toBeGreaterThanOrEqual(0.056);
    expect(G.NECK_RADIUS).toBeLessThanOrEqual(0.06);
  });

  it('el coll neix dins del tors i acaba dins del cap', () => {
    expect(G.NECK_BASE_Y).toBeLessThan(SHOULDER_TOP_Y);
    expect(G.NECK_TOP_Y).toBeGreaterThan(CHIN_LOCAL_Y);
    expect(G.NECK_TOP_Y).toBeLessThan(G.HEAD_LOCAL_Y - 0.03);
  });

  it('el collar tiroidal és una banda fina a la base, sota el mentó', () => {
    expect(G.COLLAR_HEIGHT).toBeGreaterThanOrEqual(0.038);
    expect(G.COLLAR_HEIGHT).toBeLessThanOrEqual(0.042);
    expect(G.COLLAR_Y + G.COLLAR_HEIGHT / 2).toBeLessThan(CHIN_LOCAL_Y - 0.02);
    expect(G.COLLAR_RADIUS).toBeGreaterThan(G.NECK_RADIUS);
  });
});

describe('cap d\'un sol perfil (estil maniquí)', () => {
  it('el perfil és continu: un sol contorn de mentó a coroneta', () => {
    const ys = HEAD_PROFILE.map(([, y]) => y);
    expect(ys[0]).toBeCloseTo(G.CHIN_OFFSET_Y, 6);
    for (let i = 1; i < ys.length; i++) {
      expect(ys[i]).toBeGreaterThan(ys[i - 1]);
    }
    // Radi creixent fins al mig del cap i decreixent fins a la coroneta
    const maxR = Math.max(...HEAD_PROFILE.map(([r]) => r));
    expect(maxR).toBeCloseTo(0.093, 3);
    expect(HEAD_PROFILE[HEAD_PROFILE.length - 1][0]).toBeLessThan(0.01);
  });

  it('els trets queden sobre la superfície del cap (ni enfonsats ni flotant)', () => {
    const eyeSurface = headRadiusAtY(G.EYE.y);
    // El centre de l'ull és dins el cap i la part frontal surt un parell de mm
    expect(G.EYE.z).toBeLessThan(eyeSurface);
    expect(G.EYE.z + G.EYE.radius).toBeGreaterThan(eyeSurface - 0.004);
    expect(G.EYE.z + G.EYE.radius).toBeLessThan(eyeSurface + 0.01);

    const mouthSurface = headRadiusAtY(G.MOUTH.y);
    expect(Math.abs(G.MOUTH.z - mouthSurface)).toBeLessThan(0.01);

    const browSurface = headRadiusAtY(G.BROW.y);
    expect(Math.abs(G.BROW.z - browSurface)).toBeLessThan(0.012);
  });

  it('la cara és simètrica (creus definides a ±x)', () => {
    expect(G.EYE.x).toBeGreaterThan(0.02);
    expect(G.BROW.x).toBeCloseTo(G.EYE.x, 3);
    expect(G.EAR.x).toBeGreaterThan(headRadiusAtY(G.EAR.y) - 0.01);
  });
});

describe('cabell fora de la cara', () => {
  it('el casquet no supera 0,46π i va inclinat enrere', () => {
    expect(HAIR.thetaLength).toBeLessThanOrEqual(Math.PI * 0.46);
    expect(HAIR.scaleFactor).toBeGreaterThanOrEqual(1.03);
    expect(HAIR.tiltX).toBeLessThan(0);
  });

  it('a l\'alçada dels ulls i de les celles queda clarament darrere la cara', () => {
    for (const y of [G.EYE.y - 0.015, G.EYE.y, G.EYE.y + 0.015]) {
      expect(hairMaxZAtY(y), `y=${y}`).toBeLessThan(G.EYE.z - 0.02);
    }
    expect(hairMaxZAtY(G.BROW.y)).toBeLessThan(G.BROW.z - 0.01);
  });
});

describe('boca ampla amb arcades', () => {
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
    expect(ORAL_TARGET[1]).toBeGreaterThan(PATIENT_ROOT[1] + CHIN_LOCAL_Y);
    expect(ORAL_TARGET[1]).toBeLessThan(HEAD_CENTER[1]);
  });
});
