/**
 * RadiographSynthesizer.ts (v2.0)
 * Síntesi procedural realista d'una radiografia dental intraoral (100 % CPU).
 *
 * Model físic Beer-Lambert acumulatiu amb anatomia millorada:
 * - Corona amb unió amelodentinària (DEJ) nítida, cúspides orgàniques i cremada
 *   cervical (*cervical burnout*) sota la línia amelocimentària (CEJ).
 * - Intervencions prèvies diferenciades tant a la dent objectiu com a les veïnes:
 *   amalgama (alta radiopacitat amb bisell), composite (radiopacitat moderada +
 *   base radiolúcida), corona total, endodòncia (gutaperxa als conductes),
 *   pern intraradicular i implant de titani roscat osteointegrat (sense PDL).
 * - Os alveolar trabecular multi-escala amb septes interdentals, làmina dura,
 *   pèrdua òssia periodontal horitzontal i defectes angulars localitzats.
 * - Desenfocament direccional real per moviment quan el confort cau.
 * - Retorn exacte de `diagnosticZones` normalitzades [0..1] per al visor interactiu.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import type { DiagnosticZone, Restoration } from '@/types';

// ============================================================
// COEFICIENTS D'ATENUACIÓ EFECTIUS (per mm)
// ============================================================
const MU = {
  air: 0.0,
  soft: 0.16,
  pulp: 0.16,
  caries: 0.22,
  lesion: 0.18,
  boneTrabecular: 0.62,
  dentin: 0.84,
  boneCortical: 1.05,
  enamel: 1.32,
  composite: 1.95,
  guttaPercha: 3.15,
  titanium: 3.65,
  metal: 5.2,
} as const;

const BONE_THICKNESS = 4.2;
const SOFT_TISSUE_THICKNESS = 8.5;
// Escala d'atenuació (valor d'AI Studio). Motiu clínic: el rang radiopac superior
// (~195–255) queda reservat per a l'amalgama, els metalls i els implants, de
// manera que la restauració metàl·lica es vegi clarament més blanca que l'esmalt
// sa i no se solapin: l'esmalt (μ≈1,32) es queda a la banda de teixit dur i el
// metall (μ≈5,2) i el titani (μ≈3,65) són els únics que arriben a la banda alta.
// Amb un A_MAX més baix (p. ex. 11) l'esmalt saturava i deixava de distingir-se
// de l'amalgama. Invariant que fixen els tests de contrast d'XRayEngine.test.ts.
const A_MAX = 15.8;
const BLACK_LIFT = 14;

type ToothKind = 'incisor' | 'canine' | 'premolar' | 'molar';

interface RootSpec {
  offset: number;
  lengthFactor: number;
  curve: number;
  radius: number;
}

interface ToothShape {
  kind: ToothKind;
  hc: number;
  hr: number;
  wc: number;
  wr: number;
  cusps: 0 | 1 | 2;
  cuspDepth: number;
  enamel: number;
  furcation: number;
  roots: RootSpec[];
  chamberWidth: number;
  chamberHeight: number;
}

export interface FindingSpec {
  type: string;
  size: number;
}

export interface ToothInterventionSpec {
  fdi: string;
  restorationType?: Restoration['type'];
  endodontic?: boolean;
}

export interface RadiographOptions {
  width: number;
  height: number;
  tooth: string;
  requestType: string;
  technique: string;
  verticalError: number;
  horizontalError: number;
  centeringX: number;
  centeringY: number;
  exposureRatio: number;
  receptorTolerance: number;
  hasRestoration: boolean;
  /** Intervencions reals (target + adjacents) de l'odontograma del pacient */
  toothInterventions?: ToothInterventionSpec[];
  /** Pèrdua òssia alveolar horitzontal (mm) per periodontitis */
  boneLossMm?: number;
  /** Densitat trabecular de l'os (0.45..1.0) */
  trabecularDensity?: number;
  /** Gruix relatiu cortical (0.3..0.8) */
  corticalThickness?: number;
  /** Artefacte de moviment (0 = immòbil, 1 = moviment sever) */
  motionAmount?: number;
  findings: FindingSpec[];
  seed?: number;
}

export interface HistogramStats {
  min: number;
  max: number;
  mean: number;
  stdDev: number;
  darkFraction: number;
  brightFraction: number;
}

export interface SynthesizedRadiograph {
  pixelData: Uint8Array;
  width: number;
  height: number;
  stats: HistogramStats;
  diagnosticZones: DiagnosticZone[];
  motionBlurApplied: boolean;
  boneLossMm: number;
}

