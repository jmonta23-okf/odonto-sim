/**
 * RadiographSynthesizer.ts
 * Síntesi procedural d'una radiografia dental (100 % CPU, sense dependències).
 *
 * Model: projecció 2D amb Beer-Lambert acumulatiu. Cada píxel recorre una pila
 * de materials (teixit tou, os trabecular/cortical, esmalt, dentina, polpa,
 * metall) i se li suma l'atenuació μ·x (mm). El resultat es mou per una corba
 * de to (radiopac = blanc) amb soroll quàntic.
 *
 * Anatomia dibuixada: 3-4 dents adjacents amb morfologia per tipus (incisiva,
 * canina, premolar, molar), esmalt blanc a la corona, dentina gris, cambra
 * pulpar i conductes radiculars foscos, PDL + làmina dura, cresta alveolar,
 * os trabecular reticular, sòl del si maxil·lar (superiors) o conducte
 * mandibular (inferiors), càries, quist periapical i restauracions.
 *
 * Errors geomètrics i d'exposició: elongació / escurçament (escala vertical
 * real), superposició (contacte encavalcat), tall de con (zona blanca corbada),
 * sub/sobreexposició i soroll quàntic.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

// ============================================================
// COEFICIENTS D'ATENUACIÓ EFECTIUS (per mm)
// ============================================================
const MU = {
  air: 0.0,
  soft: 0.16,
  pulp: 0.2,
  caries: 0.3,
  lesion: 0.25,
  boneTrabecular: 0.55,
  dentin: 0.95,
  boneCortical: 1.05,
  enamel: 1.4,
  composite: 2.1,
  metal: 4.8,
} as const;

/** Gruix efectiu de l'os alveolar buccolingual (mm) */
const BONE_THICKNESS = 4.2;
/** Gruix del teixit tou (galta/llavi) coronal a la cresta (mm) */
const SOFT_TISSUE_THICKNESS = 8.5;
/** Atenuació màxima de referència per a la corba de to */
const A_MAX = 10.4;
/** Vel de base de la pel·lícula/sensor (mai negre absolut) */
const BLACK_LIFT = 26;

type ToothKind = 'incisor' | 'canine' | 'premolar' | 'molar';

interface RootSpec {
  /** Desplaçament mesiodistal del coll de l'arrel (mm) */
  offset: number;
  /** Factor de longitud respecte `hr` */
  lengthFactor: number;
  /** Curvatura de l'àpex cap a un costat (mm) */
  curve: number;
  /** Radi del coll de l'arrel (mm) */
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
  /** Amplada de la cambra pulpar (fracció de wc) */
  chamberWidth: number;
  /** Alçada de la cambra pulpar (fracció de hc) */
  chamberHeight: number;
}

export interface FindingSpec {
  type: string;
  size: number;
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
  findings: FindingSpec[];
  seed?: number;
}

export interface HistogramStats {
  min: number;
  max: number;
  mean: number;
  stdDev: number;
  /** Fracció de píxels foscos (< 45) i brillants (> 195) */
  darkFraction: number;
  brightFraction: number;
}

