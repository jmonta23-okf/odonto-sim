/**
 * Base de dades local (IndexedDB via Dexie.js)
 * Emmagatzema progrés de l'estudiant, imatges generades i sessions
 * Totes les dades són 100% simulades - CAP dada real
 */
import Dexie, { type Table } from 'dexie';
import type { 
  PatientAvatar, 
  RadiographicImage, 
  StudentProgress,
  ClinicalScenario,
  Mission,
  Achievement
} from '@/types';
import type { CompletedSessionRecord } from './studentProgress';

export class SimulatorDatabase extends Dexie {
  patients!: Table<PatientAvatar, string>;
  images!: Table<RadiographicImage, string>;
  /** Sessió completada (vegeu studentProgress.ts): clau = id de sessió */
  analytics!: Table<CompletedSessionRecord, string>;
  progress!: Table<StudentProgress, string>;
  scenarios!: Table<ClinicalScenario, string>;
  missions!: Table<Mission, string>;
  achievements!: Table<Achievement, string>;
  
  constructor() {
    super(import.meta.env.VITE_DB_NAME || 'OdontoSimDB');
    
    this.version(1).stores({
      patients: 'id, type, age, name',
      images: 'id, sessionId, timestamp, *detectedErrors, quality.diagnosticAdequacy',
      analytics: 'sessionId, studentId, timestamp',
      progress: 'studentId, totalXP, level',
      scenarios: 'id, difficulty, simulationMode',
      missions: 'id, difficulty, *learningObjectives',
      achievements: 'id, unlockedAt',
    });

    // Versió 2: `analytics` passa a guardar les sessions completades
    // (CompletedSessionRecord, clau primària `id`, índexs per alumne/missió).
    this.version(2).stores({
      patients: 'id, type, age, name',
      images: 'id, sessionId, timestamp, *detectedErrors, quality.diagnosticAdequacy',
      analytics: 'id, studentId, missionId, missionTier, timestamp',
      progress: 'studentId, totalXP, level',
      scenarios: 'id, difficulty, simulationMode',
      missions: 'id, difficulty, *learningObjectives',
      achievements: 'id, unlockedAt',
    });
  }
}

export const db = new SimulatorDatabase();

/**
 * Neteja TOTES les taules de la base de dades de l'alumne (OdontoSimDB).
 * S'usa des del botó «Pànic RGPD» (vegeu shared/utils/panicRgpd.ts).
 */
export async function clearAllData(): Promise<void> {
  await Promise.all([
    db.patients.clear(),
    db.images.clear(),
    db.analytics.clear(),
    db.progress.clear(),
    db.scenarios.clear(),
    db.missions.clear(),
    db.achievements.clear(),
  ]);
  console.log('🗑️ Totes les dades locals de l\'alumne han estat eliminades');
}

/**
 * Exporta les dades en format JSON (pseudonimitzat per defecte)
 */
export async function exportData(): Promise<string> {
  const data = {
    exportDate: new Date().toISOString(),
    version: '1.0.0',
    notice: 'DADES 100% SIMULADES - ENTORN EDUCATIU',
    progress: await db.progress.toArray(),
    images: await db.images.toArray(),
    analytics: await db.analytics.toArray(),
  };
  return JSON.stringify(data, null, 2);
}
