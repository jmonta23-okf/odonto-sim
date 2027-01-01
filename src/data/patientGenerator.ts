/**
 * Generador procedural de pacients simulats
 * Crea avatars amb anatomia dental realista i variabilitat clínica
 */
import {
  PatientAvatar,
  PatientType,
  Tooth,
  ToothType,
  Quadrant,
  BoneVolume,
  Pathology,
  Restoration,
  ClinicalScenario,
} from '@/types';
import type { ClinicalHistoryData } from '@/modules/anamnesis/ClinicalHistory';

// Noms ficticis catalans per a pacients simulats
const FEMALE_NAMES = [
  'Maria', 'Anna', 'Júlia', 'Laia', 'Marta', 'Carla', 'Paula', 'Alba',
  'Clara', 'Núria', 'Gemma', 'Montse', 'Rosa', 'Mercè', 'Carme', 'Judit'
];

const MALE_NAMES = [
  'Joan', 'Marc', 'David', 'Pol', 'Arnau', 'Jordi', 'Pere', 'Josep',
  'Antoni', 'Francesc', 'Albert', 'Oriol', 'Bernat', 'Guillem', 'Ferran', 'Pau'
];

const SURNAMES = [
  'García', 'Martínez', 'López', 'Sánchez', 'Puig', 'Ferrer', 'Serra', 'Vila',
  'Font', 'Soler', 'Costa', 'Sala', 'Pujol', 'Mas', 'Bosch', 'Riera',
  'Coll', 'Casas', 'Ribas', 'Torres', 'Vidal', 'Casals', 'Roca', 'Bosch'
];

export function isFemaleFirstName(name: string): boolean {
  const first = name.trim().split(/\s+/)[0] || '';
  return FEMALE_NAMES.includes(first);
}

/**
 * Genera un pacient simulat amb anatomia dental completa
 */