export interface SynthesizedRadiograph {
  pixelData: Uint8Array;
  width: number;
  height: number;
  stats: HistogramStats;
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
        hc: 10.0,
        hr: 13.4,
        wc: 8.4,
        wr: 5.4,
        cusps: 0,
        cuspDepth: 0.5,
        enamel: 1.25,
        furcation: 0,
        roots: [{ offset: 0, lengthFactor: 1, curve: 0.7, radius: 3.0 }],
        chamberWidth: 0.44,
        chamberHeight: 0.24,
      };
    case 'canine':
      return {
        kind,
        hc: 9.6,
        hr: 15.6,
        wc: 7.6,
        wr: 5.0,
        cusps: 1,
        cuspDepth: 1.7,
        enamel: 1.3,
        furcation: 0,
        roots: [{ offset: 0, lengthFactor: 1, curve: 1.1, radius: 2.9 }],
        chamberWidth: 0.4,
        chamberHeight: 0.24,
      };
    case 'premolar':
      return {
        kind,
        hc: 8.2,
        hr: 13.6,
        wc: 7.0,
        wr: 4.4,
        cusps: 2,
        cuspDepth: 1.0,
        enamel: 1.35,
        furcation: upper ? 2.6 : 0,
        roots: upper
          ? [
              { offset: -1.05, lengthFactor: 0.94, curve: -0.5, radius: 2.0 },
              { offset: 1.05, lengthFactor: 1.0, curve: 0.4, radius: 2.05 },
            ]
          : [{ offset: 0, lengthFactor: 1, curve: 1.2, radius: 2.5 }],
        chamberWidth: 0.42,
        chamberHeight: 0.2,
      };
    case 'molar':
    default:
      return {
        kind: 'molar',
        hc: 7.4,
        hr: 13.2,
        wc: 10.0,
        wr: 6.2,
        cusps: 2,
        cuspDepth: 1.2,
        enamel: 1.4,
        furcation: 3.1,
        roots: upper
          ? [
              { offset: -2.05, lengthFactor: 0.9, curve: -0.9, radius: 2.4 },
              { offset: 2.05, lengthFactor: 0.9, curve: 0.9, radius: 2.4 },
              { offset: 0.1, lengthFactor: 1.05, curve: 0.25, radius: 2.35 },
            ]
          : [
              { offset: -1.95, lengthFactor: 1.0, curve: -1.35, radius: 2.4 },
              { offset: 1.95, lengthFactor: 0.96, curve: 0.95, radius: 2.4 },
            ],
        chamberWidth: 0.5,
        chamberHeight: 0.22,
      };
  }
}

/** Alçada de la superfície oclusal/incisal per a una posició u (mm) */
function occlusalTop(shape: ToothShape, u: number): number {
  const half = shape.wc / 2;
  const t = Math.min(1, Math.abs(u) / half);
  if (shape.cusps === 0) return shape.hc - shape.cuspDepth * t * t;
  if (shape.cusps === 1) return shape.hc - shape.cuspDepth * Math.pow(t, 1.5);
  // Dues cúspides amb solc central
  return shape.hc - shape.cuspDepth * (1 - Math.abs(Math.sin((Math.PI * u) / half)));
}

/** Semiamplada mesiodistal de la corona a l'alçada v */
function crownHalfWidth(shape: ToothShape, v: number): number {
  const a = shape.wc / 2;
  const vc = shape.hc * 0.45;
  const b = shape.hc * 0.62;
  const q = (v - vc) / b;
  const base = a * Math.sqrt(Math.max(0.05, 1 - 0.62 * q * q));
  return base;
}

// ============================================================
// GEOMETRIA DE LA DENTICIÓ
// ============================================================
interface ToothInstance {
  xc: number;
  shape: ToothShape;
  isTarget: boolean;
  fdi: string;
  restoration: boolean;
}

function clampFdiNumber(n: number): number {
  return Math.max(1, Math.min(8, n));
}

function buildDentition(tooth: string, hasRestoration: boolean, widthMm: number, overlapMm: number): ToothInstance[] {
  const upper = isUpperFdi(tooth);
  const quadrant = Number(tooth.split('.')[0] ?? '1');
  const targetN = Number(tooth.split('.')[1] ?? '6');
  const list: ToothInstance[] = [];

  const make = (n: number): ToothShape => describeTooth(toothKindFromFdi(`${quadrant}.${clampFdiNumber(n)}`), upper);

  const targetShape = make(targetN);
  list.push({ xc: 0, shape: targetShape, isTarget: true, fdi: tooth, restoration: hasRestoration });

  // Col·loca veïns cap a banda i banda fins que surtin de la imatge
  for (const dir of [1, -1]) {
    let prev = targetShape;
    let prevX = 0;
    for (let step = 1; step <= 2; step++) {
      const n = clampFdiNumber(targetN + dir * step);
      const shape = make(n);
      const gap = Math.max(-2.2, 0.35 - overlapMm);
      const xc = prevX + dir * ((prev.wc + shape.wc) / 2 + gap);
      if (Math.abs(xc) > widthMm / 2 + shape.wc * 0.35) break;
      list.push({
        xc,
        shape,
        isTarget: false,
        fdi: `${quadrant}.${n}`,
        // Restauracions ocasionals als veïns (aspecte inhomogeni natural)
        restoration: false,
      });
      prev = shape;
      prevX = xc;
    }
  }
  return list.sort((a, b) => a.xc - b.xc);
}

