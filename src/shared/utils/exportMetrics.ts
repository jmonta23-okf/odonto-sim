/**
 * Utilitat d'exportació de mètriques en format JSON
 * 
 * Genera un fitxer JSON estandarditzat amb totes les mètriques de la sessió
 * perquè puguin ser recollides pel Taulell de Comandament Docent
 * (dashboard extern per a la generació de notes per RA).
 * 
 * Schema del JSON de sortida:
 * - metadata: informació del simulador, alumne, data i escenari
 * - curriculum: mapping als RA i criteris oficials (RD 769/2014)
 * - radioprotection: RA6 (criteris 6.4, 6.5)
 * - geometricAccuracy: RA5 (criteri 5.8)
 * - imageQuality: RA5/RA6 (criteris 5.8, 6.7)
 * - efficiency: temps i intents
 * - scoring: puntuació global i qualificació final
 */

import type { LearningAnalytics, ClinicalScenario, SimulationMode } from '@/types';
import { computeScore, scorePreClinical } from '@/shared/utils/scoring';

export interface SessionMetricsExport {
  /** Versió de l'schema (per garantir compatibilitat amb el Taulell Docent) */
  schemaVersion: '1.0.0';
  
  /** Metadades de la sessió */
  metadata: {
    sessionId: string;
    exportDate: string; // ISO 8601
    simulator: {
      name: 'ODONTO-SIM v1.0';
      version: string;
      module: '0732 - Exploració de la cavitat oral';
      cycle: 'CFGS Higiene Bucodental';
    };
    student: {
      /** Nom complet de l'alumne: S'OMET si l'exportació és pseudonimitzada (per defecte) */
      name?: string;
      studentId: string; // Codi o àlies sanititzat (ID intern)
      sessionStart: string; // ISO 8601
      sessionEnd: string;   // ISO 8601
    };
    scenario: {
      id: string;
      title: string;
      difficulty: string;
      simulationMode: SimulationMode;
      clinicalRequest: {
        type: string;
        region: string;
        tooth?: string;
        indication: string;
      };
      patient: {
        type: string;
        age: number;
        name: string;
      };
    };
  };
  
  /** Mapping curricular oficial */
  curriculum: {
    royalDecree: 'RD 769/2014';
    module: '0732';
    learningResults: {
      RA4: {
        description: "Efectua l'anamnesi i l'exploració de la cavitat bucodental, identificant-ne les seves característiques.";
        criteria: ['4.3', '4.4', '4.7'];
      };
      RA5: {
        description: string;
        criteria: ['5.4', '5.6', '5.8'];
      };
      RA6: {
        description: string;
        criteria: ['6.1', '6.2', '6.4', '6.5', '6.7'];
      };
    };
  };
  
  /** RA4 - Anamnesi i Exploració (FASE PRE-CLÍNICA) */
  anamnesisAndExploration: {
    historyReviewed: boolean;
    anamnesisCompleted: boolean;
    anamnesisResponses: Record<string, string | number>;
    significantDataDetected: boolean;
    explorationSignsRecognized: boolean;
    score: number;
    criteriaEvaluated: {
      '4.3': {
        description: string;
        passed: boolean;
      };
      '4.4': {
        description: string;
        passed: boolean;
      };
      '4.7': {
        description: string;
        passed: boolean;
      };
    };
  };
  
  /** FASE PREPARACIÓ DEL GABINET (RA1, RA2, RA3, RA7) */
  cabinetPreparation: {
    equipment: { score: number; completed: boolean } | null;
    sterilization: { score: number; completed: boolean } | null;
    emotionalState: { score: number; completed: boolean } | null;
    ohsEnvironment: { score: number; completed: boolean } | null;
    averageScore: number;
    criteriaEvaluated: {
      '1.1': {
        description: string;
        passed: boolean;
      };
      '2.7': {
        description: string;
        passed: boolean;
      };
      '3.3': {
        description: string;
        passed: boolean;
      };
      '7.5': {
        description: string;
        passed: boolean;
      };
    };
  };
  