export function generatePatient(type: PatientType = PatientType.Adult): PatientAvatar {
  const id = `patient_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const age = getAgeByType(type);
  const { name, sex } = generateRandomNameAndSex();
  
  const teeth = generateDentition(type, age);
  const bone = generateBoneVolume(type, age);
  const facialLandmarks = generateFacialLandmarks(type);
  
  // Patologies ocultes (probabilitat segons edat/tipus)
  const hiddenPathologies = rollForPathologies(type, age);
  
  return {
    id,
    type,
    age,
    name,
    sex,
    teeth,
    bone,
    facialLandmarks,
    comfortLevel: 100,
    gagReflexTriggered: false,
    hiddenPathologies,
  };
}

function getAgeByType(type: PatientType): number {
  switch (type) {
    case PatientType.Child: return Math.floor(Math.random() * 6) + 6; // 6-12 anys
    case PatientType.Adult: return Math.floor(Math.random() * 47) + 18; // 18-65 anys
    case PatientType.Edentulous: return Math.floor(Math.random() * 20) + 65; // 65-85 anys
    case PatientType.SpecialNeeds: return Math.floor(Math.random() * 50) + 20;
    default: return 30;
  }
}

function generateRandomNameAndSex(): { name: string; sex: 'M' | 'F' } {
  const isFemale = Math.random() < 0.5;
  const pool = isFemale ? FEMALE_NAMES : MALE_NAMES;
  const name = pool[Math.floor(Math.random() * pool.length)];
  const surname1 = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
  const surname2 = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
  return {
    name: `${name} ${surname1} ${surname2}`,
    sex: isFemale ? 'F' : 'M',
  };
}

/**
 * Genera la dentició completa segons el tipus de pacient
 */
function generateDentition(type: PatientType, _age: number): Tooth[] {
  const teeth: Tooth[] = [];
  
  // Pacients edèntuls tenen menys dents
  const totalTeeth = type === PatientType.Edentulous 
    ? Math.floor(Math.random() * 8) + 4 // 4-12 dents
    : 32; // Adults i infants amb dentició completa
  
  for (let i = 1; i <= totalTeeth; i++) {
    const quadrant = getQuadrant(i);
    const positionInQuadrant = getPositionInQuadrant(i);
    const toothType = getToothType(positionInQuadrant);
    
    const tooth: Tooth = {
      fdiCode: `${quadrant}.${positionInQuadrant}`,
      quadrant,
      type: toothType,
      position: getToothPosition(quadrant, positionInQuadrant, type),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      anatomy: {
        crown: {
          enamelThickness: getEnamelThickness(toothType),
          dentinThickness: getDentinThickness(toothType),
          pulpChamber: { x: 0, y: 0, z: 0 },
        },
        root: {
          count: getRootCount(toothType),
          length: getRootLength(toothType),
          apexPosition: { x: 0, y: 0, z: 0 },
          curvature: Math.random() * 10, // 0-10 graus
        },
      },
    };
    
    // Possibilitat de restauracions i endodòncies (més freqüent en adults i sèniors)
    const restProb =
      type === PatientType.Edentulous
        ? 0.34
        : type === PatientType.Child
          ? 0.06
          : _age > 45
            ? 0.28
            : 0.18;
    if (Math.random() < restProb) {
      const rest = generateRandomRestoration(_age, type);
      tooth.restoration = rest;
      if (rest.type === 'post' || (rest.type === 'crown' && Math.random() < 0.55) || (rest.type === 'amalgam' && Math.random() < 0.18)) {
        tooth.endodontic = true;
      }
    } else if (type !== PatientType.Child && _age > 28 && Math.random() < 0.07) {
      tooth.endodontic = true;
    }
    
    teeth.push(tooth);
  }
  
  return teeth;
}

function getQuadrant(toothNumber: number): Quadrant {
  if (toothNumber <= 8) return Quadrant.UpperRight;
  if (toothNumber <= 16) return Quadrant.UpperLeft;
  if (toothNumber <= 24) return Quadrant.LowerLeft;
  return Quadrant.LowerRight;
}

function getPositionInQuadrant(toothNumber: number): number {
  const mod = toothNumber % 8;
  return mod === 0 ? 8 : mod;
}

function getToothType(position: number): ToothType {
  if (position <= 2) return ToothType.Incisor;
  if (position === 3) return ToothType.Canine;
  if (position <= 5) return ToothType.Premolar;
  return ToothType.Molar;
}

function getToothPosition(quadrant: Quadrant, position: number, _type: PatientType): { x: number; y: number; z: number } {
  // Posicions aproximades en l'arcada (cm)
  const isUpper = quadrant === Quadrant.UpperRight || quadrant === Quadrant.UpperLeft;
  const isRight = quadrant === Quadrant.UpperRight || quadrant === Quadrant.LowerRight;
  
  const xOffset = (position - 4.5) * 0.5 * (isRight ? 1 : -1);
  const yOffset = isUpper ? 3 : -3;
  const zOffset = Math.abs(position - 4.5) * 0.3;
  
  return { x: xOffset, y: yOffset, z: zOffset };
}

function getEnamelThickness(type: ToothType): number {
  switch (type) {
    case ToothType.Incisor: return 1.0;
    case ToothType.Canine: return 1.2;
    case ToothType.Premolar: return 1.5;
    case ToothType.Molar: return 2.0;
  }
}

function getDentinThickness(type: ToothType): number {
  switch (type) {
    case ToothType.Incisor: return 2.0;
    case ToothType.Canine: return 2.5;
    case ToothType.Premolar: return 3.0;
    case ToothType.Molar: return 4.0;
  }
}

function getRootCount(type: ToothType): number {
  switch (type) {
    case ToothType.Incisor: return 1;
    case ToothType.Canine: return 1;
    case ToothType.Premolar: return Math.random() < 0.5 ? 1 : 2;
    case ToothType.Molar: return Math.random() < 0.7 ? 3 : 2;
  }
}

function getRootLength(type: ToothType): number {
  switch (type) {
    case ToothType.Incisor: return 13;
    case ToothType.Canine: return 17;
    case ToothType.Premolar: return 14;
    case ToothType.Molar: return 12;
  }
}

function generateRandomRestoration(age = 35, patientType: PatientType = PatientType.Adult): Restoration {
  const roll = Math.random();
  let type: Restoration['type'];
  if (patientType === PatientType.Child) {
    type = roll < 0.7 ? 'composite' : 'amalgam';
  } else if (age > 48 || patientType === PatientType.Edentulous) {
    if (roll < 0.25) type = 'amalgam';
    else if (roll < 0.48) type = 'composite';
    else if (roll < 0.72) type = 'crown';
    else if (roll < 0.87) type = 'post';
    else type = 'implant';
  } else {
    if (roll < 0.35) type = 'composite';
    else if (roll < 0.62) type = 'amalgam';
    else if (roll < 0.8) type = 'crown';
    else if (roll < 0.92) type = 'post';
    else type = 'implant';
  }

  return {
    type,
    material: type === 'composite' ? 'DENTIN' : 'METAL',
    position: { x: 0, y: 0, z: 0 },
    size: { x: 0.3, y: 0.3, z: 0.3 },
  };
}

function generateBoneVolume(type: PatientType, age: number): BoneVolume {
  const baseThickness = type === PatientType.Child ? 0.3 : 0.5;
  let boneLoss = 0;
  if (type === PatientType.Edentulous) {
    boneLoss = 2.8 + Math.random() * 3.0; // Retracció moderada-severa
  } else if (age > 50) {
    boneLoss = Math.random() < 0.75 ? 1.8 + Math.random() * 3.4 : 0.6 + Math.random() * 0.9;
  } else if (age > 34 && Math.random() < 0.45) {
    boneLoss = 1.6 + Math.random() * 2.2; // Periodontitis inicial/moderada
  } else if (type !== PatientType.Child && Math.random() < 0.15) {
    boneLoss = 0.8 + Math.random() * 1.1;
  }

  return {
    corticalThickness: baseThickness + Math.random() * 0.2,
    trabecularDensity: Math.max(0.45, Math.min(0.95, 0.78 - boneLoss * 0.04 + (Math.random() - 0.5) * 0.16)),
    alveolarHeight: Math.max(5, (type === PatientType.Edentulous ? 8.5 : 12.5) - boneLoss * 0.6),
    boneLoss: Number(boneLoss.toFixed(1)),
  };
}

function generateFacialLandmarks(_type: PatientType) {
  return {
    camperPlane: { x: 0, y: 5, z: 0 },
    frankfortPlane: { x: 0, y: 4.5, z: 0 },
    midsagittalPlane: { x: 0, y: 0, z: 0 },
  };
}

/**
 * Genera patologies ocultes amb probabilitat controlada
 */
function rollForPathologies(type: PatientType, age: number): Pathology[] {
  const pathologies: Pathology[] = [];
  
  // Càries interproximal (més freqüent)
  if (Math.random() < 0.4) {
    pathologies.push({
      type: 'caries',
      location: { x: Math.random() * 2 - 1, y: 0, z: Math.random() * 2 - 1 },
      size: Math.random() * 2 + 1,
      severity: Math.random() < 0.3 ? 'severe' : Math.random() < 0.5 ? 'moderate' : 'mild',
      visibilityThreshold: {
        contrastMin: 0.6,
        resolutionMin: 5,
        angulationError: 5,
      },
    });
  }
  
  // Quist radicular (menys freqüent, requereix bona presa periapical)
  if (age > 30 && Math.random() < 0.15) {
    pathologies.push({
      type: 'cyst',
      location: { x: 0, y: -2, z: 0 },
      size: Math.random() * 5 + 3,
      severity: 'moderate',
      visibilityThreshold: {
        contrastMin: 0.7,
        resolutionMin: 8,
        angulationError: 3,
      },
    });
  }
  
  return pathologies;
}

/**
 * Genera les dades clíniques completes del pacient per a la Fase Pre-Clínica
 * Retorna l'objecte ClinicalHistoryData utilitzat pel component ClinicalHistory
 * 
 * RA4.3, RA4.4, RA4.7, RA6.1, RA6.2
 */
export function generatePatientData(scenario: ClinicalScenario): ClinicalHistoryData {
  const patient = scenario.patient || generatePatient(PatientType.Adult);
  
  // Determinar si aquest escenari té contraindicacions
  const scenarioId = scenario.id?.toLowerCase() || '';
  const hasSpecialCase = 
    scenarioId.includes('pregnant') || 
    scenarioId.includes('embaras') ||
    scenarioId.includes('radioterapia') ||
    scenarioId.includes('bifosfonat') ||
    scenarioId.includes('marcapassos') ||
    Math.random() < 0.15; // 15% de probabilitat d'incloure alguna alerta
  
  // Generar alertes clíniques segons el tipus de cas
  const alertes: ClinicalHistoryData['alertes'] = [];
  const medicacioActual: ClinicalHistoryData['medicacioActual'] = [];
  let estatGestacional: ClinicalHistoryData['estatGestacional'] = 'no_aplica';
  
  if (scenarioId.includes('pregnant') || scenarioId.includes('embaras')) {
    // Cas especial: embaràs
    const trimestres: ClinicalHistoryData['estatGestacional'][] = [
      'embarassada_1r_trimestre',
      'embarassada_2n_trimestre',
      'embarassada_3r_trimestre',
    ];
    estatGestacional = trimestres[Math.floor(Math.random() * trimestres.length)];
  }
  
  if (scenarioId.includes('radioterapia') || (hasSpecialCase && Math.random() < 0.3)) {
    alertes.push({
      tipus: 'radioterapia_previa',
      descripció: 'Antecedents de radioteràpia a la zona maxil·lofacial fa 3 anys',
      gravetat: 'alta',
    });
  }
  
  if (scenarioId.includes('bifosfonat') || (hasSpecialCase && Math.random() < 0.3)) {
    alertes.push({
      tipus: 'bifosfonats',
      descripció: 'Tractament amb àcid zoledrònic (bifosfonat IV) des de fa 2 anys',
      gravetat: 'critica',
    });
    medicacioActual.push({
      nom: 'Àcid zoledrònic',
      dosi: '4 mg IV cada 4 setmanes',
      motiu: 'Osteoporosi severa',
    });
  }
  
  if (scenarioId.includes('marcapassos') || (hasSpecialCase && Math.random() < 0.2)) {
    alertes.push({
      tipus: 'marcapassos',
      descripció: 'Portador de marcapassos cardíac (model Medtronic)',
      gravetat: 'mitjana',
    });
  }
  
  if (hasSpecialCase && Math.random() < 0.25) {
    alertes.push({
      tipus: 'anticoagulants',
      descripció: 'Tractament amb Sintrom (acenocumarol) per fibril·lació auricular',
      gravetat: 'mitjana',
    });
    medicacioActual.push({
      nom: 'Acenocumarol (Sintrom)',
      dosi: '4 mg/dia',
      motiu: 'Fibril·lació auricular',
    });
  }
  
  // Medicació comuna per a adults grans
  if (patient.age > 60 && Math.random() < 0.4) {
    medicacioActual.push({
      nom: 'Enalapril',
      dosi: '10 mg/dia',
      motiu: 'Hipertensió arterial',
    });
  }
  
  if (patient.age > 50 && Math.random() < 0.2) {
    medicacioActual.push({
      nom: 'Metformina',
      dosi: '850 mg/12h',
      motiu: 'Diabetis tipus 2',
    });
    alertes.push({
      tipus: 'diabetis_descontrolada',
      descripció: 'HbA1c: 8.2% (descompensada)',
      gravetat: 'mitjana',
    });
  }
  
  // Determinar el sexe basat en el nom
  const isFemale = FEMALE_NAMES.some(n => patient.name.startsWith(n));
  const sexe: 'M' | 'F' = isFemale ? 'F' : 'M';
  
  // Generar data de naixement
  const birthYear = new Date().getFullYear() - patient.age;
  const birthMonth = Math.floor(Math.random() * 12) + 1;
  const birthDay = Math.floor(Math.random() * 28) + 1;
  const dataNaixement = `${birthYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`;
  
  // NHC i SIP ficticis
  const nhc = `H2026-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`;
  const sip = `${Math.floor(Math.random() * 9000 + 1000)}-${Math.floor(Math.random() * 9000 + 1000)}-${Math.floor(Math.random() * 9000 + 1000)}`;
  const dni = `${Math.floor(Math.random() * 90000000 + 10000000)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`;
  
  // Dividir nom i cognoms
  const nameParts = patient.name.split(' ');
  const nom = nameParts[0] || 'Pacient';
  const cognoms = nameParts.slice(1).join(' ') || 'Sense cognoms';
  
  // Municipis catalans
  const MUNICIPIS = [
    { nom: 'Barcelona', cp: '08001' },
    { nom: "L'Hospitalet de Llobregat", cp: '08901' },
    { nom: 'Terrassa', cp: '08221' },
    { nom: 'Badalona', cp: '08911' },
    { nom: 'Sabadell', cp: '08201' },
    { nom: 'Girona', cp: '17001' },
    { nom: 'Lleida', cp: '25001' },
    { nom: 'Tarragona', cp: '43001' },
    { nom: 'Reus', cp: '43201' },
    { nom: 'Manresa', cp: '08240' },
    { nom: 'Vic', cp: '08500' },
    { nom: 'Igualada', cp: '08700' },
  ];
  const municipi = MUNICIPIS[Math.floor(Math.random() * MUNICIPIS.length)];
  
  return {
    nhc,
    sip,
    dni,
    nom,
    cognoms,
    dataNaixement,
    edat: patient.age,
    sexe,
    adreca: {
      carrer: `Carrer ${['Major', 'de la Pau', 'Nou', 'de Gràcia', 'de Sants'][Math.floor(Math.random() * 5)]} ${Math.floor(Math.random() * 150) + 1}`,
      municipi: municipi.nom,
      cp: municipi.cp,
    },
    telefon: `+34 6${Math.floor(Math.random() * 9)}${Math.floor(Math.random() * 10000000).toString().padStart(7, '0')}`,
    email: `${nom.toLowerCase()}.${cognoms.split(' ')[0].toLowerCase()}@exemple.cat`,
    mutua: (['CatSalut', 'CatSalut', 'CatSalut', 'MUFACE', 'Privada'] as const)[Math.floor(Math.random() * 5)],
    
    al·lergies: Math.random() < 0.2 ? ['Penicil·lina'] : [],
    medicacioActual,
    habitTabac: (['no', 'no', 'no', 'ocasional', 'diari'] as const)[Math.floor(Math.random() * 5)],
    consumAlcohol: (['no', 'ocasional', 'ocasional', 'diari'] as const)[Math.floor(Math.random() * 4)],
    
    estatGestacional,
    
    cariesPrèvies: Math.floor(Math.random() * 8),
    tractamentsAnteriors: Math.random() < 0.5 ? ['Obturació 3.6', 'Endodòncia 4.6'] : [],
    ultimaVisita: Math.random() < 0.3 ? 'Fa 2 anys' : Math.random() < 0.6 ? 'Fa 1 any' : 'Fa 6 mesos',
    higieneBucodental: {
      freqüènciaRaspallat: (['1_al_dia', '2_al_dia', '2_al_dia', '3_al_dia'] as const)[Math.floor(Math.random() * 4)],
      sedaDental: Math.random() > 0.5,
      col·lutori: Math.random() > 0.6,
    },
    
    alertes,
    
    signesExploracio: {
      mucosaOral: Math.random() > 0.9 ? 'alterada' : 'normal',
      genives: (['sanes', 'sanes', 'gingivitis', 'periodontitis'] as const)[Math.floor(Math.random() * 4)],
      dents: patient.type === 'edentulous' ? 'edentul_parcial' : 'completes',
      oclusio: (['normal', 'normal', 'maloclusio_classe_1', 'maloclusio_classe_2'] as const)[Math.floor(Math.random() * 4)],
    },
  };
}

/**
 * Genera un lot de pacients simulats per al seed inicial
 */
export function generatePatientBatch(count: number = 50): PatientAvatar[] {
  const patients: PatientAvatar[] = [];
  const types: PatientType[] = [PatientType.Adult, PatientType.Adult, PatientType.Adult, PatientType.Adult, PatientType.Child, PatientType.Child, PatientType.Edentulous, PatientType.SpecialNeeds];
  
  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(Math.random() * types.length)];
    patients.push(generatePatient(type));
  }
  
  return patients;
}

// ============================================================
// GENERADOR D'ESCENARIS CLÍNICS
// ============================================================

import {
  XRayUnit,
  RadiographicTechnique,
  ReceptorSize,
  SimulationMode,
  MissionDifficulty,
} from '@/types';

/**
 * Plantilles d'escenaris clínics predefinits
 */
export const SCENARIO_TEMPLATES: ClinicalScenario[] = [
  {
    id: 'bronze-1',
    title: "Primera Periapical",
    description: "Periapical del 1.6 en pacient adult",
    clinicalRequest: {
      type: 'periapical',
      region: 'Quadrant 1',
      tooth: '1.6',
      indication: "Avaluació periapical del primer molar superior dret",
    },
    patient: generatePatient(PatientType.Adult),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: 28, horizontal: 30 },
      exposure: { kV: 70, mA: 8, time: 0.2, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size2,
      technique: RadiographicTechnique.BisectingAngle,
    },
    hiddenFindings: [],
    difficulty: 'bronze',
    simulationMode: SimulationMode.Tutorial,
  },
  {
    id: 'bronze-2',
    title: "Protecció Bàsica",
    description: "Completar checklist de radioprotecció",
    clinicalRequest: {
      type: 'periapical',
      region: 'Quadrant 1',
      tooth: '1.1',
      indication: "Periapical de l'incisiu central superior dret",
    },
    patient: generatePatient(PatientType.Adult),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: 42, horizontal: 0 },
      exposure: { kV: 65, mA: 7, time: 0.15, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size1,
      technique: RadiographicTechnique.BisectingAngle,
    },
    hiddenFindings: [],
    difficulty: 'bronze',
    simulationMode: SimulationMode.Tutorial,
  },
  {
    id: 'bronze-3',
    title: "Angle Correcte",
    description: "Ajustar angulació dins de ±5°",
    clinicalRequest: {
      type: 'periapical',
      region: 'Quadrant 2',
      tooth: '2.4',
      indication: "Periapical del primer premolar superior esquerre",
    },
    patient: generatePatient(PatientType.Adult),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: 30, horizontal: -20 },
      exposure: { kV: 68, mA: 8, time: 0.18, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size2,
      technique: RadiographicTechnique.BisectingAngle,
    },
    hiddenFindings: [],
    difficulty: 'bronze',
    simulationMode: SimulationMode.Tutorial,
  },
  {
    id: 'silver-1',
    title: "Aleta de Mossegada",
    description: "Detectar càries interproximal oculta",
    clinicalRequest: {
      type: 'bitewing',
      region: 'Premolars dret',
      tooth: '1.5',
      indication: "Aleta de mossegadi per a detecció de càries interproximals",
    },
    patient: generatePatient(PatientType.Adult),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: 0, horizontal: 25 },
      exposure: { kV: 70, mA: 8, time: 0.16, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size2,
      technique: RadiographicTechnique.Bitewing,
    },
    hiddenFindings: [
      {
        type: 'caries',
        location: { x: 0.5, y: 0, z: 0 },
        size: 1.5,
        severity: 'moderate',
        visibilityThreshold: { contrastMin: 0.6, resolutionMin: 5, angulationError: 5 },
      },
    ],
    difficulty: 'silver',
    simulationMode: SimulationMode.Tutorial,
  },
  {
    id: 'silver-2',
    title: "Sèrie Completa Q1",
    description: "4 periapicals del quadrant 1",
    clinicalRequest: {
      type: 'series',
      region: 'Quadrant 1 complet',
      indication: "Sèrie periapical completa del quadrant 1 superior dret",
    },
    patient: generatePatient(PatientType.Adult),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: 35, horizontal: 15 },
      exposure: { kV: 70, mA: 8, time: 0.2, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size2,
      technique: RadiographicTechnique.BisectingAngle,
    },
    hiddenFindings: [],
    difficulty: 'silver',
    simulationMode: SimulationMode.Tutorial,
  },
  {
    id: 'silver-3',
    title: "Pacient Sensible",
    description: "Gestionar reflex de nàusea",
    clinicalRequest: {
      type: 'periapical',
      region: 'Quadrant 1',
      tooth: '1.7',
      indication: "Periapical del segon molar superior (pacient amb reflex de nàusea)",
    },
    patient: generatePatient(PatientType.SpecialNeeds),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: 28, horizontal: 35 },
      exposure: { kV: 70, mA: 8, time: 0.18, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size2,
      technique: RadiographicTechnique.BisectingAngle,
    },
    hiddenFindings: [],
    difficulty: 'silver',
    simulationMode: SimulationMode.Tutorial,
  },
  {
    id: 'gold-1',
    title: "Dia Complex",
    description: "5 pacients en 30 minuts simulats",
    clinicalRequest: {
      type: 'series',
      region: 'Múltiples regions',
      indication: "Jornada completa de radiodiagnòstic amb 5 pacients diferents",
    },
    patient: generatePatient(PatientType.Adult),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: 30, horizontal: 20 },
      exposure: { kV: 70, mA: 8, time: 0.2, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size2,
      technique: RadiographicTechnique.BisectingAngle,
    },
    hiddenFindings: [
      {
        type: 'caries',
        location: { x: 0, y: 0, z: 0 },
        size: 2,
        severity: 'severe',
        visibilityThreshold: { contrastMin: 0.7, resolutionMin: 8, angulationError: 3 },
      },
    ],
    difficulty: 'gold',
    simulationMode: SimulationMode.Exam,
  },
  {
    id: 'gold-2',
    title: "Auditoria de Qualitat",
    description: "Revisar 10 imatges i detectar errors",
    clinicalRequest: {
      type: 'periapical',
      region: 'Quadrant 3',
      tooth: '3.6',
      indication: "Auditoria de qualitat radiològica - Identificació d'errors",
    },
    patient: generatePatient(PatientType.Adult),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: -5, horizontal: -30 },
      exposure: { kV: 70, mA: 8, time: 0.2, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size2,
      technique: RadiographicTechnique.BisectingAngle,
    },
    hiddenFindings: [],
    difficulty: 'gold',
    simulationMode: SimulationMode.Exam,
  },
  {
    id: 'gold-3',
    title: "Projecte Intermodular",
    description: "Protocol de qualitat radiològica",
    clinicalRequest: {
      type: 'series',
      region: 'Completa',
      indication: "Disseny i implementació d'un protocol de qualitat radiològica",
    },
    patient: generatePatient(PatientType.Adult),
    xrayUnit: generateDefaultXRayUnit(),
    optimalSettings: {
      angulation: { vertical: 30, horizontal: 0 },
      exposure: { kV: 70, mA: 8, time: 0.2, calculatedDose: 0, exposureIndex: 0 },
      receptorSize: ReceptorSize.Size2,
      technique: RadiographicTechnique.ParallelTechnique,
    },
    hiddenFindings: [],
    difficulty: 'gold',
    simulationMode: SimulationMode.Free,
  },
];

/**
 * Genera un equip de Raigs X per defecte
 */
function generateDefaultXRayUnit(): XRayUnit {
  return {
    id: `xray_${Date.now()}`,
    model: 'Gendex Expert-DC',
    head: {
      position: { x: 0, y: 2.5, z: -2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    angulation: { vertical: 0, horizontal: 0 },
    specs: {
      focalSpotSize: 0.7,
      coneLength: 20,
      coneDiameter: 6,
      maxKV: 90,
      maxMA: 10,
      minExposureTime: 0.08,
    },
  };
}

/**
 * Genera un escenari clínic aleatori segons la dificultat
 */
export function generateRandomScenario(difficulty: MissionDifficulty = 'bronze'): ClinicalScenario {
  // Filtrar plantilles per dificultat
  const candidates = SCENARIO_TEMPLATES.filter(s => s.difficulty === difficulty);
  
  // Si no n'hi ha, agafar qualsevol
  const pool = candidates.length > 0 ? candidates : SCENARIO_TEMPLATES;
  
  // Seleccionar aleatòriament
  const template = pool[Math.floor(Math.random() * pool.length)];
  
  // Generar un pacient nou per a cada escenari
  const patientTypes: PatientType[] = 
    difficulty === 'bronze' ? [PatientType.Adult]
    : difficulty === 'silver' ? [PatientType.Adult, PatientType.Child]
    : [PatientType.Adult, PatientType.Child, PatientType.Edentulous, PatientType.SpecialNeeds];
  
  const patientType = patientTypes[Math.floor(Math.random() * patientTypes.length)];
  const newPatient = generatePatient(patientType);
  
  // Clonar la plantilla amb el pacient nou
  return {
    ...template,
    id: `${template.id}_${Date.now()}`,
    patient: newPatient,
    xrayUnit: generateDefaultXRayUnit(),
    simulationMode: SimulationMode.Tutorial,
  };
}
