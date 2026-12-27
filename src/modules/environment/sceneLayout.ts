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
import { PATIENT_GEOMETRY } from '@/modules/patient-avatar/patientGeometry';

export const SEAT_TOP_Y = 0.61;

/** Origen local del pacient (superfície del seient) */
export const PATIENT_ROOT: [number, number, number] = [0, SEAT_TOP_Y, 0.05];

/** Centre del cap del fantoma (món) = PATIENT_ROOT + [0, HEAD_LOCAL_Y, 0] */
export const HEAD_CENTER: [number, number, number] = [
  PATIENT_ROOT[0],
  PATIENT_ROOT[1] + PATIENT_GEOMETRY.HEAD_LOCAL_Y,
  PATIENT_ROOT[2],
];

/**
 * Punt d'impacte del feix: meitat de la cavitat oral, terç inferior de la cara
 * (per sota del centre del cap i per davant seu, mai sota la barbeta).
 */
export const ORAL_TARGET: [number, number, number] = [
  HEAD_CENTER[0] + 0.02,
  HEAD_CENTER[1] - 0.05,
  HEAD_CENTER[2] + 0.082,
];

/** Clatell del pacient (món): part posterior-inferior del crani */
export const NAPE_POINT: [number, number, number] = [
  HEAD_CENTER[0],
  HEAD_CENTER[1] - 0.03,
  HEAD_CENTER[2] - 0.088,
];

/** Reposacaps de la butaca (món) i posició de la cara frontal del coixí blau */
export const HEADREST_POSITION: [number, number, number] = [0, 1.275, -0.15];
export const HEADREST_PAD_FRONT_Z = HEADREST_POSITION[2] + 0.05 + 0.025;
/** Gruix del coixí del reposacaps (m) */
export const HEADREST_PAD_DEPTH = 0.05;

/** Peu de la columna mòbil de raigs X (món) */
export const XRAY_MOUNT: [number, number, number] = [1.05, 0, -0.6];

/** Alçada de l'espatlla de l'arm articulat (món) */
export const XRAY_SHOULDER: [number, number, number] = [
  XRAY_MOUNT[0],
  1.82,
  XRAY_MOUNT[2],
];

/** Longitud de cada tram del braç articulat (m) */
export const XRAY_ARM_LENGTH = 0.8;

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
