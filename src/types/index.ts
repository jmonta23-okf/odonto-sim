/**
 * Tipus TypeScript per al Simulador de Radiodiagnòstic Dental
 * Basat en el currículum CFGS Higiene Bucodental - Mòdul 0732 (RA5 i RA6)
 * 
 * @module types
 * @description Defineix totes les interfícies per a física radiològica,
 * anatomia dental, avaluació i gamificació.
 */

// ============================================================
// ENUMS I CONSTANTS
// ============================================================

export enum ToothType {
  Incisor = 'incisor',
  Canine = 'canine',
  Premolar = 'premolar',
  Molar = 'molar',
}

export enum Quadrant {
  UpperRight = 1,
  UpperLeft = 2,
  LowerLeft = 3,
  LowerRight = 4,
}

export enum RadiographicTechnique {
  BisectingAngle = 'bisecting_angle',
  ParallelTechnique = 'parallel',
  Bitewing = 'bitewing',
  Occlusal = 'occlusal',
}

export enum ReceptorSize {
  Size0 = 0, // Infantil
  Size1 = 1, // Anteriors adults
  Size2 = 2, // Posteriors adults / estàndard
}

export enum ReceptorType {
  PhosphorPlate = 'phosphor_plate',
  DigitalSensor = 'digital_sensor',
  Film = 'film',
}

export enum XCPColor {
  Blue = 'blue',     // Anteriors
  Yellow = 'yellow', // Posteriors
  Red = 'red',       // Aletes de mossegada
}

export enum PatientType {
  Adult = 'adult',
  Child = 'child',
  Edentulous = 'edentulous',
  SpecialNeeds = 'special_needs',
}

export enum RadiographicError {
  Elongation = 'elongation',
  Foreshortening = 'foreshortening',
  Overlapping = 'overlapping',
  ConeCut = 'cone_cut',
  Underexposure = 'underexposure',
  Overexposure = 'overexposure',
  Motion = 'motion',
}

export enum SimulationMode {
  Tutorial = 'tutorial',
  Exam = 'exam',
  Free = 'free',
}

export enum LearningObjective {
  RA5 = 'RA5', // Aplicar tècniques per obtenir imatges de radiodiagnòstic
  RA6 = 'RA6', // Aplicar mesures de radioprotecció i qualitat
}

// ============================================================
// FÍSICA RADIOLÒGICA
// ============================================================

/**
 * Coeficient d'atenuació lineal (μ) per a cada material.
 * Basat en la Llei de Beer-Lambert: I = I₀ · e^(-μx)
 */
export interface MaterialProperties {
  name: string;
  attenuationCoefficient: number; // μ (cm⁻¹)
  density: number; // g/cm³
  atomicNumber: number; // Z efectiu
  color: string; // Per a visualització PBR
  radiopacity: 'radiolucent' | 'low' | 'medium' | 'high' | 'radiopaque';
}

/**
 * Materials predefinits per a la simulació
 */
export const RADIOLOGICAL_MATERIALS: Record<string, MaterialProperties> = {
  AIR: {
    name: 'Aire',
    attenuationCoefficient: 0.0,
    density: 0.001225,
    atomicNumber: 7.6,
    color: '#000000',
    radiopacity: 'radiolucent',
  },
  SOFT_TISSUE: {
    name: 'Teixit Tou',
    attenuationCoefficient: 0.15,
    density: 1.04,
    atomicNumber: 7.4,
    color: '#C97B7B',
    radiopacity: 'low',
  },
  BONE: {
    name: 'Os Alveolar',
    attenuationCoefficient: 0.40,
    density: 1.85,
    atomicNumber: 13.8,
    color: '#E8DCC8',
    radiopacity: 'medium',
  },
  DENTIN: {
    name: 'Dentina',
    attenuationCoefficient: 0.55,
    density: 2.1,
    atomicNumber: 14.5,
    color: '#E8DCC8',
    radiopacity: 'medium',
  },
  ENAMEL: {
    name: 'Esmalt',
    attenuationCoefficient: 0.85,
    density: 2.97,
    atomicNumber: 16.2,
    color: '#FAFAFA',
    radiopacity: 'high',
  },
  METAL: {
    name: 'Metall (Amalgama)',
    attenuationCoefficient: 1.0,
    density: 11.34,
    atomicNumber: 80,
    color: '#FFFFFF',
    radiopacity: 'radiopaque',
  },
  LEAD: {
    name: 'Plom (Protecció)',
    attenuationCoefficient: Infinity,
    density: 11.34,
    atomicNumber: 82,
    color: '#4A5568',
    radiopacity: 'radiopaque',
  },
};