// ============================================================
// AVALUACIÓ D'UN PÍXEL
// ============================================================
/** Atenuació de la dent (esmalt+dentina+polpa) a un punt local (u,v) */
function toothAttenuation(shape: ToothShape, u: number, v: number): { a: number; enamel: number; dentin: number; pulp: number } {
  let enamel = 0;
  let dentin = 0;
  let pulp = 0;
  const half = shape.wc / 2;

  // ---------- Corona ----------
  if (v >= 0) {
    const vTop = occlusalTop(shape, u);
    if (v <= vTop && Math.abs(u) < half) {
      const hw = crownHalfWidth(shape, v);
      if (Math.abs(u) < hw) {
        const e = Math.sqrt(Math.max(0, 1 - (u / hw) * (u / hw)));
        // Gruix buccolingual: 0,5 × wc al centre, aprimat a vora incisal i a la vora cervical
        const tTop = Math.min(1, Math.max(0, (vTop - v) / Math.max(1.2, shape.hc * 0.35)));
        const taperZ = 0.45 + 0.55 * tTop;
        const tCervical = 0.55 + 0.45 * Math.min(1, v / Math.max(0.8, shape.hc * 0.3));
        const total = shape.wc * 0.9 * e * taperZ * tCervical;
        // Esmalt: capa externa amb el camí més llarg prop de la superfície
        // proximal (incidència tangent), com a la radiografia real
        const bump = 0.55 + 0.95 * Math.exp(-Math.pow((e - 0.78) / 0.26, 2));
        enamel = Math.min(total * 0.85, 2 * shape.enamel * bump);
        // Cambra pulpar
        const cw = half * shape.chamberWidth;
        const ch = shape.hc * shape.chamberHeight;
        const vc = shape.hc * 0.3;
        const qp = (u / cw) * (u / cw) + ((v - vc) / ch) * ((v - vc) / ch);
        if (qp < 1) {
          pulp = Math.min(total - enamel, 2 * shape.wc * 0.16 * Math.sqrt(1 - qp));
        }
        dentin = Math.max(0, total - enamel - pulp);
      }
    }
  }

  // ---------- Coll de l'arrel (trunc) ----------
  if (v < 0 && shape.furcation > 0 && v > -shape.furcation) {
    const hw = shape.wr / 2;
    const e = Math.sqrt(Math.max(0, 1 - (u / hw) * (u / hw)));
    const total = shape.wr * 0.72 * e;
    const canal = Math.min(total, shape.wr * 0.14 * e * e);
    dentin += Math.max(0, total - canal);
    pulp += canal;
  }

  // ---------- Arrels ----------
  if (v < 0) {
    for (const root of shape.roots) {
      const start = shape.furcation > 0 ? shape.furcation : 0;
      const depth = -v - start;
      const len = shape.hr * root.lengthFactor;
      if (depth < 0 || depth > len) continue;
      const t = depth / len;
      const centerU = root.offset + root.curve * t * t;
      const r = root.radius * (1 - 0.84 * Math.pow(t, 1.25));
      const dw = u - centerU;
      if (Math.abs(dw) >= r) continue;
      const inside = Math.sqrt(r * r - dw * dw);
      const total = 2 * inside;
      const rc = r * 0.24;
      const canal = Math.abs(dw) < rc ? 2 * Math.sqrt(rc * rc - dw * dw) : 0;
      dentin += Math.max(0, total - canal);
      pulp += Math.min(total, canal);
    }
  }

  const a = enamel * MU.enamel + dentin * MU.dentin + pulp * MU.pulp;
  return { a, enamel, dentin, pulp };
}

/** Distància amb signe a la superfície externa de l'arrel (negatiu = dins) */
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
    const r = root.radius * (1 - 0.84 * Math.pow(t, 1.25));
    best = Math.min(best, Math.abs(u - centerU) - r);
  }
  return best;
}

// ============================================================
// OSS I REFERÈNCIES ANATÒMIQUES
// ============================================================
interface BoneParams {
  crestV: number;
  trabSeed: number;
  sinus: boolean;
  sinusFloorV: number;
  canal: boolean;
  canalV: number;
  upper: boolean;
}

