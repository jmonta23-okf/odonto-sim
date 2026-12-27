/**
 * sceneLayout.ts
 * Coordenades compartides de l'escena 3D (butaca, pacient, X-ray) perquè els
 * tres components (DentalOffice, PatientAvatar3D, XRayUnit3D) encaixin sense
 * cap peça flotant: el pacient seu exactament sobre el seient i el capçal de
 * raigs X apunta sempre a la cavitat oral.
 *
 * Unitats: metres. Eix Y amunt, +Z és el davant del pacient.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

/** Alçada del seient de la butaca (brief: seient a 0,61 m) */
export const SEAT_TOP_Y = 0.61;

/** Origen local del pacient (superfície del seient) */
export const PATIENT_ROOT: [number, number, number] = [0, SEAT_TOP_Y, 0.05];

/** Centre del cap del fantoma (món) = PATIENT_ROOT + [0, 0.655, -0.005] */
export const HEAD_CENTER: [number, number, number] = [
  PATIENT_ROOT[0],
  PATIENT_ROOT[1] + 0.655,
  PATIENT_ROOT[2] - 0.005,
];

/**
 * Punt d'impacte del feix: meitat de la cavitat oral, terç inferior de la cara
 * (per sota del centre del cap i per davant seu, mai sota la barbeta).
 */
export const ORAL_TARGET: [number, number, number] = [
  HEAD_CENTER[0] + 0.03,
  HEAD_CENTER[1] - 0.048,
  HEAD_CENTER[2] + 0.082,
];

/** Peu de la columna mòbil de raigs X (món) */
export const XRAY_MOUNT: [number, number, number] = [1.05, 0, -0.6];

/** Alçada de l'espatlla de l'arm articulat (món) */
export const XRAY_SHOULDER: [number, number, number] = [
  XRAY_MOUNT[0],
  1.82,
  XRAY_MOUNT[2],
];

/** Longitud de cada tram del braç articulat (m) */
export const XRAY_ARM_LENGTH = 0.72;

/** Distància del capçal al punt d'impacte (radi del boom d'orientació, m) */
export const XRAY_HEAD_DISTANCE = 0.44;

/** Separació entre el centre del capçal i la forquilla on acaba el braç (m) */
export const XRAY_FORK_OFFSET = 0.17;

/** Posició de la butaca (terra) */
export const CHAIR_POSITION: [number, number, number] = [0, 0, 0];

/** Mampara plomada (x) i zona segura de l'operador */
export const SCREEN_X = 3.5;
export const SAFE_ZONE_X = 4.5;

/** Dimensions de l'habitació */
export const ROOM = { width: 12, depth: 10, height: 3.2 } as const;
