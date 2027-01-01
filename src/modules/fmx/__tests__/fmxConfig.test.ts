/**
 * fmxConfig.test.ts
 * Proves de la sèrie radiogràfica completa (FMX · 18 plaques): estructura de
 * les caselles, resolució dent→casella, auto-col·locació, detecció de
 * muntatge erroni i síntesi de plaques de referència.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  FMX_SLOTS,
  FMX_UPPER_SLOTS,
  FMX_BITEWING_SLOTS,
  FMX_LOWER_SLOTS,
  resolveFmxSlotId,
  isImageCorrectForSlot,
  getDefaultAngulationForTooth,
  synthesizeFmxReferenceImage,
  type FmxSlot,
} from '../fmxConfig';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import {
  RadiographicTechnique,
  ReceptorSize,
  type PatientAvatar,
  type RadiographicImage,
} from '@/types';

function fakeImage(id: string, tooth: string, technique: RadiographicTechnique): RadiographicImage {
  return {
    id,
    sessionId: 'test-session',
    timestamp: new Date('2026-01-01T10:00:00Z'),
    pixelData: new Uint8Array(4),
    width: 2,
    height: 2,
    metadata: {
      technique,
      tooth,
      quadrant: Number(tooth.split('.')[0]) || 1,
      exposure: { kV: 70, mA: 8, time: 0.2, calculatedDose: 0.05, exposureIndex: 100 },
      angulation: { vertical: 0, horizontal: 0 },
      receptor: ReceptorSize.Size2,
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
  };
}

const patientStub = {
  id: 'pac_test',
  teeth: [
    { fdiCode: '1.6', type: 'molar', position: { x: 0, y: 0, z: 0 } },
    { fdiCode: '3.6', type: 'molar', position: { x: 0, y: 0, z: 0 } },
  ],
  bone: { boneLoss: 0, trabecularDensity: 0.7, corticalThickness: 0.6 },
} as unknown as PatientAvatar;

describe('FMX · estructura de les 18 caselles', () => {
  it('són 18 plaques: 7 periapicals superiors, 4 bitewings i 7 inferiors', () => {
    expect(FMX_SLOTS).toHaveLength(18);
    expect(FMX_UPPER_SLOTS).toHaveLength(7);
    expect(FMX_BITEWING_SLOTS).toHaveLength(4);
    expect(FMX_LOWER_SLOTS).toHaveLength(7);
  });

  it('els identificadors són únics i les columnes van de 0 a n-1 a cada fila', () => {
    const ids = FMX_SLOTS.map((s) => s.id);
    expect(new Set(ids).size).toBe(18);
    for (const row of [FMX_UPPER_SLOTS, FMX_BITEWING_SLOTS, FMX_LOWER_SLOTS]) {
      expect(row.map((s) => s.col)).toEqual(row.map((_, i) => i));
    }
  });

  it('cada casella té dents FDI acceptades, dent principal i mida de receptor vàlida', () => {
    for (const slot of FMX_SLOTS) {
      expect(slot.acceptedTeeth.length, `casella ${slot.id} sense dents`).toBeGreaterThan(0);
      for (const fdi of slot.acceptedTeeth) {
        expect(fdi, `FDI invàlid a ${slot.id}`).toMatch(/^[1-4]\.[1-8]$/);
      }
      expect(slot.acceptedTeeth).toContain(slot.primaryTooth);
      expect(Object.values(ReceptorSize)).toContain(slot.receptorSize);
      expect(slot.orientation === 'horizontal' || slot.orientation === 'vertical').toBe(true);
    }
  });

  it('les bitewings declaren isBitewing i les periapicals no', () => {
    expect(FMX_BITEWING_SLOTS.every((s) => s.isBitewing)).toBe(true);
    expect(FMX_UPPER_SLOTS.every((s) => !s.isBitewing)).toBe(true);
    expect(FMX_LOWER_SLOTS.every((s) => !s.isBitewing)).toBe(true);
  });

  it('les 14 periapicals reparteixen les 32 dents FDI sense duplicats ni buits', () => {
    const seen = new Map<string, string>();
    for (const slot of [...FMX_UPPER_SLOTS, ...FMX_LOWER_SLOTS]) {
      for (const fdi of slot.acceptedTeeth) {
        expect(seen.has(fdi), `dent ${fdi} duplicada a ${slot.id} i ${seen.get(fdi)}`).toBe(false);
        seen.set(fdi, slot.id);
      }
    }
    expect(seen.size).toBe(32);
    for (const q of [1, 2, 3, 4]) {
      for (let n = 1; n <= 8; n++) {
        expect(seen.has(`${q}.${n}`), `falta la dent ${q}.${n}`).toBe(true);
      }
    }
  });

  it('les 4 bitewings cobreixen només dents posteriors (20 dents, sense duplicats entre elles)', () => {
    const seen = new Set<string>();
    for (const slot of FMX_BITEWING_SLOTS) {
      for (const fdi of slot.acceptedTeeth) {
        expect(seen.has(fdi), `dent ${fdi} duplicada entre bitewings`).toBe(false);
        seen.add(fdi);
        const n = Number(fdi.split('.')[1]);
        expect(n, `dent anterior ${fdi} en una bitewing`).toBeGreaterThanOrEqual(4);
      }
    }
    expect(seen.size).toBe(20);
  });
});

describe('FMX · resolució dent → casella', () => {
  it('assigna la casella periapical corresponent a la dent', () => {
    expect(resolveFmxSlotId('1.6', RadiographicTechnique.ParallelTechnique)).toBe('pa_ur_molar');
    expect(resolveFmxSlotId('2.3', RadiographicTechnique.ParallelTechnique)).toBe('pa_ul_canine');
    expect(resolveFmxSlotId('3.6', RadiographicTechnique.BisectingAngle)).toBe('pa_ll_molar');
  });

  it('assigna una bitewing quan la tècnica és bitewing', () => {
    const slotId = resolveFmxSlotId('1.6', RadiographicTechnique.Bitewing);
    const slot = FMX_SLOTS.find((s) => s.id === slotId);
    expect(slot?.isBitewing).toBe(true);
  });

  it('una dent fora de protocol cau a la casella per defecte (mai retorna null)', () => {
    expect(resolveFmxSlotId('9.9', RadiographicTechnique.ParallelTechnique)).toBe('pa_ur_molar');
    expect(resolveFmxSlotId('9.9', RadiographicTechnique.Bitewing)).toBe('bw_r_molar');
  });
});

describe('FMX · validesa d’una placa dins d’una casella', () => {
  const upperMolar = FMX_SLOTS.find((s) => s.id === 'pa_ur_molar') as FmxSlot;

  it('accepta la placa de la dent i tècnica correctes', () => {
    expect(isImageCorrectForSlot(fakeImage('a', '1.6', RadiographicTechnique.ParallelTechnique), upperMolar)).toBe(true);
  });

  it('rebutja la placa d’una altra dent o d’una altra tècnica', () => {
    expect(isImageCorrectForSlot(fakeImage('b', '2.6', RadiographicTechnique.ParallelTechnique), upperMolar)).toBe(false);
    expect(isImageCorrectForSlot(fakeImage('c', '1.6', RadiographicTechnique.Bitewing), upperMolar)).toBe(false);
  });
});

describe('FMX · angulacions orientatives', () => {
  it('maxil·lar positiu i mandíbula negatiu, amb laterals oposats', () => {
    const up = getDefaultAngulationForTooth('1.6', RadiographicTechnique.ParallelTechnique);
    const low = getDefaultAngulationForTooth('4.6', RadiographicTechnique.ParallelTechnique);
    expect(up.vertical).toBeGreaterThan(0);
    expect(low.vertical).toBeLessThan(0);
    expect(up.horizontal).toBeLessThan(0); // costat dret
    expect(getDefaultAngulationForTooth('2.6', RadiographicTechnique.ParallelTechnique).horizontal).toBeGreaterThan(0);
  });

  it('la bitewing té angulació horitzontal oposada segons el costat i regió descriptiva', () => {
    const bwRight = getDefaultAngulationForTooth('1.6', RadiographicTechnique.Bitewing);
    const bwLeft = getDefaultAngulationForTooth('2.6', RadiographicTechnique.Bitewing);
    expect(bwRight.horizontal).toBeLessThan(0);
    expect(bwLeft.horizontal).toBeGreaterThan(0);
    expect(bwRight.region).toMatch(/Aleta de mossegada/);
  });
});

describe('FMX · placa de referència sintetitzada', () => {
  it('genera una placa coherent amb la casella (dent, tècnica i receptor)', () => {
    const slot = FMX_SLOTS.find((s) => s.id === 'pa_ur_molar') as FmxSlot;
    const img = synthesizeFmxReferenceImage(slot, patientStub, 'sess_test');
    expect(img.metadata.tooth).toBe(slot.primaryTooth);
    expect(img.metadata.technique).toBe(RadiographicTechnique.ParallelTechnique);
    expect(img.metadata.receptor).toBe(slot.receptorSize);
    expect(img.pixelData).toHaveLength(img.width * img.height);
    expect(img.sessionId).toBe('sess_test');
    expect(isImageCorrectForSlot(img, slot)).toBe(true);
  });

  it('és determinista pel que fa als píxels (mateixa dent i pacient)', () => {
    const slot = FMX_SLOTS.find((s) => s.id === 'pa_ll_molar') as FmxSlot;
    const a = synthesizeFmxReferenceImage(slot, patientStub, 'sess_test');
    const b = synthesizeFmxReferenceImage(slot, patientStub, 'sess_test');
    expect(Array.from(a.pixelData)).toEqual(Array.from(b.pixelData));
  });
});

describe('FMX · accions del store (muntatge)', () => {
  const pa66 = FMX_SLOTS.find((s) => s.id === 'pa_ur_molar') as FmxSlot;
  const pa23 = FMX_SLOTS.find((s) => s.id === 'pa_ul_canine') as FmxSlot;

  beforeEach(() => {
    useSimulationStore.setState({
      fmxAssignments: {},
      fmxReferenceIds: {},
      fmxCheckResult: null,
      patient: patientStub,
    });
  });

  it('swapFmxSlots intercanvia dues plaques i arrossega el marcatge de referència', () => {
    useSimulationStore.setState({
      fmxAssignments: {
        pa_ur_molar: fakeImage('img16', '1.6', RadiographicTechnique.ParallelTechnique),
        pa_ul_canine: fakeImage('img23', '2.3', RadiographicTechnique.ParallelTechnique),
      },
      fmxReferenceIds: { pa_ul_canine: true },
    });
    useSimulationStore.getState().swapFmxSlots('pa_ur_molar', 'pa_ul_canine');
    const s = useSimulationStore.getState();
    expect(s.fmxAssignments.pa_ur_molar.id).toBe('img23');
    expect(s.fmxAssignments.pa_ul_canine.id).toBe('img16');
    expect(s.fmxReferenceIds.pa_ur_molar).toBe(true);
    expect(s.fmxReferenceIds.pa_ul_canine).toBeUndefined();
    expect(s.fmxCheckResult).toBeNull();
  });

  it('swapFmxSlots amb una casella buida mou la placa i allibera la d’origen', () => {
    useSimulationStore.setState({
      fmxAssignments: { pa_ur_molar: fakeImage('img16', '1.6', RadiographicTechnique.ParallelTechnique) },
    });
    useSimulationStore.getState().swapFmxSlots('pa_ur_molar', 'pa_ul_canine');
    const s = useSimulationStore.getState();
    expect(s.fmxAssignments.pa_ur_molar).toBeUndefined();
    expect(s.fmxAssignments.pa_ul_canine.id).toBe('img16');
  });

  it('checkFmxMounting compta encerts i assenyala les caselles descol·locades', () => {
    useSimulationStore.setState({
      fmxAssignments: {
        pa_ur_molar: fakeImage('ok', '1.6', RadiographicTechnique.ParallelTechnique),
        pa_ul_canine: fakeImage('wrong', '1.6', RadiographicTechnique.ParallelTechnique),
      },
    });
    useSimulationStore.getState().checkFmxMounting();
    const res = useSimulationStore.getState().fmxCheckResult;
    expect(res).not.toBeNull();
    expect(res?.checked).toBe(true);
    expect(res?.totalFilled).toBe(2);
    expect(res?.correctCount).toBe(1);
    expect(res?.wrongSlotIds).toEqual(['pa_ul_canine']);
  });

  it('autoOrderFmxSlots col·loca cada placa a la seva casella ideal', () => {
    useSimulationStore.setState({
      fmxAssignments: {
        pa_ur_molar: fakeImage('img23', '2.3', RadiographicTechnique.ParallelTechnique),
        pa_ul_canine: fakeImage('img16', '1.6', RadiographicTechnique.ParallelTechnique),
      },
    });
    useSimulationStore.getState().autoOrderFmxSlots();
    const s = useSimulationStore.getState();
    expect(s.fmxAssignments.pa_ur_molar.id).toBe('img16');
    expect(s.fmxAssignments.pa_ul_canine.id).toBe('img23');
  });

  it('autoOrderFmxSlots conserva les plaques sobrants en caselles lliures (cap pèrdua)', () => {
    useSimulationStore.setState({
      fmxAssignments: {
        pa_ur_molar: fakeImage('dupA', '1.6', RadiographicTechnique.ParallelTechnique),
        pa_ul_canine: fakeImage('dupB', '1.6', RadiographicTechnique.ParallelTechnique),
      },
    });
    useSimulationStore.getState().autoOrderFmxSlots();
    const ids = Object.values(useSimulationStore.getState().fmxAssignments).map((i) => i.id).sort();
    expect(ids).toEqual(['dupA', 'dupB']);
  });

  it('shuffleFmxSlots mou com a mínim una placa i no en perd cap', () => {
    useSimulationStore.setState({
      fmxAssignments: {
        pa_ur_molar: fakeImage('a', '1.6', RadiographicTechnique.ParallelTechnique),
        pa_ul_canine: fakeImage('b', '2.3', RadiographicTechnique.ParallelTechnique),
        pa_ll_molar: fakeImage('c', '3.6', RadiographicTechnique.ParallelTechnique),
      },
    });
    useSimulationStore.getState().shuffleFmxSlots();
    const s = useSimulationStore.getState();
    const ids = Object.values(s.fmxAssignments).map((i) => i.id).sort();
    expect(ids).toEqual(['a', 'b', 'c']);
    expect(s.fmxAssignments.pa_ur_molar.id).not.toBe('a');
  });

  it('fillMissingFmxSlots completa les 18 caselles amb plaques de referència marcades', () => {
    useSimulationStore.setState({
      fmxAssignments: { [pa66.id]: fakeImage('real', '1.6', RadiographicTechnique.ParallelTechnique) },
      currentSessionId: 'sess_test',
    });
    useSimulationStore.getState().fillMissingFmxSlots();
    const s = useSimulationStore.getState();
    expect(Object.keys(s.fmxAssignments)).toHaveLength(18);
    expect(s.fmxAssignments[pa66.id].id).toBe('real');
    expect(s.fmxReferenceIds[pa66.id]).toBeUndefined();
    expect(Object.values(s.fmxReferenceIds).filter(Boolean)).toHaveLength(17);
    expect(s.fmxAssignments[pa23.id]).toBeDefined();
  });
});