export interface XRayBeam {
  origin: Vector3D;
  direction: Vector3D;
  fieldOfView: number; // graus
  intensity: number; // flux de fotons
  kV: number;
  mA: number;
  exposureTime: number; // segons
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface Quaternion4D {
  x: number;
  y: number;
  z: number;
  w: number;
}

// ============================================================
// ANATOMIA DENTAL
// ============================================================

export interface Tooth {
  /** Nomenclatura FDI (ex: 1.1, 2.4, 3.6) */
  fdiCode: string;
  quadrant: Quadrant;
  type: ToothType;
  position: Vector3D;
  rotation: Quaternion4D;
  
  /** Estructura interna per a simulació volumètrica */
  anatomy: {
    crown: {
      enamelThickness: number; // mm
      dentinThickness: number;
      pulpChamber: Vector3D;
    };
    root: {
      count: number;
      length: number; // mm
      apexPosition: Vector3D;
      curvature: number; // graus
    };
  };
  
  /** Condicions clíniques */
  pathology?: Pathology;
  restoration?: Restoration;
  /** Tractament endodòntic (conductes obturats amb gutaperxa) */
  endodontic?: boolean;
}

export interface Pathology {
  type: 'caries' | 'cyst' | 'abscess' | 'resorption' | 'fracture' | 'impaction';
  location: Vector3D;
  size: number; // mm
  severity: 'mild' | 'moderate' | 'severe';
  /** Només visible si la presa radiogràfica és de qualitat adequada */
  visibilityThreshold: {
    contrastMin: number;
    resolutionMin: number;
    angulationError: number; // graus màxims
  };
}

export interface Restoration {
  type: 'amalgam' | 'composite' | 'crown' | 'implant' | 'post';
  material: keyof typeof RADIOLOGICAL_MATERIALS;
  position: Vector3D;
  size: Vector3D;
}

export interface BoneVolume {
  corticalThickness: number;
  trabecularDensity: number;
  alveolarHeight: number;
  /** Pèrdua òssia per malaltia periodontal */
  boneLoss?: number; // mm
}

export interface PatientAvatar {
  id: string;
  type: PatientType;
  age: number;
  name: string; // Fictici
  sex?: 'M' | 'F';
  
  /** Anatomia dental completa (32 dents adultes o variable) */
  teeth: Tooth[];
  bone: BoneVolume;
  
  /** Plans de referència facials per a alineació */
  facialLandmarks: {
    camperPlane: Vector3D; // Pla de Camper
    frankfortPlane: Vector3D; // Pla de Frankfort
    midsagittalPlane: Vector3D;
  };
  
  /** Reaccions del pacient */
  comfortLevel: number; // 0-100
  gagReflexTriggered: boolean;
  
  /** Patologies ocultes que només es descobreixen amb bones preses */
  hiddenPathologies: Pathology[];
}

// ============================================================
// EQUIP I POSICIONAMENT
// ============================================================

export interface XRayUnit {
  id: string;
  model: string;
  
  /** Posició i orientació del capçal */
  head: {
    position: Vector3D;
    rotation: Quaternion4D;
  };
  
  /** Angulacions del tub */
  angulation: {
    vertical: number; // graus (positiu = cap amunt)
    horizontal: number; // graus
  };
  
  /** Característiques tècniques */
  specs: {
    focalSpotSize: number; // mm
    coneLength: number; // cm (curt 20cm / llarg 40cm)
    coneDiameter: number; // cm a la sortida
    maxKV: number;
    maxMA: number;
    minExposureTime: number;
  };
}

export interface Receptor {
  type: ReceptorType;
  size: ReceptorSize;
  dimensions: {
    width: number; // mm
    height: number;
    thickness: number;
  };
  