function boneAttenuation(x: number, v: number, params: BoneParams): number {
  if (v > params.crestV) return 0;

  // Textura trabecular reticular (2 escales)
  const n1 = valueNoise(x / 1.15, v / 0.78, params.trabSeed);
  const n2 = valueNoise(x / 0.5 + 13.7, v / 0.5 - 4.2, params.trabSeed + 7);
  let factor = 0.82 + 0.3 * n1;
  // Línies fosques fines (trabècules/melics ossis)
  const ridge = Math.exp(-Math.pow((n2 - 0.5) / 0.07, 2));
  factor -= 0.24 * ridge;
  factor = Math.max(0.45, factor);

  // Làmina dura crestal (os cortical a la vora de la cresta)
  const dBoneCrest = params.crestV - v;
  if (dBoneCrest < 1.0) {
    return MU.boneCortical * BONE_THICKNESS * 0.82;
  }

  const mu = MU.boneTrabecular * factor;

  // Sòl del si maxil·lar: línia cortical fina + cavitat aèria per sobre
  if (params.sinus) {
    const floorY = params.sinusFloorV + 0.012 * x * x;
    if (v < floorY - 0.55) {
      // Cavitat aèria del si (radiolúcid, no negre absolut)
      return 0.5;
    }
    if (v < floorY + 0.55) {
      // Línia cortical del sòl del si
      return MU.boneCortical * BONE_THICKNESS * 0.62;
    }
  }

  // Conducte mandibular: banda fosca amb vores corticals fines
  if (params.canal) {
    const d = Math.abs(v - params.canalV);
    if (d < 1.15) return 0.62;
    if (d < 1.9) return MU.boneCortical * BONE_THICKNESS * 0.45;
  }

  return mu * BONE_THICKNESS;
}

// ============================================================
// SÍNTESI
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

