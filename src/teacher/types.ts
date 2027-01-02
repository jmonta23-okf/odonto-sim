// Tipus TypeScript per al Taulell Docent (Teacher Dashboard)
// Integració amb l'schema v1.0.0 dels JSONs exportats pels alumnes

/**
 * Rols del Taulell Docent. Només 'docent' és actiu: el taulell no té permisos
 * diferents. 'admin' i 'higiene' es conserven per llegir sessions antigues de
 * sessionStorage (es normalitzen a 'docent').
 */
export type TeacherRole = 'admin' | 'docent' | 'higiene';

/** Perfil del docent autenticat (la contrasenya NO es desa mai a l'estat) */
export interface TeacherCredentials {
  username: string;
  displayName: string;
  center: string;
  role: TeacherRole;
}

export interface Cohort {
  id: string;
  name: string;
  academicYear: string;
  studentCount: number;
  createdAt: string;
  moduleCode: '0732';
}

export interface StudentSession {
  id: string;
  sessionId: string;
  studentName: string;
  cohortId: string;
  scenarioTitle: string;
  scenarioLevel: 'Bronze' | 'Plata' | 'Or';
  mode: 'Tutoria' | 'Examen' | 'Lliure';
  exportDate: string;

  /** Reflexió metacognitiva de l'alumne (opcional, màx. 1.000 caràcters) */
  reflection?: string;
  
  // Mètriques principals (del JSON de l'alumne)
  radioprotection: {
    score: number;
    leadApronPlaced: boolean;
    thyroidCollarPlaced: boolean;
    operatorInSafeZone: boolean;
    criticalErrors: number;
  };
  
  geometricAccuracy: {
    overallScore: number;
    verticalAngulationError: number;
    horizontalAngulationError: number;
    centeringError: number;
  };
  
  imageQuality: {
    score: number;
    diagnosticAdequacy: 'apt' | 'limitat' | 'no_apt';
    apexVisibility: boolean;
    crownVisibility: boolean;
    interproximalClarity: boolean;
    contrastAdequacy: boolean;
  };
  
  efficiency: {
    timeToComplete: number;
    attemptsCount: number;
    protocolAdherence: number;
  };
  
  scoring: {
    overallScore: number;
    grade: 'Excel·lent' | 'Notable' | 'Apte' | 'No Apte';
    ra5Score: number;
    ra6Score: number;
    passed: boolean;
  };
  
  integrity: {
    hash: string;
  };
  
  // Errors detectats (extraídos del JSON)
  errors: {
    elongation: boolean;
    foreshortening: boolean;
    overlapping: boolean;
    coneCut: boolean;
    underexposure: boolean;
    overexposure: boolean;
  };
}

export interface CohortStatistics {
  totalStudents: number;
  totalSessions: number;
  averageRA5: number;
  averageRA6: number;
  passRate: number;
  mostCommonErrors: { error: string; count: number; percentage: number }[];
  gradeDistribution: { grade: string; count: number }[];
  levelDistribution: { level: string; count: number }[];
  averageTimeToComplete: number;
}

export interface TeacherSettings {
  theme: 'light' | 'dark';
  language: 'ca' | 'es' | 'en';
  defaultCohortId: string | null;
  gradingWeights: {
    radioprotection: number; // % sobre la nota final (RA6)
    geometricAccuracy: number; // % sobre la nota final (RA5)
    imageQuality: number; // % sobre la nota final (RA5/RA6)
    efficiency: number; // % sobre la nota final
  };
  passingScore: number; // Puntuació mínima per aprovar (default: 50)
}

export const DEFAULT_GRADING_WEIGHTS = {
  radioprotection: 0.30,
  geometricAccuracy: 0.35,
  imageQuality: 0.25,
  efficiency: 0.10,
};

export const DEFAULT_PASSING_SCORE = 50;

// === Alumnes importats del SAGA ===
export interface ImportedStudent {
  nia: string;                    // Número d'Identificació de l'Alumne
  name: string;                   // Nom complet (format SAGA: "Cognoms, Nom")
  firstName: string;              // Nom de pila
  lastName: string;               // Cognoms
  documentId: string;             // Document d'identitat OFUSCAT (****1234); mai el DNI/NIE complet
  cohortId?: string;              // Cohort assignada
  importedAt: string;             // Data d'importació (ISO)
  source: 'SAGA' | 'Manual';      // Origen de les dades
  notes?: string;                 // Notes del docent
  sessionCount?: number;          // Nombre de sessions registrades (calculat)
}

export interface StudentImportLog {
  id: string;
  importedAt: string;
  source: string;
  fileName: string;
  totalLines: number;
  validStudents: number;
  errors: number;
  duplicates: number;
}
