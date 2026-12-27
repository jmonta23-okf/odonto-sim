/**
 * patientGeometry.ts
 * Cotes anatòmiques del fantoma del pacient (local a `patientRoot`, metres).
 * És l'única font de veritat per a `PatientAvatar3D` i per als tests de
 * coherència geomètrica (coll visible, cabell darrere els ulls, boca ampla).
 *
 * Eixos: Y amunt, +Z és el davant del pacient. `y = 0` és la superfície del
 * seient de la butaca (0,61 m sobre el terra).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

export const HEAD_RADIUS = 0.098;
/** Escala del crani (esfera base) */
export const HEAD_SCALE: [number, number, number] = [0.94, 1.05, 1.0];
/** Centre del crani dins `headGroup` */
export const CRANIUM_OFFSET: [number, number, number] = [0, 0.012, -0.004];

export const PATIENT_GEOMETRY = {
  /** Alçada del centre del cap sobre el seient */
  HEAD_LOCAL_Y: 0.745,
  /** Tors: caixa del pit (de 0,07 a 0,49) */
  CHEST_CENTER_Y: 0.28,
  CHEST_HEIGHT: 0.42,
  CHEST_TOP_Y: 0.49,
  /** Iugular/espatlles: càpsula horitzontal que uneix coll i braços */
  SHOULDER_YOKE_Y: 0.465,
  SHOULDER_YOKE_RADIUS: 0.058,
  SHOULDER_YOKE_LENGTH: 0.26,
  /** Coll cilíndric: de dins del tors fins dins del crani */
  NECK_BASE_Y: 0.5,
  NECK_TOP_Y: 0.685,
  NECK_RADIUS: 0.048,
  /** Collar tiroidal: banda fina a la base del coll */
  COLLAR_Y: 0.545,
  COLLAR_HEIGHT: 0.04,
  COLLAR_RADIUS: 0.055,
  /** Distància del centre del cap al mentó (part inferior) */
  CHIN_OFFSET_Y: -0.117,
  /** Boca: amplada > 1,8 × alçada (mai un xumet circular) */
  MOUTH: { width: 0.072, height: 0.032, y: -0.046, z: 0.079 },
  /** Ulls i celles al terç mig de la cara */
  EYE: { x: 0.036, y: 0.022, z: 0.07, radius: 0.0125 },
  BROW: { x: 0.036, y: 0.05, z: 0.078, width: 0.032, height: 0.0055 },
  /** Orelles */
  EAR: { x: 0.09, y: 0.005, z: -0.004, radius: 0.024 },
  /** Mandíbula: pivot d'obertura dins `headGroup` */
  JAW_PIVOT: [0, -0.055, -0.01] as [number, number, number],
} as const;

/** Part superior real de les espatlles (cim de la càpsula iugular) */
export const SHOULDER_TOP_Y =
  PATIENT_GEOMETRY.SHOULDER_YOKE_Y + PATIENT_GEOMETRY.SHOULDER_YOKE_RADIUS;

/** Alçada local del mentó (part inferior de la cara) */
export const CHIN_LOCAL_Y = PATIENT_GEOMETRY.HEAD_LOCAL_Y + PATIENT_GEOMETRY.CHIN_OFFSET_Y;

/** Alçada de coll visible entre les espatlles/collar i el mentó */
export const VISIBLE_NECK_HEIGHT = CHIN_LOCAL_Y - SHOULDER_TOP_Y;

/** Casquet del cabell: només cim i clatell (mai front ni ulls) */
export const HAIR = {
  /** 1,04× el crani: sempre per fora de la pell, mai no la travessa */
  scaleFactor: 1.04,
  center: [0, 0.02, -0.008] as [number, number, number],
  /** Inclinat cap enrere (rad): el front queda lliure */
  tiltX: -0.45,
  /** Casquet superior: thetaLength ≤ 0,46π */
  thetaLength: Math.PI * 0.42,
  /** Floc del clatell (només meitat posterior, phi ∈ [π, 2π]) */
  nape: {
    thetaStart: Math.PI * 0.36,
    thetaLength: Math.PI * 0.42,
  },
} as const;

/**
 * Coordenada Z màxima (local a `headGroup`) de la superfície del cabell a una
 * alçada `yHead` donada. Serveix per garantir que el casquet mai no arriba a
 * l'alçada dels ulls per davant de la cara.
 */
export function hairMaxZAtY(yHead: number): number {
  const R = HEAD_RADIUS;
  const sy = HEAD_SCALE[1] * HAIR.scaleFactor;
  const sz = HEAD_SCALE[2] * HAIR.scaleFactor;
  const [, cy, cz] = HAIR.center;
  const alpha = HAIR.tiltX;
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  const yPrime = (yHead - cy) / sy;
  let best = -Infinity;

  // 1) Casquet superior (theta ∈ [0, thetaLength], φ lliure)
  const yMin = R * Math.cos(HAIR.thetaLength);
  const steps = 400;
  for (let i = 0; i <= steps; i++) {
    const y = yMin + ((R - yMin) * i) / steps;
    const rho = Math.sqrt(Math.max(R * R - y * y, 0));
    if (Math.abs(sinA) < 1e-6) continue;
    const z = (y * cosA - yPrime) / sinA;
    if (Math.abs(z) > rho + 1e-9) continue;
    const zRot = y * sinA + z * cosA;
    best = Math.max(best, cz + sz * zRot);
  }

  // 2) Floc del clatell (només z ≤ 0 darrere el cap)
  const yNape = yPrime;
  if (Math.abs(yNape) <= R) {
    const thetaDeg = (Math.acos(yNape / R) * 180) / Math.PI;
    const startDeg = (HAIR.nape.thetaStart * 180) / Math.PI;
    const endDeg = ((HAIR.nape.thetaStart + HAIR.nape.thetaLength) * 180) / Math.PI;
    if (thetaDeg >= startDeg && thetaDeg <= endDeg) {
      best = Math.max(best, cz + sz * -Math.sqrt(R * R - yNape * yNape));
    }
  }

  return best;
}