/** Genera la radiografia i retorna també les estadístiques d'histograma */
export function synthesizeRadiograph(opts: RadiographOptions): SynthesizedRadiograph {
  const { width, height } = opts;
  const upper = isUpperFdi(opts.tooth);
  const bitewing = opts.technique === 'bitewing' || opts.requestType === 'bitewing';
  const occlusal = opts.requestType === 'occlusal';

  // Mides físiques del receptor (mm) — alçada fixada per càlcul i amplada per aspecte
  const heightMm = bitewing ? 30 : occlusal ? 40 : 34;
  const widthMm = (heightMm * width) / height;

  // Factors d'error
  const elong = opts.verticalError < -5 ? 1 + Math.min(30, -opts.verticalError) * 0.012 : 1;
  const foreshort = opts.verticalError > 5 ? 1 - Math.min(30, opts.verticalError) * 0.01 : 1;
  const vScale = Math.max(0.62, Math.min(1.4, elong * foreshort));
  const overlapMm = Math.abs(opts.horizontalError) > 3 ? Math.min(4, (Math.abs(opts.horizontalError) - 3) * 0.5) : 0;

  const seed = opts.seed ?? hashString(`${opts.tooth}|${opts.requestType}|${opts.verticalError}|${opts.horizontalError}`);
  const dentition = buildDentition(opts.tooth, opts.hasRestoration, widthMm, overlapMm);
  const targetShape = dentition.find((t) => t.isTarget)?.shape ?? describeTooth('molar', upper);
  const tallTooth = Math.max(...dentition.map((t) => t.shape.hc + t.shape.hr));

  // Línia del CEJ (en mm des del dalt de la imatge)
  const upperCej = bitewing
    ? heightMm * 0.25
    : Math.min(
        heightMm - targetShape.hc - 1.0,
        Math.max(1.5 + tallTooth, heightMm * 0.5 + targetShape.hc * 0.3)
      );
  const lowerCej = bitewing ? heightMm * 0.75 : targetShape.hc + 1.0;

  const trabSeed = 31 + (seed % 997);
  const findings = opts.findings;
  const caries = findings.find((f) => f.type === 'caries');
  const lesion = findings.find((f) => f.type === 'cyst' || f.type === 'abscess' || f.type === 'resorption');

  const atten = new Float32Array(width * height);
  const xMmCache = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    xMmCache[x] = ((x + 0.5) / width - 0.5) * widthMm;
  }

  // Paràmetres d'os
  const boneParams: BoneParams = {
    crestV: -1.3,
    trabSeed,
    sinus: upper && !bitewing && targetShape.kind === 'molar',
    sinusFloorV: -(targetShape.hr * 0.82 + 3.6),
    canal: !upper && !bitewing && targetShape.kind === 'molar',
    canalV: -(targetShape.hr + 2.4),
    upper,
  };

  for (let y = 0; y < height; y++) {
    const yMm = ((y + 0.5) / height) * heightMm;
    for (let x = 0; x < width; x++) {
      const xMm = xMmCache[x];
      let A = 0;

      if (bitewing) {
        // Dues files: superior (corona cap avall) i inferior (corona cap amunt)
        const vUp = (yMm - upperCej) / vScale;
        const vLow = (lowerCej - yMm) / vScale;
        const paramsUp: BoneParams = { ...boneParams, sinus: false, canal: false };
        const paramsLow: BoneParams = { ...boneParams, sinus: false, canal: false, crestV: boneParams.crestV + 0.35 };

        if (vUp <= paramsUp.crestV) A += boneAttenuation(xMm, vUp, paramsUp);
        if (vLow <= paramsLow.crestV) A += boneAttenuation(xMm, vLow, paramsLow);

        for (const inst of dentition) {
          for (const [v, params, dx] of [
            [vUp, paramsUp, 0],
            [vLow, paramsLow, 1.7],
          ] as Array<[number, BoneParams, number]>) {
            const u = xMm - inst.xc - dx;
            if (Math.abs(u) > inst.shape.wc / 2 + 1.2) continue;
            if (v > inst.shape.hc + 0.6 || v < -inst.shape.hr) continue;
            const t = toothAttenuation(inst.shape, u, v);
            if (t.a <= 0) continue;
            const bone = v <= params.crestV ? boneAttenuation(xMm, v, params) : 0;
            A += t.a - bone;
            if (inst.isTarget && dx === 0) {
              A += targetPathology(u, v, inst.shape, caries, lesion);
            }
            if (inst.restoration && dx === 0) A += restorationAttenuation(u, v, inst.shape);
          }
        }
      } else {
        // Periapical / oclusal: una sola arcada
        const vRaw = upper ? (yMm - upperCej) / vScale : (lowerCej - yMm) / vScale;
        const v = vRaw;

        // Teixit tou coronal + os apical
        if (v > boneParams.crestV) {
          A += MU.soft * SOFT_TISSUE_THICKNESS * (0.85 + 0.3 * valueNoise(xMm / 3.2, yMm / 3.2, seed));
        } else {
          A += boneAttenuation(xMm, v, boneParams);
        }

        for (const inst of dentition) {
          const u = xMm - inst.xc;
          if (Math.abs(u) > inst.shape.wc / 2 + 1.3) continue;
          if (v > inst.shape.hc + 1 || v < -(inst.shape.hr + 2.2)) continue;

          const t = toothAttenuation(inst.shape, u, v);
          if (t.a > 0) {
            // Substitueix l'os pel teixit dental en aquest punt
            const bone = v <= boneParams.crestV ? boneAttenuation(xMm, v, boneParams) : 0;
            A += t.a - bone;
            if (inst.isTarget) {
              A += targetPathology(u, v, inst.shape, caries, lesion);
              if (inst.restoration) A += restorationAttenuation(u, v, inst.shape);
            }
          } else if (v < 0) {
            // PDL (línia fosca) i làmina dura (vora blanca) al voltant de l'arrel
            const margin = rootMargin(inst.shape, u, v);
            if (margin > -0.35 && margin < 0.3) {
              A += (MU.soft * 0.6 - (v <= boneParams.crestV ? boneAttenuation(xMm, v, boneParams) : 0)) * (1 - Math.abs(margin) / 0.35);
            } else if (margin >= 0.3 && margin < 0.95) {
              A += MU.boneCortical * 0.55;
            }
          }
        }

        // Llum / fons: fora de l'arcada (molt apical) es veu aire o teixit
        if (v < -boneParams.crestV - 1.2 && !boneParams.sinus && !boneParams.canal) {
          // res extra: l'os continua
        }
      }

      atten[y * width + x] = Math.max(0, A);
    }
  }

  // ========================================
  // EXPOSICIÓ, TALL DE CON, SOROLL I CORBA DE TO
  // ========================================
  const pixelData = new Uint8Array(width * height);
  const expGain = Math.max(0.35, Math.min(2.3, Math.pow(opts.exposureRatio, 0.85)));
  const noiseSigma = 7.5 / Math.sqrt(Math.max(0.15, opts.exposureRatio));

  // Tall de con: el feix no cobreix tota la placa
  const coneCut = Math.sqrt(opts.centeringX ** 2 + opts.centeringY ** 2) > opts.receptorTolerance;
  const beamCx = (opts.centeringX / 10) * (widthMm * 0.42);
  const beamCy = -(opts.centeringY / 10) * (heightMm * 0.42);
  const beamRadius = heightMm * 0.78;

  for (let y = 0; y < height; y++) {
    const yMm = ((y + 0.5) / height - 0.5) * heightMm - beamCy;
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      let A = atten[idx] * expGain;

      // Soroll quàntic (dos hash per aproximar gaussià)
      const n = (hash2(x, y, seed + 101) + hash2(x + 7, y + 3, seed + 211) - 1) * noiseSigma;
      A += (n / 255) * A_MAX * 0.55;

      // Corba de to: vel de base (26) + corba gamma (enfocament radiològic)
      const linear = Math.pow(Math.max(0, Math.min(1, A / A_MAX)), 0.9);
      let value = BLACK_LIFT + (255 - BLACK_LIFT) * linear;

      if (coneCut) {
        const xMm = xMmCache[x] - beamCx;
        const d = Math.sqrt(xMm * xMm + yMm * yMm);
        if (d > beamRadius) {
          // Zona no exposada: blanca amb vora suau
          const soft = Math.min(1, (d - beamRadius) / 1.1);
          value = value * (1 - soft) + (248 + hash2(x, y, seed + 5) * 6) * soft;
        }
      }

      pixelData[idx] = Math.max(0, Math.min(255, Math.round(value)));
    }
  }

  return { pixelData, width, height, stats: computeHistogramStats(pixelData) };
}