  /** Posició intraoral */
  position: Vector3D;
  rotation: Quaternion4D;
  
  /** Propietats del sensor */
  sensitivity: number; // 0-1
  resolution: number; // lp/mm
  dynamicRange: number; // bits
}

export interface XCPPositioner {
  color: XCPColor;
  compatibleReceptors: ReceptorSize[];
  angulationGuide: {
    verticalOptimal: number;
    horizontalOptimal: number;
    tolerance: number; // ± graus
  };
}

// ============================================================
// PARÀMETRES D'EXPOSICIÓ
// ============================================================

export interface ExposureSettings {
  kV: number; // 60-90
  mA: number; // 4-10
  time: number; // segons (0.08 - 2.0)
  
  /** Càlcul de dosi simulada (mGy) */
  calculatedDose: number;
  
  /** Índex d'exposició calculat */
  exposureIndex: number;
}

// ============================================================
// RADIOPROTECCIÓ
// ============================================================

export interface RadioprotectionChecklist {
  patientProtection: {
    leadApronPlaced: boolean;
    thyroidCollarPlaced: boolean;
    pregnancyChecked: boolean;
  };
  operatorProtection: {
    inSafeZone: boolean;
    doorClosed: boolean;
  };
  environmentalSafety: {
    xrayUnitCalibrated: boolean;
    signageVisible: boolean;
  };
}

export interface CriticalError {
  id: string;
  type: 'radioprotection' | 'positioning' | 'exposure';
  severity: 'warning' | 'critical';
  description: string;
  ra6Criterion?: string; // ex: '6.4'
  timestamp: Date;
}

// ============================================================
// IMATGE RADIOLÒGICA GENERADA
// ============================================================

export type DiagnosticZoneCategory = 'caries' | 'lesion' | 'bone_loss' | 'restoration';

export interface DiagnosticZone {
  id: string;
  category: DiagnosticZoneCategory;
  toothFdi: string;
  label: string;
  description: string;
  /** Coordenades normalitzades [0..1] sobre la imatge generada */
  x: number;
  y: number;
  /** Radi d'acceptació normalitzat respecte l'amplada/alçada mitjana */
  radius: number;
}

export interface RadiographicImage {
  id: string;
  sessionId: string;
  timestamp: Date;
  
  /** Dades de píxels (Uint8Array o similar) */
  pixelData: Uint8Array;
  width: number;
  height: number;
  
  /** Metadades tècniques */
  metadata: {
    technique: RadiographicTechnique;
    tooth: string; // FDI code
    quadrant: Quadrant;
    exposure: ExposureSettings;
    angulation: {
      vertical: number;
      horizontal: number;
    };
    receptor: ReceptorSize;
  };
  
  /** Errors detectats automàticament */
  detectedErrors: RadiographicError[];
  
  /** Qualitat diagnòstica */
  quality: {
    apexVisibility: boolean;
    crownVisibility: boolean;
    interproximalClarity: boolean;
    contrastAdequacy: boolean;
    overallScore: number; // 0-100
    diagnosticAdequacy: 'apt' | 'limited' | 'not_apt';
  };

  /** Zones diagnòstiques reals renderitzades (verificació interactiva al visor) */
  diagnosticZones?: DiagnosticZone[];
  /** Indica si s'ha aplicat artefacte real de desenfocament per moviment */
  motionBlurApplied?: boolean;
  /** Pèrdua òssia alveolar real (mm) reflectida a la placa */
  boneLossMm?: number;
}

// ============================================================
// AVALUACIÓ I ANALYTICS
// ============================================================

export interface LearningAnalytics {
  sessionId: string;
  studentId: string;
  timestamp: Date;
  
  /** RA6 - Radioprotecció (Criteri 6.4) */
  radioprotection: {
    leadApronPlaced: boolean;
    thyroidCollarPlaced: boolean;
    operatorInSafeZone: boolean;
    criticalErrors: number;
    score: number; // 0 | 50 | 100
    achieved: boolean;
  };
  
