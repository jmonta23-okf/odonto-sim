/**
 * scatterRadiation.ts — física pura del mapa de radiació dispersa.
 *
 * Llei inversa del quadrat al voltant del pacient + ombra de la mampara
 * plomada (2 mm Pb). Sense Three.js ni canvas: així es pot testar i la
 * textura procedural de `clinicalTextures.ts` només hi delega.
 *
 * © ODONTO-SIM v1.0 · Josep Montañà Piqué · GPL-3.0
 */

/** Camp escalar sobre el terra del gabinet (metres, eixos X/Z) */
export interface ScatterField {
  /** Posició del pacient (focus de dispersió) */
  originX: number;
  originZ: number;
  /** Pla de la mampara plomada (x = barrera) */
  barrierX: number;
  /** Semiamplada de la mampara en Z */
  barrierHalfZ: number;
}

/** Transmissió rere 2 mm de plom (≈ 25× menys intensitat) */
export const SCATTER_BARRIER_TRANSMISSION = 0.04;

/** Distància característica (m) de la caiguda de la llei inversa del quadrat */
export const SCATTER_FALLOFF_SCALE = 0.85;

/** Exponent de caiguda (llei inversa del quadrat aproximada) */
export const SCATTER_FALLOFF_EXPONENT = 1.85;

/** Cert si el segment pacient→(x,z) travessa la mampara plomada */
export function isBehindLeadBarrier(x: number, z: number, field: ScatterField): boolean {
  if (!(x > field.barrierX && field.originX < field.barrierX)) return false;
  const t = (field.barrierX - field.originX) / (x - field.originX);
  const hitZ = field.originZ + t * (z - field.originZ);
  return Math.abs(hitZ) <= field.barrierHalfZ;
}

/** Intensitat relativa de radiació dispersa en un punt del terra (0..1) */
export function scatterIntensityAt(x: number, z: number, field: ScatterField): number {
  const dx = x - field.originX;
  const dz = z - field.originZ;
  const dist = Math.sqrt(dx * dx + dz * dz);
  let intensity = 1 / (1 + Math.pow(dist / SCATTER_FALLOFF_SCALE, SCATTER_FALLOFF_EXPONENT));
  if (isBehindLeadBarrier(x, z, field)) {
    intensity *= SCATTER_BARRIER_TRANSMISSION;
  }
  return intensity;
}

export interface ScatterColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Mapa tèrmic clínic: vermell (alta) → taronja → groc → verd (baixa) */
export function scatterHeatColor(
  intensity: number,
  attenuated: boolean,
  dist: number
): ScatterColor {
  if (intensity > 0.55) {
    const u = Math.min(1, (intensity - 0.55) / 0.45);
    return { r: 220 + Math.round(u * 25), g: Math.round((1 - u) * 90 + 38), b: 38, a: Math.round(115 + u * 90) };
  }
  if (intensity > 0.28) {
    const u = (intensity - 0.28) / 0.27;
    return { r: 245, g: Math.round(158 - u * 45), b: Math.round(11 + (1 - u) * 20), a: Math.round(80 + u * 45) };
  }
  if (intensity > 0.08) {
    const u = (intensity - 0.08) / 0.2;
    return { r: Math.round(52 + u * 185), g: Math.round(190 - u * 20), b: Math.round(70 - u * 45), a: Math.round(45 + u * 45) };
  }
  if (attenuated && dist < 5.6) {
    // Ombra segura d'atenuació blau-verdosa molt subtil
    return { r: 16, g: 185, b: 129, a: 38 };
  }
  return { r: 0, g: 0, b: 0, a: 0 };
}
