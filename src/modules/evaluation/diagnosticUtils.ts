/**
 * diagnosticUtils.ts
 * Utilitats de mesura real (mm / graus), presets clínics i dibuix
 * d'anotacions vectorials sobre el canvas del visor diagnòstic.
 */
import type { DiagnosticZone, DiagnosticZoneCategory, RadiographicImage } from '@/types';
import { DiagnosticLUT, getReceptorDimensionsMm } from '@/modules/xray-engine/ImageRenderer';

export interface NormPoint {
  /** Coordenades normalitzades [0..1] respecte a la imatge */
  x: number;
  y: number;
}

export interface DistanceMeasurement {
  id: string;
  type: 'distance';
  a: NormPoint;
  b: NormPoint;
  mm: number;
}

export interface AngleMeasurement {
  id: string;
  type: 'angle';
  /** Vèrtex de l'angle */
  vertex: NormPoint;
  a: NormPoint;
  b: NormPoint;
  degrees: number;
}

export type DiagnosticMeasurement = DistanceMeasurement | AngleMeasurement;

export interface DiagnosticPreset {
  id: string;
  label: string;
  description: string;
  windowLevel: number;
  windowWidth: number;
  gamma: number;
  sharpen: number;
  lut: DiagnosticLUT;
  invert?: boolean;
}

export const DIAGNOSTIC_PRESETS: DiagnosticPreset[] = [
  {
    id: 'standard',
    label: 'Estàndard',
    description: 'Equilibri Beer-Lambert general',
    windowLevel: 132,
    windowWidth: 236,
    gamma: 1.0,
    sharpen: 0.3,
    lut: 'grayscale',
    invert: false,
  },
  {
    id: 'caries',
    label: 'Càries',
    description: 'Alt contrast esmalt / dentina',
    windowLevel: 145,
    windowWidth: 160,
    gamma: 0.9,
    sharpen: 0.55,
    lut: 'grayscale',
    invert: false,
  },
  {
    id: 'endo',
    label: 'Endodòncia',
    description: 'Conductes radiculars i àpex',
    windowLevel: 118,
    windowWidth: 190,
    gamma: 1.25,
    sharpen: 0.5,
    lut: 'endodontic',
    invert: false,
  },
  {
    id: 'bone',
    label: 'Òssia',
    description: 'Cresta alveolar i lligament periodontal',
    windowLevel: 122,
    windowWidth: 175,
    gamma: 1.1,
    sharpen: 0.4,
    lut: 'bone',
    invert: false,
  },
];

export const LUT_OPTIONS: Array<{ id: DiagnosticLUT; label: string; swatch: string }> = [
  { id: 'grayscale', label: 'Grisos', swatch: 'linear-gradient(90deg,#0f172a,#94a3b8,#f8fafc)' },
  { id: 'endodontic', label: 'Endodòncia', swatch: 'linear-gradient(90deg,#1c1208,#d97706,#fef3c7)' },
  { id: 'caries', label: 'Càries', swatch: 'linear-gradient(90deg,#1e3a8a,#38bdf8,#fef08a)' },
  { id: 'bone', label: 'Òssia', swatch: 'linear-gradient(90deg,#042f2e,#14b8a6,#f0fdfa)' },
];

export function computeDistanceMm(
  a: NormPoint,
  b: NormPoint,
  image: RadiographicImage
): number {
  const { widthMm, heightMm } = getReceptorDimensionsMm(image.metadata.receptor);
  const dx = (b.x - a.x) * widthMm;
  const dy = (b.y - a.y) * heightMm;
  return Number(Math.sqrt(dx * dx + dy * dy).toFixed(1));
}

export function computeAngleDeg(
  vertex: NormPoint,
  a: NormPoint,
  b: NormPoint,
  image: RadiographicImage
): number {
  const { widthMm, heightMm } = getReceptorDimensionsMm(image.metadata.receptor);
  const v1x = (a.x - vertex.x) * widthMm;
  const v1y = (a.y - vertex.y) * heightMm;
  const v2x = (b.x - vertex.x) * widthMm;
  const v2y = (b.y - vertex.y) * heightMm;
  const len1 = Math.sqrt(v1x * v1x + v1y * v1y);
  const len2 = Math.sqrt(v2x * v2x + v2y * v2y);
  if (len1 < 1e-4 || len2 < 1e-4) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (len1 * len2)));
  return Number(((Math.acos(cos) * 180) / Math.PI).toFixed(1));
}

