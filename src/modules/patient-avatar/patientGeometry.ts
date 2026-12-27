/**
 * patientGeometry.ts
 * Cotes anatòmiques del fantoma del pacient (local a `patientRoot`, metres).
 * És l'única font de veritat per a `PatientAvatar3D` i per als tests de
 * coherència geomètrica (coll proporcionat, cabell darrere els ulls, boca
 * ampla, trets sobre la superfície del cap).
 *
 * Eixos: Y amunt, +Z és el davant del pacient. `y = 0` és la superfície del
 * seient de la butaca (0,61 m sobre el terra).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

export const HEAD_RADIUS = 0.098;
/** Escala del casquet del cabell (relativa al radi de referència) */
export const HEAD_SCALE: [number, number, number] = [0.94, 1.05, 1.0];
/** Escala del perfil del cap (lathe) en X: lleugerament més estret que en Z */
export const HEAD_X_SCALE = 0.95;

/**
 * Perfil del cap (radi, y) de baix a dalt: un sol contorn suau de mentó a
 * coroneta, estil maniquí clínic, sense costures ni boletes afegides.
 */
export const HEAD_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [0.030, -0.118],
  [0.047, -0.110],
  [0.061, -0.098],
  [0.072, -0.082],
  [0.080, -0.062],
  [0.085, -0.040],
  [0.089, -0.018],
  [0.091, 0.004],
  [0.093, 0.026],
  [0.092, 0.048],
  [0.088, 0.070],
  [0.081, 0.090],
  [0.070, 0.105],
  [0.054, 0.116],
  [0.032, 0.122],
  [0.001, 0.124],
];

/** Radi del cap (en Z, sense escalar) a una alçada `y` donada (interpolat) */
export function headRadiusAtY(y: number): number {
  const pts = HEAD_PROFILE;
  if (y <= pts[0][1]) return pts[0][0];
  if (y >= pts[pts.length - 1][1]) return 0;
  for (let i = 1; i < pts.length; i++) {
    const [r0, y0] = pts[i - 1];
    const [r1, y1] = pts[i];
    if (y <= y1) {
      const t = (y - y0) / (y1 - y0);
      return r0 + (r1 - r0) * t;
    }
  }
  return 0;
}

export const PATIENT_GEOMETRY = {
  /** Alçada del centre del cap sobre el seient */
  HEAD_LOCAL_Y: 0.7,
  /** Tors: caixa del pit (de 0,07 a 0,49) */
  CHEST_CENTER_Y: 0.28,
  CHEST_HEIGHT: 0.42,
  CHEST_TOP_Y: 0.49,
  /** Iugular/espatlles: càpsula horitzontal que uneix coll i braços */
  SHOULDER_YOKE_Y: 0.465,
  SHOULDER_YOKE_RADIUS: 0.058,
  SHOULDER_YOKE_LENGTH: 0.26,
  /** Coll curt i ample (proporció humana): de dins del tors fins al crani */
  NECK_BASE_Y: 0.495,
  NECK_TOP_Y: 0.645,
  NECK_RADIUS: 0.058,
  /** Collar tiroidal: banda fina a la base del coll */
  COLLAR_Y: 0.535,
  COLLAR_HEIGHT: 0.04,
  COLLAR_RADIUS: 0.066,
  /** Distància del centre del cap al mentó (part inferior del perfil) */
  CHIN_OFFSET_Y: -0.118,
  /** Boca: amplada > 1,8 × alçada (mai un xumet circular) */
  MOUTH: { width: 0.072, height: 0.032, y: -0.046, z: 0.079 },
  /** Ulls i celles al terç mig de la cara, sobre la superfície del cap */
  EYE: { x: 0.034, y: 0.022, z: 0.08, radius: 0.0115 },
  BROW: { x: 0.034, y: 0.052, z: 0.086, width: 0.03, height: 0.005 },
  /** Orelles */
  EAR: { x: 0.086, y: 0.005, z: -0.004, radius: 0.023 },
  /** Mandíbula: pivot d'obertura (arcada inferior mòbil) dins `headGroup` */
  JAW_PIVOT: [0, -0.05, -0.01] as [number, number, number],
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
  /** 1,04× el crani de referència: sempre per fora de la pell */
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