  /** RA5 - Precisió Geomètrica (Criteri 5.8) */
  geometricAccuracy: {
    verticalAngulation: {
      actual: number;
      optimal: number;
      error: number;
      score: number;
    };
    horizontalAngulation: {
      actual: number;
      optimal: number;
      error: number;
      score: number;
    };
    centering: {
      deviation_mm: number;
      tolerance: number;
      score: number;
    };
    overallScore: number;
  };
  
  /** RA5/RA6 - Qualitat Diagnòstica (Criteris 5.8, 6.7) */
  imageQuality: {
    apexVisibility: boolean;
    crownVisibility: boolean;
    interproximalClarity: boolean;
    contrastAdequacy: boolean;
    diagnosticAdequacy: 'apt' | 'limited' | 'not_apt';
    pathologiesDiscovered: string[];
    score: number;
  };
  
  /** Eficiència operativa */
  efficiency: {
    timeToComplete: number; // segons
    attemptsCount: number;
    protocolAdherence: number; // %
  };
}

// ============================================================
// GAMIFICACIÓ
// ============================================================

export type MissionDifficulty = 'bronze' | 'silver' | 'gold';

export interface Mission {
  id: string;
  title: string;
  description: string;
  difficulty: MissionDifficulty;
  learningObjectives: LearningObjective[];
  estimatedTime: number; // minuts
  
  /** Requisits per completar */
  requirements: {
    technique?: RadiographicTechnique;
    quadrant?: Quadrant;
    toothType?: ToothType;
    patientType?: PatientType;
    maxAngulationError?: number;
    maxExposureError?: number;
    radioprotectionRequired: boolean;
    discoverPathology?: string;
  };
  
  /** Recompenses */
  rewards: {
    xp: number;
    badge?: string;
    unlockMission?: string;
  };
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: Date;
  criteria: string;
}

export interface StudentProgress {
  studentId: string;
  totalXP: number;
  level: number;
  completedMissions: string[];
  unlockedAchievements: string[];
  imageGallery: RadiographicImage[];
  sessionHistory: LearningAnalytics[];
}

// ============================================================
// ESCENARI CLÍNIC
// ============================================================

export interface ClinicalScenario {
  id: string;
  title: string;
  description: string;
  
  /** Petició clínica que rep l'estudiant */
  clinicalRequest: {
    type: 'periapical' | 'bitewing' | 'occlusal' | 'series';
    region: string; // ex: "Quadrant 1" o "Premolars dret"
    tooth?: string; // FDI code específic
    indication: string; // Motiu clínic
  };
  
  /** Pacient assignat */
  patient: PatientAvatar;
  
  /** Configuració de l'equip */
  xrayUnit: XRayUnit;
  
  /** Paràmetres òptims (per a avaluació) */
  optimalSettings: {
    angulation: {
      vertical: number;
      horizontal: number;
    };
    exposure: ExposureSettings;
    receptorSize: ReceptorSize;
    technique: RadiographicTechnique;
  };
  
  /** Patologies ocultes que l'estudiant pot descobrir */
  hiddenFindings: Pathology[];
  
  /** Dificultat i mode */
  difficulty: MissionDifficulty;
  simulationMode: SimulationMode;
}

// ============================================================
// CONFIGURACIÓ DE SIMULACIÓ
// ============================================================

export interface SimulationConfig {
  mode: SimulationMode;
  language: 'ca' | 'es' | 'en';
  showGuides: boolean;
  showIdealBeam: boolean;
  timeLimit?: number; // segons (per a mode examen)
  difficulty: MissionDifficulty;
}

/**
 * Estat de la simulació (subset del SimulationStore usat pel XRayEngine)
 */
export interface SimulationState {
  currentSessionId: string | null;
  scenario: ClinicalScenario | null;
  patient: PatientAvatar | null;
  angulation: {
    vertical: number;
    horizontal: number;
  };
  centering: {
    deviationX: number;
    deviationY: number;
  };
  receptorSize: ReceptorSize;
  technique: RadiographicTechnique;
  exposureSettings: ExposureSettings;
}