/** Dibuixa mesures confirmades i previsualitzacions temporals directament al canvas */
export function drawMeasurementsOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  measurements: DiagnosticMeasurement[],
  pendingPoints: NormPoint[],
  activeTool: 'distance' | 'angle' | 'pan' | 'loupe' | 'diagnose',
  hoverPoint: NormPoint | null,
  image: RadiographicImage
): void {
  ctx.save();
  ctx.font = 'bold 11px monospace';

  // Mesures guardades
  for (const m of measurements) {
    if (m.type === 'distance') {
      const x1 = m.a.x * width;
      const y1 = m.a.y * height;
      const x2 = m.b.x * width;
      const y2 = m.b.y * height;

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      drawEndpoint(ctx, x1, y1, '#38BDF8');
      drawEndpoint(ctx, x2, y2, '#38BDF8');
      drawPillLabel(ctx, (x1 + x2) / 2, (y1 + y2) / 2 - 12, `${m.mm.toFixed(1)} mm`, '#0284C7');
    } else {
      const vx = m.vertex.x * width;
      const vy = m.vertex.y * height;
      const ax = m.a.x * width;
      const ay = m.a.y * height;
      const bx = m.b.x * width;
      const by = m.b.y * height;

      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(vx, vy);
      ctx.lineTo(bx, by);
      ctx.stroke();

      drawEndpoint(ctx, vx, vy, '#F59E0B');
      drawEndpoint(ctx, ax, ay, '#FBBF24');
      drawEndpoint(ctx, bx, by, '#FBBF24');
      drawPillLabel(ctx, vx + 18, vy - 12, `${m.degrees.toFixed(1)}°`, '#B45309');
    }
  }

  // Previsualització interactiva mentre l'usuari clica punts
  if (activeTool === 'distance' && pendingPoints.length === 1 && hoverPoint) {
    const a = pendingPoints[0];
    const mm = computeDistanceMm(a, hoverPoint, image);
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(hoverPoint.x * width, hoverPoint.y * height);
    ctx.stroke();
    ctx.setLineDash([]);
    drawEndpoint(ctx, a.x * width, a.y * height, '#38BDF8');
    drawPillLabel(
      ctx,
      ((a.x + hoverPoint.x) / 2) * width,
      ((a.y + hoverPoint.y) / 2) * height - 12,
      `${mm.toFixed(1)} mm`,
      '#0369A1'
    );
  } else if (activeTool === 'angle' && pendingPoints.length >= 1) {
    const pts = hoverPoint ? [...pendingPoints, hoverPoint] : pendingPoints;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pts[0].x * width, pts[0].y * height);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x * width, pts[i].y * height);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    pendingPoints.forEach((p) => drawEndpoint(ctx, p.x * width, p.y * height, '#F59E0B'));
    if (pts.length === 3) {
      const deg = computeAngleDeg(pts[1], pts[0], pts[2], image);
      drawPillLabel(ctx, pts[1].x * width + 18, pts[1].y * height - 12, `${deg.toFixed(1)}°`, '#B45309');
    }
  }

  ctx.restore();
}

function drawEndpoint(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bg: string
) {
  const padX = 5;
  const tw = ctx.measureText(text).width;
  const bw = tw + padX * 2;
  const bh = 17;
  const bx = Math.max(2, Math.min(ctx.canvas.width - bw - 2, x - bw / 2));
  const by = Math.max(2, Math.min(ctx.canvas.height - bh - 2, y - bh / 2));

  ctx.fillStyle = bg;
  ctx.globalAlpha = 0.92;
  ctx.fillRect(bx, by, bw, bh);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX, by + bh / 2 + 0.5);
}

// ============================================
// MARQUES DIAGNÒSTIQUES INTERACTIVES (BLOC 6)
// ============================================

export interface DiagnosticMark {
  id: string;
  category: DiagnosticZoneCategory;
  x: number;
  y: number;
  /** Estat després de comprovar contra les zones reals */
  status?: 'pending' | 'hit' | 'false_positive';
  matchedZoneLabel?: string;
}