// ============================================================
// SOROLL DETERMINISTA (value noise)
// ============================================================
function hash2(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ============================================================
// MORFOLOGIA DENTAL
// ============================================================
export function toothKindFromFdi(tooth: string): ToothKind {
  const n = Number(tooth.split('.')[1] ?? '6');
  if (n <= 2) return 'incisor';
  if (n === 3) return 'canine';
  if (n <= 5) return 'premolar';
  return 'molar';
}

function isUpperFdi(tooth: string): boolean {
  const q = Number(tooth.split('.')[0] ?? '1');
  return q === 1 || q === 2;
}

function describeTooth(kind: ToothKind, upper: boolean): ToothShape {
  switch (kind) {
    case 'incisor':
      return {
        kind,
        hc: 10.2,
        hr: 13.5,
        wc: 8.3,
        wr: 5.3,
        cusps: 0,
        cuspDepth: 0.45,
        enamel: 1.32,
        furcation: 0,
        roots: [{ offset: 0, lengthFactor: 1, curve: 0.75, radius: 2.95 }],
        chamberWidth: 0.42,
        chamberHeight: 0.25,
      };
    case 'canine':
      return {
        kind,
        hc: 9.8,
        hr: 15.8,
        wc: 7.6,
        wr: 5.0,
        cusps: 1,
        cuspDepth: 1.75,
        enamel: 1.36,
        furcation: 0,
        roots: [{ offset: 0, lengthFactor: 1, curve: 1.1, radius: 2.85 }],
        chamberWidth: 0.39,
        chamberHeight: 0.24,
      };
    case 'premolar':
      return {
        kind,
        hc: 8.3,
        hr: 13.8,
        wc: 7.1,
        wr: 4.5,
        cusps: 2,
        cuspDepth: 1.05,
        enamel: 1.4,
        furcation: upper ? 2.8 : 0,
        roots: upper
          ? [
              { offset: -1.05, lengthFactor: 0.94, curve: -0.5, radius: 1.98 },
              { offset: 1.05, lengthFactor: 1.0, curve: 0.4, radius: 2.02 },
            ]
          : [{ offset: 0, lengthFactor: 1, curve: 1.2, radius: 2.45 }],
        chamberWidth: 0.42,
        chamberHeight: 0.21,
      };
    case 'molar':
    default:
      return {
        kind: 'molar',
        hc: 7.5,
        hr: 13.3,
        wc: 10.1,
        wr: 6.3,
        cusps: 2,
        cuspDepth: 1.28,
        enamel: 1.46,
        furcation: 3.1,
        roots: upper
          ? [
              { offset: -2.1, lengthFactor: 0.9, curve: -0.95, radius: 2.35 },
              { offset: 2.1, lengthFactor: 0.9, curve: 0.95, radius: 2.35 },
              { offset: 0.1, lengthFactor: 1.06, curve: 0.25, radius: 2.3 },
            ]
          : [
              { offset: -1.98, lengthFactor: 1.0, curve: -1.35, radius: 2.4 },
              { offset: 1.98, lengthFactor: 0.96, curve: 0.95, radius: 2.38 },
            ],
        chamberWidth: 0.5,
        chamberHeight: 0.22,
      };
  }
}

function occlusalTop(shape: ToothShape, u: number): number {
  const half = shape.wc / 2;
  const t = Math.min(1, Math.abs(u) / half);
  if (shape.cusps === 0) return shape.hc - shape.cuspDepth * t * t;
  if (shape.cusps === 1) return shape.hc - shape.cuspDepth * Math.pow(t, 1.45);
  // Perfil cúspide-fossa lleugerament asimètric i natural
  const asym = Math.sin((Math.PI * (u + 0.3)) / half);
  return shape.hc - shape.cuspDepth * (0.95 - Math.abs(asym) * 0.92);
}

function crownHalfWidth(shape: ToothShape, v: number): number {
  const a = shape.wc / 2;
  const vc = shape.hc * 0.48;
  const b = shape.hc * 0.62;
  const q = (v - vc) / b;
  // Constricció cervical subtil al coll CEJ
  const cervicalPinch = v < shape.hc * 0.22 ? 0.88 + 0.12 * (v / (shape.hc * 0.22)) : 1.0;
  return a * cervicalPinch * Math.sqrt(Math.max(0.05, 1 - 0.62 * q * q));
}

// ============================================================
// GEOMETRIA DE LA DENTICIÓ
// ============================================================
interface ToothInstance {
  xc: number;
  shape: ToothShape;
  isTarget: boolean;
  fdi: string;
  restorationType?: Restoration['type'];
  endodontic: boolean;
}

function clampFdiNumber(n: number): number {
  return Math.max(1, Math.min(8, n));
}

function buildDentition(
  tooth: string,
  hasRestoration: boolean,
  interventions: ToothInterventionSpec[],
  widthMm: number,
  overlapMm: number
): ToothInstance[] {
  const upper = isUpperFdi(tooth);
  const quadrant = Number(tooth.split('.')[0] ?? '1');
  const targetN = Number(tooth.split('.')[1] ?? '6');
  const list: ToothInstance[] = [];
  const map = new Map<string, ToothInterventionSpec>();
  for (const item of interventions) {
    map.set(item.fdi, item);
  }

  const make = (n: number): ToothShape =>
    describeTooth(toothKindFromFdi(`${quadrant}.${clampFdiNumber(n)}`), upper);

  const targetSpec = map.get(tooth);
  const targetShape = make(targetN);
  list.push({
    xc: 0,
    shape: targetShape,
    isTarget: true,
    fdi: tooth,
    restorationType: targetSpec?.restorationType ?? (hasRestoration ? 'amalgam' : undefined),
    endodontic: Boolean(targetSpec?.endodontic),
  });

  for (const dir of [1, -1]) {
    let prev = targetShape;
    let prevX = 0;
    for (let step = 1; step <= 2; step++) {
      const n = targetN + dir * step;
      if (n < 1 || n > 8) break;
      const fdi = `${quadrant}.${n}`;
      const shape = make(n);
      const gap = Math.max(-2.2, 0.36 - overlapMm);
      const xc = prevX + dir * ((prev.wc + shape.wc) / 2 + gap);
      if (Math.abs(xc) > widthMm / 2 + shape.wc * 0.4) break;
      const spec = map.get(fdi);
      list.push({
        xc,
        shape,
        isTarget: false,
        fdi,
        restorationType: spec?.restorationType,
        endodontic: Boolean(spec?.endodontic),
      });
      prev = shape;
      prevX = xc;
    }
  }
  return list.sort((a, b) => a.xc - b.xc);
}

// ============================================================
// AVALUACIÓ ANATÒMICA D'UN PÍXEL
// ============================================================
function implantAttenuation(shape: ToothShape, u: number, v: number): number {
  const half = shape.wc / 2;
  const fixtureTop = -0.3;
  const fixtureLen = Math.min(12.2, shape.hr * 0.9);
  const fixtureBottom = fixtureTop - fixtureLen;

  // Corona protèsica sobre l'implant (ceràmica densa, clarament més suau que el pilar metàl·lic)
  if (v >= 0) {
    const vTop = occlusalTop(shape, u);
    if (v <= vTop && Math.abs(u) < half) {
      const hw = crownHalfWidth(shape, v) * 0.96;
      if (Math.abs(u) < hw) {
        const e = Math.sqrt(Math.max(0, 1 - (u / hw) * (u / hw)));
        const crownA = 9.4 + 2.2 * e;
        // Nucli / pilar intern més radiopac
        const coreW = hw * 0.44;
        if (Math.abs(u) < coreW && v < shape.hc * 0.56) {
          return 14.2 + 0.9 * Math.sqrt(Math.max(0, 1 - (u / coreW) ** 2));
        }
        return crownA;
      }
    }
  }

  // Coll transmucós i pilar protèsic (abutment de titani molt marcat)
  if (v < 0.2 && v > -1.35) {
    const aw = Math.min(2.3, shape.wr * 0.42);
    if (Math.abs(u) < aw) {
      const e = Math.sqrt(Math.max(0, 1 - (u / aw) * (u / aw)));
      return 12.6 + 2.6 * e;
    }
  }

  // Cos roscat de titani (crestes marcades vs valls per llegir clarament el pas de rosca)
  if (v <= fixtureTop && v >= fixtureBottom) {
    const t = (fixtureTop - v) / fixtureLen;
    const baseR = Math.min(2.35, shape.wr * 0.42) * (1 - 0.16 * t);
    const thread = Math.sin((v * 2 * Math.PI) / 0.85);
    const threadR = baseR + (thread > 0 ? 0.36 * thread : -0.14 * Math.abs(thread));
    if (Math.abs(u) < threadR) {
      const cyl = Math.sqrt(Math.max(0, threadR * threadR - u * u)) / threadR;
      const grooveContrast = thread > 0 ? 1.8 * thread : -0.8 * Math.abs(thread);
      return 11.4 + 2.3 * cyl + grooveContrast;
    }
  }
  return 0;
}

function toothAttenuation(
  shape: ToothShape,
  u: number,
  v: number,
  endodontic: boolean,
  restorationType?: Restoration['type']
): { a: number; isImplant: boolean } {
  if (restorationType === 'implant') {
    return { a: implantAttenuation(shape, u, v), isImplant: true };
  }

  let enamel = 0;
  let dentin = 0;
  let pulp = 0;
  let extra = 0;
  const half = shape.wc / 2;

  // ---------- Corona ----------
  if (v >= 0) {
    const vTop = occlusalTop(shape, u);
    if (v <= vTop && Math.abs(u) < half) {
      const hw = crownHalfWidth(shape, v);
      if (Math.abs(u) < hw) {
        const e = Math.sqrt(Math.max(0, 1 - (u / hw) * (u / hw)));
        const tTop = Math.min(1, Math.max(0, (vTop - v) / Math.max(1.2, shape.hc * 0.35)));
        const taperZ = 0.48 + 0.52 * tTop;
        const tCervical = 0.58 + 0.42 * Math.min(1, v / Math.max(0.8, shape.hc * 0.28));
        const total = shape.wc * 0.92 * e * taperZ * tCervical;

        // Capa d'esmalt més marcada a la vora tangencial (DEJ ben definida)
        const bump = 0.58 + 1.05 * Math.exp(-Math.pow((e - 0.76) / 0.22, 2));
        enamel = Math.min(total * 0.86, 2 * shape.enamel * bump);

        // Cambra pulpar (ben diferenciada en fosc si no hi ha endodòncia)
        const cw = half * shape.chamberWidth;
        const ch = shape.hc * shape.chamberHeight;
        const vc = shape.hc * 0.29;
        const qp = (u / cw) * (u / cw) + ((v - vc) / ch) * ((v - vc) / ch);
        if (qp < 1) {
          if (endodontic) {
            // Cambra segellada amb ciment/composite radioopac (gris molt clar)
            extra += 2.6 * Math.sqrt(1 - qp);
          } else {
            // Substituïm part d'esmalt i dentina perquè la cambra pulpar quedi radiolúcida real
            const pulpDepth = Math.min(total * 0.72, 2.8 * shape.wc * 0.14 * Math.sqrt(1 - qp));
            pulp = pulpDepth;
            extra -= 2.2 * Math.sqrt(1 - qp);
          }
        }
        dentin = Math.max(0, total - enamel - pulp);

        // Cremada cervical subtil a la zona mesial/distal propera al CEJ
        if (v < 1.35 && Math.abs(u) > hw * 0.72) {
          const cb = (1 - v / 1.35) * ((Math.abs(u) - hw * 0.72) / (hw * 0.28));
          extra -= cb * 1.15;
        }
      }
    }
  }

  // ---------- Coll / furca ----------
  if (v < 0 && shape.furcation > 0 && v > -shape.furcation) {
    const hw = shape.wr / 2;
    const e = Math.sqrt(Math.max(0, 1 - (u / hw) * (u / hw)));
    const total = shape.wr * 0.74 * e;
    const canal = Math.min(total, shape.wr * 0.16 * e * e);
    dentin += Math.max(0, total - canal);
    if (endodontic) {
      extra += 8.6 * e;
    } else {
      pulp += canal;
    }
  }

  // ---------- Arrels + conductes + endodòncia + pern ----------
  if (v < 0) {
    shape.roots.forEach((root, rootIdx) => {
      const start = shape.furcation > 0 ? shape.furcation : 0;
      const depth = -v - start;
      const len = shape.hr * root.lengthFactor;
      if (depth < 0 || depth > len) return;
      const t = depth / len;
      const centerU = root.offset + root.curve * t * t;
      const r = root.radius * (1 - 0.82 * Math.pow(t, 1.22));
      const dw = u - centerU;
      if (Math.abs(dw) >= r) return;
      const inside = Math.sqrt(r * r - dw * dw);
      const total = 2 * inside;
      const rc = Math.max(0.24, r * (endodontic ? 0.28 : 0.22));

      if (Math.abs(dw) < rc) {
        const canalDepth = 2 * Math.sqrt(rc * rc - dw * dw);
        const w = Math.sqrt(Math.max(0, 1 - (dw / rc) * (dw / rc)));
        dentin += Math.max(0, total - canalDepth);
        if (endodontic && t < 0.96) {
          // Gutaperxa ben condensada (molt brillant) o pern metàl·lic (blanc pur!)
          const isPostCanal = restorationType === 'post' && rootIdx === 0 && t < 0.58;
          extra += (isPostCanal ? 14.5 : 9.8) * w;
        } else {
          pulp += canalDepth;
          extra -= 1.05 * w;
        }
      } else {
        dentin += total;
      }
    });
  }

  const a = enamel * MU.enamel + dentin * MU.dentin + pulp * MU.pulp + extra;
  return { a, isImplant: false };
}

function rootMargin(shape: ToothShape, u: number, v: number): number {
  if (v >= 0) return Infinity;
  let best = Infinity;
  if (shape.furcation > 0 && v > -shape.furcation) {
    best = Math.min(best, Math.abs(u) - shape.wr / 2);
  }
  for (const root of shape.roots) {
    const start = shape.furcation > 0 ? shape.furcation : 0;
    const depth = -v - start;
    const len = shape.hr * root.lengthFactor;
    if (depth < 0 || depth > len) continue;
    const t = depth / len;
    const centerU = root.offset + root.curve * t * t;
    const r = root.radius * (1 - 0.82 * Math.pow(t, 1.22));
    best = Math.min(best, Math.abs(u - centerU) - r);
  }
  return best;
}

// ============================================================
// OS ALVEOLAR, PERIODONTITIS I REFERÈNCIES ANATÒMIQUES
// ============================================================
interface BoneParams {
  baseCrestV: number;
  boneLossMm: number;
  trabDensity: number;
  corticalScale: number;
  trabSeed: number;
  sinus: boolean;
  sinusFloorV: number;
  canal: boolean;
  canalV: number;
  upper: boolean;
  septumCenters: number[];
  isAnterior: boolean;
  verticalDefectX: number | null;
}

/** Alçada real de la cresta alveolar en un punt horitzontal x (inclou septes i defectes verticals) */
function localCrestV(x: number, params: BoneParams): number {
  let crest = params.baseCrestV - params.boneLossMm;

  // Septe interdental més punxegut en anteriors i pla en molars sans
  if (params.boneLossMm < 2.2) {
    let minDist = Infinity;
    for (const sx of params.septumCenters) {
      minDist = Math.min(minDist, Math.abs(x - sx));
    }
    if (minDist < 1.8) {
      const peak = params.isAnterior ? 1.15 : 0.45;
      crest += peak * (1 - minDist / 1.8) * (1 - params.boneLossMm / 3.0);
    }
  } else {
    // En periodontitis moderada-severa, la cresta queda aplanada/irregular
    crest += (valueNoise(x / 2.2, 1.3, params.trabSeed + 19) - 0.5) * 0.9;
  }

  // Defecte angular vertical localitzat en lesions o pèrdua òssia important
  if (params.verticalDefectX !== null) {
    const d = Math.abs(x - params.verticalDefectX);
    if (d < 2.8) {
      crest -= (1 - d / 2.8) * Math.min(3.2, 1.1 + params.boneLossMm * 0.4);
    }
  }

  return crest;
}

function boneAttenuation(x: number, v: number, params: BoneParams): number {
  const crest = localCrestV(x, params);
  if (v > crest) return 0;

  // Textura trabecular orgànica de dues escales
  const n1 = valueNoise(x / 1.1, v / 0.72, params.trabSeed);
  const n2 = valueNoise(x / 0.46 + 13.7, v / 0.46 - 4.2, params.trabSeed + 7);
  const n3 = valueNoise(x / 0.25 - 6.1, v / 0.25 + 9.4, params.trabSeed + 41);

  let factor = (0.76 + 0.34 * n1) * (0.78 + 0.36 * params.trabDensity);
  // Xarxa trabecular fina (trabècules clares / espais medul·lars foscos)
  const ridge = Math.exp(-Math.pow((n2 - 0.5) / 0.075, 2));
  factor -= 0.28 * ridge;
  factor += (n3 - 0.5) * 0.14;
  factor = Math.max(0.36, factor);

  // Làmina dura crestal (s'esborra parcialment amb periodontitis severa)
  const dBoneCrest = crest - v;
  const crestIntact = Math.max(0.22, 1 - params.boneLossMm * 0.16);
  if (dBoneCrest < 0.85) {
    return MU.boneCortical * BONE_THICKNESS * (0.48 + 0.42 * crestIntact) * params.corticalScale;
  }

  const mu = MU.boneTrabecular * factor;

  // Sòl del si maxil·lar (cortical nítida corbada)
  if (params.sinus) {
    const floorY = params.sinusFloorV + 0.014 * x * x;
    if (v < floorY - 0.52) return 0.42;
    if (v < floorY + 0.58) {
      return MU.boneCortical * BONE_THICKNESS * 0.68 * params.corticalScale;
    }
  }

  // Conducte mandibular inferior (banda fosca amb cortical superior i inferior)
  if (params.canal) {
    const d = Math.abs(v - params.canalV + 0.008 * x * x);
    if (d < 1.05) return 0.52;
    if (d < 1.85) return MU.boneCortical * BONE_THICKNESS * 0.52 * params.corticalScale;
  }

  return mu * BONE_THICKNESS;
}

// ============================================================
// INTERVENCIONS PRÈVIES I PATOLOGIES
// ============================================================
/**
 * Substitueix el teixit dental natural dins la cavitat preparada per la
 * radioopacitat real del material restaurador:
 * - Amalgam: blanc calcari intens (252–255) amb parets rectes classe I / classe II
 * - Composite: més brillant que l'esmalt (196–210) però clarament menys que el metall, amb fina línia adhesiva
 * - Corona total (PFM): casquet exterior blanc molt intens + munyó intern més suau + línia d'acabat al CEJ
 * - Pern + corona: corona opaca + munyó reforçat + pern metàl·lic blanc pur
 */
function applyRestorationToAtten(
  baseToothA: number,
  u: number,
  v: number,
  shape: ToothShape,
  type: Restoration['type'] | undefined,
  fdi: string
): number {
  if (!type || type === 'implant') return baseToothA;

  const top = occlusalTop(shape, u);
  const hw = crownHalfWidth(shape, v);
  const hashByte = fdi.charCodeAt(0) * 31 + fdi.charCodeAt(fdi.length - 1) * 17;
  const side = hashByte % 2 === 0 ? 1 : -1;

  if (type === 'crown') {
    if (v >= 0.4 && v <= top && Math.abs(u) < hw) {
      const distTop = top - v;
      const distSide = hw - Math.abs(u);
      const isOuterCoping = distTop < 1.55 || distSide < 1.05;
      if (isOuterCoping) {
        // Casquet metàl·lic/ceràmic molt radiopac amb marge nítid al CEJ
        return 15.9;
      }
      // Línia fina de ciment sota el casquet
      if (distTop < 1.85 || distSide < 1.32) {
        return Math.min(baseToothA, 7.6);
      }
      // Munyó dentinari preparat dins la corona (clar contrast respecte a la capa externa!)
      return 9.8 + (baseToothA > 9 ? 0.5 : 0);
    }
    return baseToothA;
  }

  if (type === 'post') {
    if (v >= 0.35 && v <= top && Math.abs(u) < hw * 0.96) {
      const distTop = top - v;
      const distSide = hw * 0.96 - Math.abs(u);
      if (distTop < 1.35 || distSide < 0.95) {
        return 15.8;
      }
      if (Math.abs(u) < shape.wc * 0.14 && v < shape.hc * 0.68) {
        // Espiga del pern intraradicular metàl·lic dins del munyó
        return 17.2;
      }
      return 12.2;
    }
    return baseToothA;
  }

  if (type === 'composite') {
    // Restauració estètica arrodonida (més clara que l'esmalt, menys opaca que amalgama)
    const isClassII = (shape.kind === 'molar' || shape.kind === 'premolar') && hashByte % 3 !== 0;
    const cx = isClassII ? side * shape.wc * 0.18 : 0;
    const boxW = isClassII ? shape.wc * 0.28 : shape.wc * 0.25;
    const depth = shape.hc * 0.34;
    if (v > top - depth && v <= top + 0.1) {
      const norm = Math.sqrt(Math.pow((u - cx) / boxW, 2) + Math.pow((top - v) / depth, 2));
      if (norm < 1.0) {
        if (norm > 0.87) {
          // Fina interfase radiolúcida d'adhesiu/base
          return 6.8;
        }
        return 11.2 + 0.6 * (1 - norm);
      }
    }
    return baseToothA;
  }

  // 'amalgam': restauració metàl·lica inconfusible (blanc calcari pur amb marges afilats)
  const isPosterior = shape.kind === 'molar' || shape.kind === 'premolar';
  const occHalfW = shape.wc * 0.28;
  const occDepth = shape.hc * 0.29;
  const inOcclusal = Math.abs(u) <= occHalfW && v >= top - occDepth && v <= top + 0.15;

  // Caixa proximal classe II (MO o DO) en molars/premolars
  const boxInner = side * shape.wc * 0.16;
  const boxOuter = side * (hw + 0.15);
  const minX = Math.min(boxInner, boxOuter);
  const maxX = Math.max(boxInner, boxOuter);
  const boxBottom = shape.hc * 0.34;
  const inProximalBox =
    isPosterior &&
    v >= boxBottom &&
    v <= top + 0.1 &&
    u >= minX &&
    u <= maxX &&
    Math.abs(u) <= hw + 0.05;

  if (inOcclusal || inProximalBox) {
    // Petita vora anti-aliasing de 0.15 mm perquè el metall sembli tallat a bisturí però natural
    const dOcc = Math.min(occHalfW - Math.abs(u), v - (top - occDepth));
    const dBox = inProximalBox ? Math.min(Math.abs(u - boxInner), v - boxBottom) : -1;
    const edge = Math.max(inOcclusal ? dOcc : -1, dBox);
    const blend = Math.max(0, Math.min(1, edge / 0.22));
    const amalgamA = 17.6;
    return baseToothA * (1 - blend) + amalgamA * blend;
  }

  return baseToothA;
}

function targetPathology(
  u: number,
  v: number,
  shape: ToothShape,
  caries: FindingSpec | undefined,
  lesion: FindingSpec | undefined
): number {
  let delta = 0;
  if (caries) {
    // Falca triangular radiolúcida a la cara proximal sota el punt de contacte
    const cx = shape.wc / 2 - 0.42;
    const cy = shape.hc * 0.52;
    const r = Math.max(0.65, caries.size * 0.68);
    const d = Math.sqrt((u - cx) ** 2 + ((v - cy) * 1.32) ** 2);
    if (d < r) {
      const w = 1 - d / r;
      delta -= w * (MU.enamel - MU.caries) * 1.5;
      delta -= w * (MU.dentin - MU.caries) * 0.95;
    }
  }
  if (lesion) {
    // Lesió / quist periapical radiolúcid arrodonit a l'àpex
    const r = Math.max(1.5, lesion.size * 1.6);
    const apexV = -(shape.hr + 0.55);
    for (const root of shape.roots) {
      const apexU = root.offset + root.curve;
      const d = Math.sqrt((u - apexU) ** 2 + (v - apexV) ** 2);
      if (d < r) {
        const w = Math.sqrt(Math.max(0, 1 - (d / r) ** 2));
        delta -= w * MU.boneTrabecular * BONE_THICKNESS * 0.85;
      } else if (d < r + 0.45 && lesion.type === 'cyst') {
        // Anell cortical fi típic d'un quist radicular
        delta += 0.72 * (1 - (d - r) / 0.45);
      }
    }
  }
  return delta;
}

// ============================================================
// DESENFOCAMENT DIRECCIONAL PER MOVIMENT
// ============================================================
function applyMotionBlur(pixels: Uint8Array, width: number, height: number, amount: number): Uint8Array<ArrayBuffer> {
  const radius = Math.max(1, Math.min(6, Math.round(amount * 5)));
  const out = new Uint8Array(pixels.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let count = 0;
      for (let k = -radius; k <= radius; k++) {
        const sx = x + k;
        const sy = y + Math.round(k * 0.35);
        if (sx >= 0 && sx < width && sy >= 0 && sy < height) {
          sum += pixels[sy * width + sx];
          count++;
        }
      }
      out[y * width + x] = Math.round(sum / (count || 1));
    }
  }
  return out;
}