  /** RA6.1 i RA6.2 - Biologia i Normativa (FASE PRE-CLÍNICA) */
  radiobiologyAndLaw: {
    biologyModuleCompleted: boolean;
    legalModuleCompleted: boolean;
    quizScore: number;
    justificationDecision: 'apta' | 'no_apta' | 'ajornada' | 'amb_proteccio_extra';
    justificationRatio: number;
    contraindicationsDetected: string[];
    techniqueSelected: 'bisectriu' | 'paralelisme' | null;
    techniqueAppropriate: boolean;
    score: number;
    criteriaEvaluated: {
      '6.1': {
        description: string;
        passed: boolean;
      };
      '6.2': {
        description: string;
        passed: boolean;
      };
      '5.6': {
        description: string;
        passed: boolean;
      };
    };
  };
  
  /** RA6 - Radioprotecció */
  radioprotection: {
    leadApronPlaced: boolean;
    thyroidCollarPlaced: boolean;
    operatorInSafeZone: boolean;
    criticalErrors: number;
    score: number;
    achieved: boolean;
    criteriaEvaluated: {
      '6.4': {
        description: string;
        passed: boolean;
      };
      '6.5': {
        description: string;
        passed: boolean;
      };
    };
  };
  
  /** RA5 - Precisió Geomètrica */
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
    criterionEvaluated: {
      '5.8': {
        description: string;
        passed: boolean;
      };
    };
  };
  
  /** Qualitat Diagnòstica de la Imatge */
  imageQuality: {
    apexVisibility: boolean;
    crownVisibility: boolean;
    interproximalClarity: boolean;
    contrastAdequacy: boolean;
    diagnosticAdequacy: 'apt' | 'limited' | 'not_apt';
    pathologiesDiscovered: string[];
    score: number;
    criteriaEvaluated: {
      '6.7': {
        description: string;
        passed: boolean;
      };
    };
  };
  
  /** Eficiència Operativa */
  efficiency: {
    timeToComplete: number;
    attemptsCount: number;
    protocolAdherence: number;
  };
  
  /** Puntuació Global */
  scoring: {
    overallScore: number;
    grade: 'Excel·lent' | 'Notable' | 'Apte' | 'No Apte';
    ra5Score: number;
    ra6Score: number;
    passed: boolean;
  };
  
  /** Reflexió metacognitiva de l'alumne (opcional, màx. 1.000 caràcters) */
  reflection?: string;

  /** Signatura digital (opcional, per validar que el JSON no ha estat alterat) */
  integrity: {
    hash: string;
    generatedBy: 'ODONTO-SIM v1.0 Simulator';
  };
}

/** Longitud màxima de la reflexió metacognitiva */
export const MAX_REFLECTION_LENGTH = 1000;

export interface ExportMetricsOptions {
  /**
   * Si és true (PER DEFECTE), omet el nom de l'alumne i substitueix el nom
   * del pacient simulat per un identificador genèric. Manté el codi/àlies.
   */
  anonymized?: boolean;
  /** Reflexió metacognitiva de l'alumne (es retalla a MAX_REFLECTION_LENGTH) */
  reflection?: string;
}

