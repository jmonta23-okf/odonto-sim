/**
 * fmxConfig.ts
 * Definició del protocol FMX estàndard de 18 plaques (14 periapicals + 4 bitewings),
 * lògica d'auto-col·locació, síntesi de referència coherent amb l'odontograma
 * i exportació del muntatge panoràmic en PNG d'alta resolució.
 */
import {
  PatientAvatar,
  RadiographicImage,
  RadiographicTechnique,
  ReceptorSize,
} from '@/types';
import { synthesizeRadiograph } from '@/modules/xray-engine/RadiographSynthesizer';
import { renderRadiographicImage } from '@/modules/xray-engine/ImageRenderer';

export type FmxRow = 'upper' | 'bitewing' | 'lower';

export interface FmxSlot {
  id: string;
  row: FmxRow;
  /** Índex visual dins la fila (0..6 per a PA, 0..3 per a BW) */
  col: number;
  label: string;
  shortLabel: string;
  regionLabel: string;
  /** Dents FDI que encaixen en aquesta casella */
  acceptedTeeth: string[];
  /** Dent representativa per disparar o sintetitzar la placa */
  primaryTooth: string;
  isBitewing: boolean;
  orientation: 'horizontal' | 'vertical';
  receptorSize: ReceptorSize;
}

export const FMX_SLOTS: FmxSlot[] = [
  // Fila superior — 7 periapicals maxil·lars (vista anatòmica: Dreta del pacient a l'esquerra)
  {
    id: 'pa_ur_molar',
    row: 'upper',
    col: 0,
    label: 'Molars sup. dret',
    shortLabel: '1.8–1.6',
    regionLabel: 'Quadrant 1 · Molars superiors',
    acceptedTeeth: ['1.8', '1.7', '1.6'],
    primaryTooth: '1.6',
    isBitewing: false,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'pa_ur_premolar',
    row: 'upper',
    col: 1,
    label: 'Premolars sup. dret',
    shortLabel: '1.5–1.4',
    regionLabel: 'Quadrant 1 · Premolars superiors',
    acceptedTeeth: ['1.5', '1.4'],
    primaryTooth: '1.4',
    isBitewing: false,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'pa_ur_canine',
    row: 'upper',
    col: 2,
    label: 'Caní sup. dret',
    shortLabel: '1.3',
    regionLabel: 'Quadrant 1 · Caní superior',
    acceptedTeeth: ['1.3'],
    primaryTooth: '1.3',
    isBitewing: false,
    orientation: 'vertical',
    receptorSize: ReceptorSize.Size1,
  },
  {
    id: 'pa_u_incisor',
    row: 'upper',
    col: 3,
    label: 'Incisius superiors',
    shortLabel: '1.2–2.2',
    regionLabel: 'Sector anterior superior',
    acceptedTeeth: ['1.2', '1.1', '2.1', '2.2'],
    primaryTooth: '1.1',
    isBitewing: false,
    orientation: 'vertical',
    receptorSize: ReceptorSize.Size1,
  },
  {
    id: 'pa_ul_canine',
    row: 'upper',
    col: 4,
    label: 'Caní sup. esquerre',
    shortLabel: '2.3',
    regionLabel: 'Quadrant 2 · Caní superior',
    acceptedTeeth: ['2.3'],
    primaryTooth: '2.3',
    isBitewing: false,
    orientation: 'vertical',
    receptorSize: ReceptorSize.Size1,
  },
  {
    id: 'pa_ul_premolar',
    row: 'upper',
    col: 5,
    label: 'Premolars sup. esq.',
    shortLabel: '2.4–2.5',
    regionLabel: 'Quadrant 2 · Premolars superiors',
    acceptedTeeth: ['2.4', '2.5'],
    primaryTooth: '2.4',
    isBitewing: false,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'pa_ul_molar',
    row: 'upper',
    col: 6,
    label: 'Molars sup. esquerre',
    shortLabel: '2.6–2.8',
    regionLabel: 'Quadrant 2 · Molars superiors',
    acceptedTeeth: ['2.6', '2.7', '2.8'],
    primaryTooth: '2.6',
    isBitewing: false,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },

  // Fila central — 4 aletes de mossegada (bitewings)
  {
    id: 'bw_r_molar',
    row: 'bitewing',
    col: 0,
    label: 'Bitewing molar dret',
    shortLabel: 'BW 1.6/4.6',
    regionLabel: 'Aleta de mossegada · Molars drets',
    acceptedTeeth: ['1.8', '1.7', '1.6', '4.8', '4.7', '4.6'],
    primaryTooth: '1.6',
    isBitewing: true,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'bw_r_premolar',
    row: 'bitewing',
    col: 1,
    label: 'Bitewing premolar dret',
    shortLabel: 'BW 1.4/4.4',
    regionLabel: 'Aleta de mossegada · Premolars drets',
    acceptedTeeth: ['1.5', '1.4', '4.5', '4.4'],
    primaryTooth: '1.4',
    isBitewing: true,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'bw_l_premolar',
    row: 'bitewing',
    col: 2,
    label: 'Bitewing premolar esq.',
    shortLabel: 'BW 2.4/3.4',
    regionLabel: 'Aleta de mossegada · Premolars esquerres',
    acceptedTeeth: ['2.4', '2.5', '3.4', '3.5'],
    primaryTooth: '2.4',
    isBitewing: true,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'bw_l_molar',
    row: 'bitewing',
    col: 3,
    label: 'Bitewing molar esq.',
    shortLabel: 'BW 2.6/3.6',
    regionLabel: 'Aleta de mossegada · Molars esquerres',
    acceptedTeeth: ['2.6', '2.7', '2.8', '3.6', '3.7', '3.8'],
    primaryTooth: '2.6',
    isBitewing: true,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },

  // Fila inferior — 7 periapicals mandibulars
  {
    id: 'pa_lr_molar',
    row: 'lower',
    col: 0,
    label: 'Molars inf. dret',
    shortLabel: '4.8–4.6',
    regionLabel: 'Quadrant 4 · Molars inferiors',
    acceptedTeeth: ['4.8', '4.7', '4.6'],
    primaryTooth: '4.6',
    isBitewing: false,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'pa_lr_premolar',
    row: 'lower',
    col: 1,
    label: 'Premolars inf. dret',
    shortLabel: '4.5–4.4',
    regionLabel: 'Quadrant 4 · Premolars inferiors',
    acceptedTeeth: ['4.5', '4.4'],
    primaryTooth: '4.4',
    isBitewing: false,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'pa_lr_canine',
    row: 'lower',
    col: 2,
    label: 'Caní inf. dret',
    shortLabel: '4.3',
    regionLabel: 'Quadrant 4 · Caní inferior',
    acceptedTeeth: ['4.3'],
    primaryTooth: '4.3',
    isBitewing: false,
    orientation: 'vertical',
    receptorSize: ReceptorSize.Size1,
  },
  {
    id: 'pa_l_incisor',
    row: 'lower',
    col: 3,
    label: 'Incisius inferiors',
    shortLabel: '4.2–3.2',
    regionLabel: 'Sector anterior inferior',
    acceptedTeeth: ['4.2', '4.1', '3.1', '3.2'],
    primaryTooth: '4.1',
    isBitewing: false,
    orientation: 'vertical',
    receptorSize: ReceptorSize.Size1,
  },
  {
    id: 'pa_ll_canine',
    row: 'lower',
    col: 4,
    label: 'Caní inf. esquerre',
    shortLabel: '3.3',
    regionLabel: 'Quadrant 3 · Caní inferior',
    acceptedTeeth: ['3.3'],
    primaryTooth: '3.3',
    isBitewing: false,
    orientation: 'vertical',
    receptorSize: ReceptorSize.Size1,
  },
  {
    id: 'pa_ll_premolar',
    row: 'lower',
    col: 5,
    label: 'Premolars inf. esq.',
    shortLabel: '3.4–3.5',
    regionLabel: 'Quadrant 3 · Premolars inferiors',
    acceptedTeeth: ['3.4', '3.5'],
    primaryTooth: '3.4',
    isBitewing: false,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
  {
    id: 'pa_ll_molar',
    row: 'lower',
    col: 6,
    label: 'Molars inf. esquerre',
    shortLabel: '3.6–3.8',
    regionLabel: 'Quadrant 3 · Molars inferiors',
    acceptedTeeth: ['3.6', '3.7', '3.8'],
    primaryTooth: '3.6',
    isBitewing: false,
    orientation: 'horizontal',
    receptorSize: ReceptorSize.Size2,
  },
];

export const FMX_UPPER_SLOTS = FMX_SLOTS.filter((s) => s.row === 'upper');
export const FMX_BITEWING_SLOTS = FMX_SLOTS.filter((s) => s.row === 'bitewing');
export const FMX_LOWER_SLOTS = FMX_SLOTS.filter((s) => s.row === 'lower');

/** Retorna la casella FMX ideal per a una dent i tècnica concretes */
export function resolveFmxSlotId(
  tooth: string,
  technique: RadiographicTechnique | string
): string | null {
  const isBw = technique === RadiographicTechnique.Bitewing || technique === 'bitewing';
  const candidates = FMX_SLOTS.filter((s) => s.isBitewing === isBw);
  const found = candidates.find((s) => s.acceptedTeeth.includes(tooth));
  return found?.id ?? (isBw ? 'bw_r_molar' : 'pa_ur_molar');
}

/** Comprova si una imatge pertany correctament a una casella FMX concreta */
export function isImageCorrectForSlot(image: RadiographicImage, slot: FmxSlot): boolean {
  const isBw =
    image.metadata.technique === RadiographicTechnique.Bitewing ||
    (image.metadata.technique as string) === 'bitewing';
  if (isBw !== slot.isBitewing) return false;
  return slot.acceptedTeeth.includes(image.metadata.tooth);
}

/** Calcula angulacions verticals i horitzontals orientatives per a qualsevol dent FDI */
export function getDefaultAngulationForTooth(
  fdi: string,
  technique: RadiographicTechnique
): { vertical: number; horizontal: number; region: string } {
  const [qStr, nStr] = fdi.split('.');
  const q = Number(qStr) || 1;
  const n = Number(nStr) || 6;
  const upper = q === 1 || q === 2;
  const rightSide = q === 1 || q === 4;

  let region = `Quadrant ${q}`;
  let baseVert = 0;
  let baseHoriz = 0;

  if (technique === RadiographicTechnique.Bitewing) {
    baseVert = 8;
    baseHoriz = rightSide ? -75 : 75;
    region = n >= 6 ? `Aleta de mossegada · Molars ${rightSide ? 'drets' : 'esquerres'}` : `Aleta de mossegada · Premolars ${rightSide ? 'drets' : 'esquerres'}`;
    return { vertical: baseVert, horizontal: baseHoriz, region };
  }

  if (n <= 2) {
    baseVert = upper ? 45 : -20;
    baseHoriz = 0;
    region = upper ? 'Sector anterior superior' : 'Sector anterior inferior';
  } else if (n === 3) {
    baseVert = upper ? 45 : -20;
    baseHoriz = rightSide ? -45 : 45;
    region = `Quadrant ${q} · Caní ${upper ? 'superior' : 'inferior'}`;
  } else if (n <= 5) {
    baseVert = upper ? 30 : -12;
    baseHoriz = rightSide ? -70 : 70;
    region = `Quadrant ${q} · Premolars ${upper ? 'superiors' : 'inferiors'}`;
  } else {
    baseVert = upper ? 20 : -5;
    baseHoriz = rightSide ? -85 : 85;
    region = `Quadrant ${q} · Molars ${upper ? 'superiors' : 'inferiors'}`;
  }

  return { vertical: baseVert, horizontal: baseHoriz, region };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Genera una placa FMX de referència fidel a l'odontograma real del pacient */
export function synthesizeFmxReferenceImage(
  slot: FmxSlot,
  patient: PatientAvatar,
  sessionId: string
): RadiographicImage {
  const width = slot.receptorSize === ReceptorSize.Size1 ? 260 : 320;
  const height = slot.receptorSize === ReceptorSize.Size1 ? 330 : 256;
  const isBw = slot.isBitewing;
  const technique = isBw
    ? RadiographicTechnique.Bitewing
    : RadiographicTechnique.ParallelTechnique;

  const targetToothObj = patient.teeth.find((t) => t.fdiCode === slot.primaryTooth);
  const toothInterventions = patient.teeth
    .filter((t) => t.restoration || t.endodontic)
    .map((t) => ({
      fdi: t.fdiCode,
      restorationType: t.restoration?.type,
      endodontic: Boolean(t.endodontic),
    }));

  const findings: Array<{ type: string; size: number }> = [];
  if (targetToothObj?.pathology) {
    findings.push({
      type: targetToothObj.pathology.type,
      size: targetToothObj.pathology.size,
    });
  }

  const synth = synthesizeRadiograph({
    width,
    height,
    tooth: slot.primaryTooth,
    requestType: isBw ? 'bitewing' : 'periapical',
    technique,
    verticalError: 0,
    horizontalError: 0,
    centeringX: 0,
    centeringY: 0,
    exposureRatio: 1.0,
    receptorTolerance: 4,
    hasRestoration: Boolean(targetToothObj?.restoration),
    toothInterventions,
    boneLossMm: patient.bone?.boneLoss ?? 0,
    trabecularDensity: patient.bone?.trabecularDensity ?? 0.75,
    corticalThickness: patient.bone?.corticalThickness ?? 0.5,
    motionAmount: 0,
    findings,
    seed: hashSeed(`${patient.id}|${slot.id}|${slot.primaryTooth}`),
  });

  const ang = getDefaultAngulationForTooth(slot.primaryTooth, technique);

  return {
    id: `fmx_ref_${slot.id}_${Date.now()}`,
    sessionId,
    timestamp: new Date(),
    pixelData: synth.pixelData,
    width,
    height,
    metadata: {
      technique,
      tooth: slot.primaryTooth,
      quadrant: Number(slot.primaryTooth.split('.')[0]) || 1,
      exposure: {
        kV: 70,
        mA: 7,
        time: isBw ? 0.25 : 0.2,
        calculatedDose: isBw ? 0.08 : 0.06,
        exposureIndex: 100,
      },
      angulation: {
        vertical: ang.vertical,
        horizontal: ang.horizontal,
      },
      receptor: slot.receptorSize,
    },
    detectedErrors: [],
    quality: {
      apexVisibility: true,
      crownVisibility: true,
      interproximalClarity: true,
      contrastAdequacy: true,
      overallScore: 95,
      diagnosticAdequacy: 'apt',
    },
    diagnosticZones: synth.diagnosticZones,
    motionBlurApplied: false,
    boneLossMm: synth.boneLossMm,
  };
}

/** Exporta la plantilla FMX completa (18 caselles) en una única imatge PNG fosca */
export function exportFmxMontagePng(
  assignments: Record<string, RadiographicImage>,
  patientName: string,
  patientAge: number
): void {
  const outW = 1920;
  const outH = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Fons negatoscopi
  ctx.fillStyle = '#050911';
  ctx.fillRect(0, 0, outW, outH);

  // Capçalera
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Sèrie Radiogràfica Completa (FMX · 18 plaques)', 48, 56);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '18px sans-serif';
  const dateStr = new Date().toLocaleDateString('ca-ES');
  const filled = Object.keys(assignments).length;
  ctx.fillText(
    `Pacient: ${patientName} (${patientAge} anys)  ·  Data: ${dateStr}  ·  Plaques: ${filled}/18`,
    48,
    88
  );

  // Indicadors R / L
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('DRETA (Q1 / Q4)', 48, 130);
  ctx.textAlign = 'right';
  ctx.fillText('ESQUERRA (Q2 / Q3)', outW - 48, 130);
  ctx.textAlign = 'left';

  const drawSlot = (slot: FmxSlot, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = '#0B111E';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    const img = assignments[slot.id];
    if (img) {
      const off = document.createElement('canvas');
      renderRadiographicImage(off, img, {
        showAnnotations: false,
        showRulers: false,
        hideQualityBadge: true,
        windowLevel: 132,
        windowWidth: 236,
      });
      const pad = 8;
      const availW = w - pad * 2;
      const availH = h - 30;
      const scale = Math.min(availW / off.width, availH / off.height);
      const dw = off.width * scale;
      const dh = off.height * scale;
      ctx.drawImage(off, x + (w - dw) / 2, y + 6 + (availH - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#334155';
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Buida', x + w / 2, y + h / 2 - 4);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(slot.shortLabel, x + w / 2, y + h - 8);
    ctx.textAlign = 'left';
  };

  const marginX = 48;
  const gap = 14;
  const cellW = (outW - marginX * 2 - gap * 6) / 7;

  // Fila superior
  const row1Y = 152;
  const row1H = 264;
  FMX_UPPER_SLOTS.forEach((slot, i) => {
    drawSlot(slot, marginX + i * (cellW + gap), row1Y, cellW, row1H);
  });

  // Fila central (4 bitewings centrats)
  const row2Y = row1Y + row1H + 26;
  const bwW = cellW * 1.18;
  const bwH = 220;
  const bwTotalW = bwW * 4 + gap * 3;
  const bwStartX = (outW - bwTotalW) / 2;
  FMX_BITEWING_SLOTS.forEach((slot, i) => {
    drawSlot(slot, bwStartX + i * (bwW + gap), row2Y, bwW, bwH);
  });

  // Fila inferior
  const row3Y = row2Y + bwH + 26;
  const row3H = 264;
  FMX_LOWER_SLOTS.forEach((slot, i) => {
    drawSlot(slot, marginX + i * (cellW + gap), row3Y, cellW, row3H);
  });

  const link = document.createElement('a');
  link.download = `FMX_18_${patientName.replace(/\s+/g, '_')}_${dateStr.replace(/\//g, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