/** Càries interproximal (falca radiolúcida) i quist/lesió periapical */
function targetPathology(
  u: number,
  v: number,
  shape: ToothShape,
  caries: FindingSpec | undefined,
  lesion: FindingSpec | undefined
): number {
  let delta = 0;
  if (caries) {
    // Falca a la cara proximal, a la meitat de la corona
    const side = u >= 0 ? 1 : -1;
    const cx = side * (shape.wc / 2 - 0.35);
    const cy = shape.hc * 0.52;
    const r = Math.max(0.55, caries.size * 0.62);
    const d = Math.sqrt((u - cx) ** 2 + ((v - cy) * 1.35) ** 2);
    if (d < r) {
      const w = 1 - d / r;
      // Substitueix esmalt/dentina per teixit desmineralitzat (menys atenuació)
      delta -= w * (MU.enamel - MU.caries) * 1.35;
      delta -= w * (MU.dentin - MU.caries) * 0.9;
    }
  }
  if (lesion) {
    // Halo fosc circular a l'àpex
    const r = Math.max(1.2, lesion.size * 1.55);
    const apexV = -(shape.hr + 0.6);
    for (const root of shape.roots) {
      const apexU = root.offset + root.curve;
      const d = Math.sqrt((u - apexU) ** 2 + (v - apexV - root.offset * 0.0) ** 2);
      if (d < r) {
        const w = Math.sqrt(Math.max(0, 1 - (d / r) ** 2));
        delta -= w * MU.boneTrabecular * BONE_THICKNESS * 0.72;
      }
    }
  }
  return delta;
}

/** Restauració radiopaca (amalgama/composite) a la cara oclusal */
function restorationAttenuation(u: number, v: number, shape: ToothShape): number {
  const halfW = shape.wc * 0.3;
  const top = occlusalTop(shape, u);
  const depth = shape.hc * 0.3;
  if (Math.abs(u) < halfW && v > top - depth && v <= top) {
    const lateral = 1 - Math.abs(u) / halfW;
    const vertical = 1 - (top - v) / depth;
    const f = Math.min(1, Math.min(lateral, vertical) * 3);
    return f * MU.metal * 2.6;
  }
  return 0;
}

export const SYNTHESIZER_CONSTANTS = { A_MAX, BONE_THICKNESS, pxPerMm: 10 } as const;