/** Normalitza un codi/àlies d'alumne perquè sigui segur com a identificador */
export function sanitizeStudentAlias(alias: string): string {
  const clean = (alias || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return clean || 'alumne';
}

/**
 * Genera l'objecte JSON d'exportació a partir dels analytics de la sessió
 */
export function buildSessionMetrics(
  analytics: LearningAnalytics,
  scenario: ClinicalScenario,
  studentName: string,
  sessionStartTime: Date | null,
  preClinicalData?: any,
  preparationScores?: {
    equipment?: { score: number; completed: boolean } | null;
    sterilization?: { score: number; completed: boolean } | null;
    emotional?: { score: number; completed: boolean } | null;
    ohs?: { score: number; completed: boolean } | null;
  },
  options: ExportMetricsOptions = {},
): SessionMetricsExport {
  const sessionEnd = new Date();
  const sessionStart = sessionStartTime || sessionEnd;

  // Pseudonimització ACTIVADA per defecte
  const anonymized = options.anonymized !== false;
  // Reflexió opcional: retallada i amb longitud limitada
  const reflection = (options.reflection ?? '').trim().slice(0, MAX_REFLECTION_LENGTH);

  // Normalitzar el codi/àlies com a ID intern (sense accents, només [a-z0-9_])
  const studentId = sanitizeStudentAlias(studentName);
  
  // Puntuacions globals amb el motor unificat (shared/utils/scoring.ts)
  const ra5Score = analytics.geometricAccuracy.overallScore;
  const ra6Score = analytics.radioprotection.score;

  // Fase pre-clínica: només compta si s'ha completat (biologia + normativa + tècnica)
  const preClinicalCompleted = Boolean(
    preClinicalData &&
      preClinicalData.biologyCompleted &&
      preClinicalData.legalCompleted &&
      preClinicalData.technique !== null &&
      preClinicalData.technique !== undefined
  );
  const preClinicalScores = preClinicalCompleted
    ? scorePreClinical({
        historyReviewed: true,
        anamnesisResponsesCount: Object.keys(preClinicalData.anamnesisResponses || {}).length,
        techniqueSelected: true,
        biologyCompleted: Boolean(preClinicalData.biologyCompleted),
        legalCompleted: Boolean(preClinicalData.legalCompleted),
      })
    : null;

  const scoreResult = computeScore({
    preClinical: preClinicalScores,
    simulation: {
      ra5: ra5Score,
      ra6: ra6Score,
      imageQuality: analytics.imageQuality.score,
    },
    inSafeZone: analytics.radioprotection.operatorInSafeZone,
  });

  const overallScore = scoreResult.overallScore;
  const grade = scoreResult.grade;
  const passed = scoreResult.passed;
  
  // Dades de la fase pre-clínica (si existeixen)
  const preClinicalAnamnesis = preClinicalData ? {
    historyReviewed: true,
    anamnesisCompleted: Object.keys(preClinicalData.anamnesisResponses || {}).length > 0,
    anamnesisResponses: preClinicalData.anamnesisResponses || {},
    significantDataDetected: preClinicalData.hasContraindication || (preClinicalData.contraindications?.length > 0),
    explorationSignsRecognized: true,
    score: preClinicalData.hasContraindication ? 100 : 70,
    criteriaEvaluated: {
      '4.3': {
        description: "Diferencia les dades significatives de l'anamnesi bucodental.",
        passed: Object.keys(preClinicalData.anamnesisResponses || {}).length >= 5,
      },
      '4.4': {
        description: "Reconeix els signes de l'exploració normal.",
        passed: true,
      },
      '4.7': {
        description: 'Emplena els documents de registre amb les patologies detectades.',
        passed: preClinicalData.hasContraindication || !preClinicalData.contraindications?.length,
      },
    },
  } : {
    historyReviewed: false,
    anamnesisCompleted: false,
    anamnesisResponses: {},
    significantDataDetected: false,
    explorationSignsRecognized: false,
    score: 0,
    criteriaEvaluated: {
      '4.3': { description: "Diferencia les dades significatives de l'anamnesi bucodental.", passed: false },
      '4.4': { description: "Reconeix els signes de l'exploració normal.", passed: false },
      '4.7': { description: 'Emplena els documents de registre amb les patologies detectades.', passed: false },
    },
  };
  
  const preClinicalBiology = preClinicalData ? {
    biologyModuleCompleted: preClinicalData.biologyCompleted,
    legalModuleCompleted: preClinicalData.legalCompleted,
    quizScore: 100,
    justificationDecision: preClinicalData.justification?.decision || 'apta',
    justificationRatio: preClinicalData.justification?.ratio || 0,
    contraindicationsDetected: preClinicalData.contraindications || [],
    techniqueSelected: preClinicalData.technique,
    techniqueAppropriate: preClinicalData.technique !== null,
    score: preClinicalData.biologyCompleted && preClinicalData.legalCompleted ? 100 : 50,
    criteriaEvaluated: {
      '6.1': {
        description: 'Identifica els efectes biològics de les radiacions ionitzants.',
        passed: preClinicalData.biologyCompleted || false,
      },
      '6.2': {
        description: 'Enumera la normativa, legislació i requisits tècnicoadministratius.',
        passed: preClinicalData.legalCompleted || false,
      },
      '5.6': {
        description: 'Selecciona la tècnica per obtenir la imatge.',
        passed: preClinicalData.technique !== null,
      },
    },
  } : {
    biologyModuleCompleted: false,
    legalModuleCompleted: false,
    quizScore: 0,
    justificationDecision: 'apta' as const,
    justificationRatio: 0,
    contraindicationsDetected: [],
    techniqueSelected: null,
    techniqueAppropriate: false,
    score: 0,
    criteriaEvaluated: {
      '6.1': { description: 'Identifica els efectes biològics de les radiacions ionitzants.', passed: false },
      '6.2': { description: 'Enumera la normativa, legislació i requisits tècnicoadministratius.', passed: false },
      '5.6': { description: 'Selecciona la tècnica per obtenir la imatge.', passed: false },
    },
  };
  
  return {
    schemaVersion: '1.0.0',
    metadata: {
      sessionId: analytics.sessionId,
      exportDate: sessionEnd.toISOString(),
      simulator: {
        name: 'ODONTO-SIM v1.0',
        version: '1.0.0',
        module: '0732 - Exploració de la cavitat oral',
        cycle: 'CFGS Higiene Bucodental',
      },
      student: {
        ...(anonymized ? {} : { name: studentName }),
        studentId,
        sessionStart: sessionStart.toISOString(),
        sessionEnd: sessionEnd.toISOString(),
      },
      scenario: {
        id: scenario.id,
        title: scenario.title,
        difficulty: scenario.difficulty,
        simulationMode: scenario.simulationMode,
        clinicalRequest: {
          type: scenario.clinicalRequest.type,
          region: scenario.clinicalRequest.region,
          tooth: scenario.clinicalRequest.tooth,
          indication: scenario.clinicalRequest.indication,
        },
        patient: {
          type: scenario.patient.type,
          age: scenario.patient.age,
          name: anonymized ? 'Pacient simulat' : scenario.patient.name,
        },
      },
    },
    curriculum: {
      royalDecree: 'RD 769/2014',
      module: '0732',
      learningResults: {
        RA4: {
          description: "Efectua l'anamnesi i l'exploració de la cavitat bucodental, identificant-ne les seves característiques.",
          criteria: ['4.3', '4.4', '4.7'],
        },
        RA5: {
          description: 'Aplicar tècniques per obtenir imatges de radiodiagnòstic dental, seleccionant paràmetres radiològics.',
          criteria: ['5.4', '5.6', '5.8'],
        },
        RA6: {
          description: 'Aplicar mesures de radioprotecció i qualitat del radiodiagnòstic dental, interpretant la normativa específica.',
          criteria: ['6.1', '6.2', '6.4', '6.5', '6.7'],
        },
      },
    },
    anamnesisAndExploration: preClinicalAnamnesis,
    cabinetPreparation: {
      equipment: preparationScores?.equipment || null,
      sterilization: preparationScores?.sterilization || null,
      emotionalState: preparationScores?.emotional || null,
      ohsEnvironment: preparationScores?.ohs || null,
      averageScore: (() => {
        const scores = [
          preparationScores?.equipment?.score,
          preparationScores?.sterilization?.score,
          preparationScores?.emotional?.score,
          preparationScores?.ohs?.score,
        ].filter(s => s != null) as number[];
        return scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
      })(),
      criteriaEvaluated: {
        '1.1': {
          description: 'Identifica les parts de l\'equip dental i els seus components.',
          passed: (preparationScores?.equipment?.score || 0) >= 75,
        },
        '2.7': {
          description: 'Esterilitza l\'instrumental usat al gabinet segons protocols.',
          passed: (preparationScores?.sterilization?.score || 0) >= 75,
        },
        '3.3': {
          description: 'Selecciona la tècnica comunicativa segons actituds i estats emocionals detectats.',
          passed: (preparationScores?.emotional?.score || 0) >= 75,
        },
        '7.5': {
          description: 'Classifica els residus generats per fer-ne la retirada selectiva.',
          passed: (preparationScores?.ohs?.score || 0) >= 75,
        },
      },
    },
    radiobiologyAndLaw: preClinicalBiology,
    radioprotection: {
      ...analytics.radioprotection,
      criteriaEvaluated: {
        '6.4': {
          description: 'Classifica les mesures de protecció radiològica específica de radiodiagnòstic dental.',
          passed: analytics.radioprotection.leadApronPlaced 
                 && analytics.radioprotection.thyroidCollarPlaced,
        },
        '6.5': {
          description: 'Observa les mesures de protecció en les simulacions relacionades amb el radiodiagnòstic.',
          passed: analytics.radioprotection.operatorInSafeZone,
        },
      },
    },
    geometricAccuracy: {
      ...analytics.geometricAccuracy,
      criterionEvaluated: {
        '5.8': {
          description: 'Efectua el tractament digital de la imatge.',
          passed: analytics.geometricAccuracy.overallScore >= 50,
        },
      },
    },
    imageQuality: {
      ...analytics.imageQuality,
      criteriaEvaluated: {
        '6.7': {
          description: 'Estableix els criteris de qualitat en radiodiagnòstic.',
          passed: analytics.imageQuality.diagnosticAdequacy === 'apt',
        },
      },
    },
    efficiency: analytics.efficiency,
    scoring: {
      overallScore,
      grade: grade as SessionMetricsExport['scoring']['grade'],
      ra5Score,
      ra6Score,
      passed,
    },
    ...(reflection ? { reflection } : {}),
    integrity: {
      hash: generateHash(analytics.sessionId, overallScore, studentId),
      generatedBy: 'ODONTO-SIM v1.0 Simulator',
    },
  };
}

/**
 * Genera un hash simple per validar la integritat del JSON
 * (no és criptogràfic, només per detectar modificacions accidentals)
 */
function generateHash(sessionId: string, score: number, studentId: string): string {
  const input = `${sessionId}|${score}|${studentId}|odonto-sim-v1.0`;
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

/**
 * Descàrrega el JSON com a fitxer al dispositiu de l'usuari
 */
export function downloadMetricsJSON(
  analytics: LearningAnalytics,
  scenario: ClinicalScenario,
  studentName: string,
  sessionStartTime: Date | null,
  preClinicalData?: any,
  preparationScores?: {
    equipment?: { score: number; completed: boolean } | null;
    sterilization?: { score: number; completed: boolean } | null;
    emotional?: { score: number; completed: boolean } | null;
    ohs?: { score: number; completed: boolean } | null;
  },
  options: ExportMetricsOptions = {},
): void {
  const metrics = buildSessionMetrics(
    analytics,
    scenario,
    studentName,
    sessionStartTime,
    preClinicalData,
    preparationScores,
    options,
  );

  // Generar nom de fitxer: metrics_<codi_alumne>_YYYYMMDD_HHMMSS.json
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');
  const studentId = metrics.metadata.student.studentId;
  const fileName = `metrics_${studentId}_${dateStr}_${timeStr}.json`;
  
  // Crear el fitxer i forçar la descàrrega
  const jsonString = JSON.stringify(metrics, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  // Guardar també a IndexedDB (opcional, per a futur sync amb Taulell Docent)
  saveToLocalStorage(metrics);
}

/**
 * Guarda una còpia local del JSON per a futura sincronització
 * amb el Taulell de Comandament Docent
 */
function saveToLocalStorage(metrics: SessionMetricsExport): void {
  try {
    const key = 'odontosim_session_exports';
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    existing.push({
      fileName: `metrics_${metrics.metadata.student.studentId}_${metrics.metadata.exportDate.split('T')[0]}.json`,
      timestamp: metrics.metadata.exportDate,
      student: metrics.metadata.student.name,
      overallScore: metrics.scoring.overallScore,
      grade: metrics.scoring.grade,
      data: metrics,
    });
    // Mantenir només els últims 50 exports
    const trimmed = existing.slice(-50);
    localStorage.setItem(key, JSON.stringify(trimmed));
  } catch (error) {
    console.warn('No s\'ha pogut guardar l\'exportació a localStorage:', error);
  }
}

/**
 * Recupera totes les sessions exportades localment
 * (útil per al futur Taulell Docent)
 */
export function getLocalSessionExports(): SessionMetricsExport[] {
  try {
    const key = 'odontosim_session_exports';
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    return existing.map((item: { data: SessionMetricsExport }) => item.data);
  } catch {
    return [];
  }
}