// ============================================================
// ESTADÍSTIQUES D'HISTOGRAMA
// ============================================================
export function computeHistogramStats(pixels: Uint8Array): HistogramStats {
  let min = 255;
  let max = 0;
  let sum = 0;
  let sumSq = 0;
  let dark = 0;
  let bright = 0;
  for (let i = 0; i < pixels.length; i++) {
    const v = pixels[i];
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
    sumSq += v * v;
    if (v < 45) dark++;
    if (v > 195) bright++;
  }
  const n = pixels.length || 1;
  const mean = sum / n;
  const variance = Math.max(0, sumSq / n - mean * mean);
  return {
    min,
    max,
    mean,
    stdDev: Math.sqrt(variance),
    darkFraction: dark / n,
    brightFraction: bright / n,
  };
}

// ============================================================
// SÍNTESI PRINCIPAL
// ============================================================
export function synthesizeRadiograph(opts: RadiographOptions): SynthesizedRadiograph {
  const { width, height } = opts;
  const upper = isUpperFdi(opts.tooth);
  const bitewing = opts.technique === 'bitewing' || opts.requestType === 'bitewing';
  const occlusal = opts.requestType === 'occlusal';

  const heightMm = bitewing ? 30 : occlusal ? 40 : 34;
  const widthMm = (heightMm * width) / height;

  const elong = opts.verticalError < -5 ? 1 + Math.min(30, -opts.verticalError) * 0.012 : 1;
  const foreshort = opts.verticalError > 5 ? 1 - Math.min(30, opts.verticalError) * 0.01 : 1;
  const vScale = Math.max(0.62, Math.min(1.4, elong * foreshort));
  const overlapMm =
    Math.abs(opts.horizontalError) > 3 ? Math.min(4, (Math.abs(opts.horizontalError) - 3) * 0.5) : 0;

  const seed =
    opts.seed ??
    hashString(`${opts.tooth}|${opts.requestType}|${opts.verticalError}|${opts.horizontalError}`);

  const dentition = buildDentition(
    opts.tooth,
    opts.hasRestoration,
    opts.toothInterventions ?? [],
    widthMm,
    overlapMm
  );
  const targetInst = dentition.find((t) => t.isTarget) ?? dentition[0];
  const targetShape = targetInst?.shape ?? describeTooth('molar', upper);
  const tallTooth = Math.max(...dentition.map((t) => t.shape.hc + t.shape.hr));

  const upperCej = bitewing
    ? heightMm * 0.25
    : Math.min(
        heightMm - targetShape.hc - 1.0,
        Math.max(1.5 + tallTooth, heightMm * 0.5 + targetShape.hc * 0.3)
      );
  const lowerCej = bitewing ? heightMm * 0.75 : targetShape.hc + 1.0;

  const trabSeed = 31 + (seed % 997);
  const boneLossMm = Math.max(0, Math.min(6.2, opts.boneLossMm ?? 0));
  const trabDensity = opts.trabecularDensity ?? 0.75;
  const corticalScale = 0.8 + ((opts.corticalThickness ?? 0.5) - 0.3) * 0.55;

  const findings = opts.findings;
  const caries = findings.find((f) => f.type === 'caries');
  const lesion = findings.find(
    (f) => f.type === 'cyst' || f.type === 'abscess' || f.type === 'resorption'
  );

  // Centres dels septes interdentals entre dents adjacents
  const septumCenters: number[] = [];
  for (let i = 0; i < dentition.length - 1; i++) {
    septumCenters.push((dentition[i].xc + dentition[i + 1].xc) / 2);
  }

  const boneParams: BoneParams = {
    baseCrestV: -1.15,
    boneLossMm,
    trabDensity,
    corticalScale,
    trabSeed,
    sinus: upper && !bitewing && targetShape.kind === 'molar',
    sinusFloorV: -(targetShape.hr * 0.82 + 3.6),
    canal: !upper && !bitewing && targetShape.kind === 'molar',
    canalV: -(targetShape.hr + 2.4),
    upper,
    septumCenters,
    isAnterior: targetShape.kind === 'incisor' || targetShape.kind === 'canine',
    verticalDefectX: boneLossMm >= 2.2 && septumCenters.length > 0 ? septumCenters[0] : null,
  };

  const atten = new Float32Array(width * height);
  const xMmCache = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    xMmCache[x] = ((x + 0.5) / width - 0.5) * widthMm;
  }

  for (let y = 0; y < height; y++) {
    const yMm = ((y + 0.5) / height) * heightMm;
    for (let x = 0; x < width; x++) {
      const xMm = xMmCache[x];
      let A = 0;

      if (bitewing) {
        const vUp = (yMm - upperCej) / vScale;
        const vLow = (lowerCej - yMm) / vScale;
        const paramsUp: BoneParams = { ...boneParams, sinus: false, canal: false };
        const paramsLow: BoneParams = {
          ...boneParams,
          sinus: false,
          canal: false,
          baseCrestV: boneParams.baseCrestV + 0.25,
        };

        if (vUp <= localCrestV(xMm, paramsUp)) A += boneAttenuation(xMm, vUp, paramsUp);
        if (vLow <= localCrestV(xMm, paramsLow)) A += boneAttenuation(xMm, vLow, paramsLow);

        for (const inst of dentition) {
          for (const [v, params, dx, isUpperRow] of [
            [vUp, paramsUp, 0, true],
            [vLow, paramsLow, 1.6, false],
          ] as Array<[number, BoneParams, number, boolean]>) {
            const u = xMm - inst.xc - dx;
            if (Math.abs(u) > inst.shape.wc / 2 + 1.2) continue;
            if (v > inst.shape.hc + 0.6 || v < -inst.shape.hr) continue;
            const res = toothAttenuation(
              inst.shape,
              u,
              v,
              isUpperRow ? inst.endodontic : false,
              isUpperRow ? inst.restorationType : undefined
            );
            if (res.a <= 0) continue;
            const bone = v <= localCrestV(xMm, params) ? boneAttenuation(xMm, v, params) : 0;
            let toothA = res.a;
            if (isUpperRow) {
              if (inst.isTarget) toothA += targetPathology(u, v, inst.shape, caries, lesion);
              if (inst.restorationType) {
                toothA = applyRestorationToAtten(
                  toothA,
                  u,
                  v,
                  inst.shape,
                  inst.restorationType,
                  inst.fdi
                );
              }
            }
            A += toothA - bone;
          }
        }
      } else {
        const v = upper ? (yMm - upperCej) / vScale : (lowerCej - yMm) / vScale;
        const crest = localCrestV(xMm, boneParams);

        if (v > crest) {
          A +=
            MU.soft *
            SOFT_TISSUE_THICKNESS *
            (0.84 + 0.3 * valueNoise(xMm / 3.2, yMm / 3.2, seed));
        } else {
          A += boneAttenuation(xMm, v, boneParams);
        }

        for (const inst of dentition) {
          const u = xMm - inst.xc;
          if (Math.abs(u) > inst.shape.wc / 2 + 1.4) continue;
          if (v > inst.shape.hc + 1 || v < -(inst.shape.hr + 2.5)) continue;

          const res = toothAttenuation(
            inst.shape,
            u,
            v,
            inst.endodontic,
            inst.restorationType
          );

          if (res.a > 0) {
            const bone = v <= crest ? boneAttenuation(xMm, v, boneParams) : 0;
            let toothA = res.a;
            if (inst.isTarget) {
              toothA += targetPathology(u, v, inst.shape, caries, lesion);
            }
            if (inst.restorationType) {
              toothA = applyRestorationToAtten(
                toothA,
                u,
                v,
                inst.shape,
                inst.restorationType,
                inst.fdi
              );
            }
            A += toothA - bone;
          } else if (v < 0 && !res.isImplant) {
            // PDL (espai periodontal radiolúcid) i làmina dura (cortical blanca)
            const margin = rootMargin(inst.shape, u, v);
            if (margin > -0.32 && margin < 0.28) {
              const boneAtPt = v <= crest ? boneAttenuation(xMm, v, boneParams) : 0;
              const pdlScale = boneLossMm > 3 && v > crest - 1.2 ? 1.3 : 1.0;
              A +=
                (MU.soft * 0.55 - boneAtPt) *
                (1 - Math.abs(margin) / 0.32) *
                pdlScale;
            } else if (margin >= 0.28 && margin < 0.92) {
              const laminaFade = lesion && inst.isTarget && v < -(inst.shape.hr - 1.8) ? 0.15 : 1;
              A += MU.boneCortical * 0.68 * laminaFade * corticalScale;
            }
          }
        }
      }

      atten[y * width + x] = Math.max(0, A);
    }
  }

  // ========================================
  // EXPOSICIÓ, TALL DE CON, SOROLL I CORBA DE TO
  // ========================================
  let pixelData = new Uint8Array(width * height);
  const expGain = Math.max(0.35, Math.min(2.3, Math.pow(opts.exposureRatio, 0.85)));
  const noiseSigma = 5.4 / Math.sqrt(Math.max(0.15, opts.exposureRatio));

  const coneCut = Math.sqrt(opts.centeringX ** 2 + opts.centeringY ** 2) > opts.receptorTolerance;
  const beamCx = (opts.centeringX / 10) * (widthMm * 0.42);
  const beamCy = -(opts.centeringY / 10) * (heightMm * 0.42);
  const beamRadius = heightMm * 0.78;

  for (let y = 0; y < height; y++) {
    const yMm = ((y + 0.5) / height - 0.5) * heightMm - beamCy;
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      let A = atten[idx] * expGain;

      const n = (hash2(x, y, seed + 101) + hash2(x + 7, y + 3, seed + 211) - 1) * noiseSigma;
      A += (n / 255) * A_MAX * 0.45;

      const linear = Math.pow(Math.max(0, Math.min(1, A / A_MAX)), 0.72);
      let value = BLACK_LIFT + (255 - BLACK_LIFT) * linear;

      if (coneCut) {
        const xMm = xMmCache[x] - beamCx;
        const d = Math.sqrt(xMm * xMm + yMm * yMm);
        if (d > beamRadius) {
          const soft = Math.min(1, (d - beamRadius) / 1.1);
          value = value * (1 - soft) + (248 + hash2(x, y, seed + 5) * 6) * soft;
        }
      }

      pixelData[idx] = Math.max(0, Math.min(255, Math.round(value)));
    }
  }

  // Artefacte real de moviment (si el confort del pacient és baix)
  const motionAmount = Math.max(0, Math.min(1, opts.motionAmount ?? 0));
  const motionBlurApplied = motionAmount > 0.15;
  if (motionBlurApplied) {
    pixelData = applyMotionBlur(pixelData, width, height, motionAmount);
  }

  // ========================================
  // MAPA EXACTE DE ZONES DIAGNÒSTIQUES [0..1]
  // ========================================
  const toNorm = (xMm: number, v: number, isUpperRow = upper) => {
    const yMm = bitewing
      ? isUpperRow
        ? upperCej + v * vScale
        : lowerCej - v * vScale
      : upper
        ? upperCej + v * vScale
        : lowerCej - v * vScale;
    return {
      x: (xMm + widthMm / 2) / widthMm,
      y: yMm / heightMm,
    };
  };

  const inBounds = (p: { x: number; y: number }) =>
    p.x > 0.04 && p.x < 0.96 && p.y > 0.04 && p.y < 0.96;

  const diagnosticZones: DiagnosticZone[] = [];

  // 1. Càries interproximal (dent objectiu)
  if (caries && targetInst) {
    const p = toNorm(targetInst.xc + targetInst.shape.wc / 2 - 0.42, targetInst.shape.hc * 0.52, true);
    if (inBounds(p)) {
      diagnosticZones.push({
        id: `z_caries_${targetInst.fdi}`,
        category: 'caries',
        toothFdi: targetInst.fdi,
        label: `Càries proximal (${targetInst.fdi})`,
        description: 'Àrea radiolúcida en falca a la cara proximal de la corona.',
        x: p.x,
        y: p.y,
        radius: 0.12,
      });
    }
  }

  // 2. Lesió / quist periapical (dent objectiu)
  if (lesion && !bitewing && targetInst) {
    const root0 = targetInst.shape.roots[0];
    const p = toNorm(
      targetInst.xc + (root0?.offset ?? 0) + (root0?.curve ?? 0),
      -(targetInst.shape.hr + 0.55)
    );
    if (inBounds(p)) {
      diagnosticZones.push({
        id: `z_lesion_${targetInst.fdi}`,
        category: 'lesion',
        toothFdi: targetInst.fdi,
        label: `Lesió periapical (${targetInst.fdi})`,
        description: 'Imatge radiolúcida a la regió de l\'àpex radicular.',
        x: p.x,
        y: p.y,
        radius: 0.13,
      });
    }
  }

  // 3. Pèrdua òssia periodontal (retracció horitzontal / vertical >= 1.8 mm)
  if (boneLossMm >= 1.8 && septumCenters.length > 0) {
    const sx = septumCenters[0];
    const crestY = localCrestV(sx, boneParams);
    const p = toNorm(sx, crestY, true);
    if (inBounds(p)) {
      diagnosticZones.push({
        id: `z_bone_loss`,
        category: 'bone_loss',
        toothFdi: targetInst.fdi,
        label: `Pèrdua òssia (${boneLossMm.toFixed(1)} mm)`,
        description: 'Retracció de la cresta alveolar per sota del nivell fisiològic (CEJ).',
        x: p.x,
        y: p.y,
        radius: 0.16,
      });
    }
  }

  // 4. Restauracions, corones, endodòncies i implants (objectiu + adjacents)
  const restLabelMap: Record<NonNullable<Restoration['type']>, string> = {
    amalgam: 'Obturació d\'amalgama',
    composite: 'Obturació de composite',
    crown: 'Corona protèsica',
    post: 'Pern intraradicular i corona',
    implant: 'Implant dental de titani',
  };

  for (const inst of dentition) {
    if (inst.restorationType) {
      const vPos = inst.restorationType === 'implant' ? -2.2 : inst.shape.hc * 0.72;
      const p = toNorm(inst.xc, vPos, true);
      if (inBounds(p)) {
        diagnosticZones.push({
          id: `z_rest_${inst.fdi}`,
          category: 'restoration',
          toothFdi: inst.fdi,
          label: `${restLabelMap[inst.restorationType]} (${inst.fdi})`,
          description:
            inst.restorationType === 'implant'
              ? 'Fixació roscada de titani osteointegrada sense lligament periodontal.'
              : 'Estructure radiopaca corresponent a una rehabilitació prèvia.',
          x: p.x,
          y: p.y,
          radius: 0.13,
        });
      }
    } else if (inst.endodontic && !bitewing) {
      const p = toNorm(inst.xc, -inst.shape.hr * 0.48, true);
      if (inBounds(p)) {
        diagnosticZones.push({
          id: `z_endo_${inst.fdi}`,
          category: 'restoration',
          toothFdi: inst.fdi,
          label: `Endodòncia (${inst.fdi})`,
          description: 'Conductes radiculars obturats amb gutaperxa radiopaca.',
          x: p.x,
          y: p.y,
          radius: 0.13,
        });
      }
    }
  }

  return {
    pixelData,
    width,
    height,
    stats: computeHistogramStats(pixelData),
    diagnosticZones,
    motionBlurApplied,
    boneLossMm,
  };
}

export const SYNTHESIZER_CONSTANTS = { A_MAX, BONE_THICKNESS, pxPerMm: 10 } as const;