export const DIAGNOSTIC_CATEGORIES: Array<{
  id: DiagnosticZoneCategory;
  label: string;
  shortLabel: string;
  color: string;
}> = [
  { id: 'caries', label: 'Càries proximal', shortLabel: 'Càries', color: '#F97316' },
  { id: 'lesion', label: 'Lesió / quist periapical', shortLabel: 'Lesió', color: '#EF4444' },
  { id: 'bone_loss', label: 'Pèrdua òssia periodontal', shortLabel: 'Os', color: '#A855F7' },
  { id: 'restoration', label: 'Restauració / intervenció', shortLabel: 'Interv.', color: '#38BDF8' },
];

export interface DiagnosticGradeResult {
  marks: DiagnosticMark[];
  hits: number;
  misses: number;
  falsePositives: number;
  totalZones: number;
  missedZones: DiagnosticZone[];
  accuracy: number;
  normalConfirmed?: boolean;
}

/** Corregeix espacialment les marques de l'estudiant contra `diagnosticZones` reals */
export function gradeDiagnosticMarks(
  marks: DiagnosticMark[],
  zones: DiagnosticZone[]
): DiagnosticGradeResult {
  const matchedZoneIds = new Set<string>();

  const gradedMarks: DiagnosticMark[] = marks.map((mark) => {
    let bestZone: DiagnosticZone | null = null;
    let bestDist = Infinity;

    for (const z of zones) {
      if (z.category !== mark.category) continue;
      if (matchedZoneIds.has(z.id)) continue;
      const d = Math.hypot(mark.x - z.x, mark.y - z.y);
      if (d <= z.radius && d < bestDist) {
        bestDist = d;
        bestZone = z;
      }
    }

    if (bestZone) {
      matchedZoneIds.add(bestZone.id);
      return { ...mark, status: 'hit', matchedZoneLabel: bestZone.label };
    }
    return { ...mark, status: 'false_positive', matchedZoneLabel: undefined };
  });

  const missedZones = zones.filter((z) => !matchedZoneIds.has(z.id));
  const hits = gradedMarks.filter((m) => m.status === 'hit').length;
  const falsePositives = gradedMarks.filter((m) => m.status === 'false_positive').length;
  const misses = missedZones.length;

  let accuracy = 100;
  if (zones.length === 0) {
    accuracy = falsePositives === 0 ? 100 : Math.max(0, 100 - falsePositives * 35);
  } else {
    const denom = zones.length + falsePositives * 0.5;
    accuracy = Math.round(Math.max(0, Math.min(100, (hits / denom) * 100)));
  }

  return {
    marks: gradedMarks,
    hits,
    misses,
    falsePositives,
    totalZones: zones.length,
    missedZones,
    accuracy,
  };
}

/** Dibuixa les marques de l'usuari i, opcionalment, pistes per a les zones no trobades */
export function drawDiagnosticMarksOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  marks: DiagnosticMark[],
  missedZones: DiagnosticZone[],
  showHints: boolean
): void {
  ctx.save();
  ctx.font = 'bold 10px monospace';

  // Pistes per a troballes reals no detectades
  if (showHints && missedZones.length > 0) {
    for (const z of missedZones) {
      const cx = z.x * width;
      const cy = z.y * height;
      const r = Math.max(16, z.radius * Math.min(width, height) * 0.62);

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      drawPillLabel(ctx, cx, cy - r - 10, z.label, '#B45309');
    }
  }

  // Marques col·locades per l'alumne
  marks.forEach((mark, idx) => {
    const meta = DIAGNOSTIC_CATEGORIES.find((c) => c.id === mark.category);
    const baseColor = meta?.color ?? '#38BDF8';
    const ringColor =
      mark.status === 'hit'
        ? '#10B981'
        : mark.status === 'false_positive'
          ? '#EF4444'
          : baseColor;

    const cx = mark.x * width;
    const cy = mark.y * height;

    ctx.strokeStyle = ringColor;
    ctx.fillStyle = ringColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.18;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Punt central
    ctx.beginPath();
    ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();

    const tag =
      mark.status === 'hit'
        ? `✓ ${meta?.shortLabel ?? ''}`
        : mark.status === 'false_positive'
          ? `✗ ${meta?.shortLabel ?? ''}`
          : `${idx + 1}. ${meta?.shortLabel ?? ''}`;
    drawPillLabel(ctx, cx, cy + 20, tag, ringColor);
  });

  ctx.restore();
}

