/**
 * sceneLayout.test.ts
 * Coherència geomètrica de l'escena 3D (v4.0): el pacient seu sobre el seient,
 * la cavitat oral és al terç inferior de la cara (mai sota la barbeta), el cap
 * de raigs X apunta a la boca i l'arm articulat hi arriba.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import {
  SEAT_TOP_Y,
  PATIENT_ROOT,
  HEAD_CENTER,
  ORAL_TARGET,
  XRAY_MOUNT,
  XRAY_SHOULDER,
  XRAY_ARM_LENGTH,
  XRAY_HEAD_DISTANCE,
  XRAY_FORK_OFFSET,
  ROOM,
} from '../sceneLayout';

const dist = (a: [number, number, number], b: [number, number, number]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('butaca i pacient', () => {
  it('el seient és a 0,61 m i el pacient hi seu exactament a sobre', () => {
    expect(SEAT_TOP_Y).toBe(0.61);
    expect(PATIENT_ROOT[1]).toBe(SEAT_TOP_Y);
  });

  it('el cap és per sobre del seient i del tronc', () => {
    expect(HEAD_CENTER[1]).toBeGreaterThan(PATIENT_ROOT[1] + 0.55);
    expect(HEAD_CENTER[1]).toBeLessThan(1.45);
  });
});

describe('cavitat oral', () => {
  it('és al terç inferior de la cara: per sota del centre del cap', () => {
    expect(ORAL_TARGET[1]).toBeLessThan(HEAD_CENTER[1] - 0.02);
  });

  it('no queda sota la barbeta (radi cranial ~0,117 m)', () => {
    expect(ORAL_TARGET[1]).toBeGreaterThan(HEAD_CENTER[1] - 0.117);
  });

  it('és per davant del centre del cap', () => {
    expect(ORAL_TARGET[2]).toBeGreaterThan(HEAD_CENTER[2] + 0.05);
  });
});

describe('equip de raigs X', () => {
  it('la columna és a terra (y = 0) i l\'espatlla és a 1,82 m', () => {
    expect(XRAY_MOUNT[1]).toBe(0);
    expect(XRAY_SHOULDER[1]).toBeCloseTo(1.82, 5);
  });

  it('l\'arm articulat arriba a la cavitat oral en tot el rang d\'angles', () => {
    const v = Math.PI / 180;
    // Rang real dels sliders de PositioningControls: vertical -30..60, horitzontal -45..45
    for (const vertical of [-30, -15, 0, 15, 30, 45, 60]) {
      for (const horizontal of [-45, -25, 0, 25, 45]) {
        const dir = [
          Math.cos(vertical * v) * Math.cos(horizontal * v),
          Math.sin(vertical * v),
          Math.cos(vertical * v) * Math.sin(horizontal * v),
        ] as [number, number, number];
        const head: [number, number, number] = [
          ORAL_TARGET[0] + dir[0] * XRAY_HEAD_DISTANCE,
          ORAL_TARGET[1] + dir[1] * XRAY_HEAD_DISTANCE,
          ORAL_TARGET[2] + dir[2] * XRAY_HEAD_DISTANCE,
        ];
        const fork: [number, number, number] = [
          head[0] + dir[0] * XRAY_FORK_OFFSET,
          head[1] + dir[1] * XRAY_FORK_OFFSET,
          head[2] + dir[2] * XRAY_FORK_OFFSET,
        ];
        expect(dist(XRAY_SHOULDER, fork)).toBeLessThan(XRAY_ARM_LENGTH * 2);
      }
    }
  });

  it('el con col·limador no arriba més enllà del punt d\'impacte', () => {
    expect(XRAY_HEAD_DISTANCE).toBeGreaterThan(0.27);
    expect(XRAY_HEAD_DISTANCE - 0.27).toBeGreaterThan(0.1);
  });
});

describe('habitació', () => {
  it('té dimensions clíniques raonables i el terra és a y = 0', () => {
    expect(ROOM.width).toBe(12);
    expect(ROOM.depth).toBe(10);
    expect(ROOM.height).toBe(3.2);
  });
});
