/**
 * Store Zustand per al Taulell Docent
 * Persistència via Dexie.js (IndexedDB) per a cohorts i sessions d'alumnes
 * Autor: Josep Montañà Piqué - ODONTO-SIM v1.0
 */
import { create } from 'zustand';
import Dexie, { Table } from 'dexie';
import type { StudentSession, Cohort, TeacherSettings, CohortStatistics, TeacherCredentials, TeacherRole, ImportedStudent, StudentImportLog } from '../types';
import { DEFAULT_GRADING_WEIGHTS, DEFAULT_PASSING_SCORE } from '../types';

// === Base de dades IndexedDB per al docent ===
class TeacherDB extends Dexie {
  sessions!: Table<StudentSession, string>;
  cohorts!: Table<Cohort, string>;
  settings!: Table<TeacherSettings & { id: string }, string>;
  students!: Table<ImportedStudent, string>;
  importLogs!: Table<StudentImportLog, string>;

  constructor() {
    super('OdontoSimTeacherDB');
    this.version(2).stores({
      sessions: 'id, sessionId, studentName, cohortId, exportDate, scenarioLevel',
      cohorts: 'id, name, academicYear',
      settings: 'id',
      students: 'nia, name, firstName, lastName, cohortId, importedAt, source',
      importLogs: 'id, importedAt, source, fileName',
    });
  }
}

const db = new TeacherDB();

// ============================================================
// ACCÉS DOCENT
// ------------------------------------------------------------
// ATENCIÓ: és un «bloqueig pedagògic d'UX» que s'executa al navegador
// (client-side). NO és seguretat criptogràfica de servidor: el PIN viatja
// dins del bundle i qualsevol persona amb accés al dispositiu el pot llegir.
// Serveix per evitar accessos accidentals de l'alumnat al Taulell Docent.
// ============================================================
const TEACHER_PIN: string = (import.meta.env.VITE_TEACHER_PIN || '1234').trim();
const TEACHER_SESSION_KEY = 'odontosim_teacher_session';

/**
 * El Taulell Docent no té rols ni permisos diferents: tots els accessos són el
 * mateix perfil de professorat (rol 'docent'). Els valors històrics 'admin' i
 * 'higiene' només s'accepten perquè les sessions antigues de sessionStorage
 * segueixin obrint el taulell; es normalitzen sempre a 'docent'.
 */
const DOCENT_PROFILE: TeacherCredentials = {
  username: 'docent',
  displayName: 'Equip docent',
  center: 'Institut Blanxart',
  role: 'docent',
};

/** Rols acceptats a `sessionStorage` (els dos darrers són llegat, sense efecte). */
const VALID_ROLES: readonly TeacherRole[] = ['docent', 'admin', 'higiene'];

/** Llegeix la sessió docent de sessionStorage (es perd en tancar la pestanya) */
function readTeacherSession(): TeacherCredentials | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(TEACHER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { role?: TeacherRole };
    if (parsed.role && VALID_ROLES.includes(parsed.role)) {
      return DOCENT_PROFILE;
    }
  } catch {
    // sessió corrupta o storage no disponible
  }
  return null;
}

function writeTeacherSession(): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(
      TEACHER_SESSION_KEY,
      JSON.stringify({ role: 'docent', loginAt: new Date().toISOString() })
    );
  } catch {
    // storage no disponible (mode privat)
  }
}

function clearTeacherSession(): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.removeItem(TEACHER_SESSION_KEY);
  } catch {
    // res a fer
  }
}

const initialTeacherSession = readTeacherSession();

interface TeacherState {
  // Autenticació
  isAuthenticated: boolean;
  currentTeacher: TeacherCredentials | null;
  login: (role: TeacherRole, pin: string) => boolean;
  logout: () => void;

  // Dades
  sessions: StudentSession[];
  cohorts: Cohort[];
  students: ImportedStudent[];
  importLogs: StudentImportLog[];
  settings: TeacherSettings;
  isLoading: boolean;

  // Accions de dades
  loadAllData: () => Promise<void>;
  addSession: (session: StudentSession) => Promise<void>;
  addSessions: (sessions: StudentSession[]) => Promise<number>;
  deleteSession: (id: string) => Promise<void>;
  clearAllSessions: () => Promise<void>;

  // Alumnes importats del SAGA
  addStudents: (students: ImportedStudent[]) => Promise<number>;
  deleteStudent: (nia: string) => Promise<void>;
  updateStudent: (nia: string, updates: Partial<ImportedStudent>) => Promise<void>;
  getStudentByNIA: (nia: string) => ImportedStudent | undefined;
  matchSessionToStudent: (session: StudentSession) => ImportedStudent | undefined;
  clearAllStudents: () => Promise<void>;

  // Cohorts
  addCohort: (cohort: Omit<Cohort, 'id' | 'createdAt'>) => Promise<string>;
  deleteCohort: (id: string) => Promise<void>;

  // Configuració
  updateSettings: (settings: Partial<TeacherSettings>) => Promise<void>;

  // Filtres
  selectedCohortId: string | null;
  setSelectedCohort: (id: string | null) => void;

  // Estadístiques
  getCohortStatistics: (cohortId?: string) => CohortStatistics;
  getFilteredSessions: () => StudentSession[];
}

export const useTeacherStore = create<TeacherState>((set, get) => ({
  // Autenticació
  isAuthenticated: initialTeacherSession !== null,
  currentTeacher: initialTeacherSession,
  login: (role, pin) => {
    // Bloqueig pedagògic d'UX client-side (vegeu la nota de dalt): compara el
    // PIN amb VITE_TEACHER_PIN i desa la sessió a sessionStorage. El rol només
    // es valida per compatibilitat: el perfil retornat és sempre el de docent.
    if (!VALID_ROLES.includes(role)) return false;
    if ((pin || '').trim() !== TEACHER_PIN) return false;
    writeTeacherSession();
    set({ isAuthenticated: true, currentTeacher: DOCENT_PROFILE });
    return true;
  },
  logout: () => {
    clearTeacherSession();
    set({ isAuthenticated: false, currentTeacher: null });
  },

  // Dades inicials
  sessions: [],
  cohorts: [],
  students: [],
  importLogs: [],
  settings: {
    theme: 'light',
    language: 'ca',
    defaultCohortId: null,
    gradingWeights: DEFAULT_GRADING_WEIGHTS,
    passingScore: DEFAULT_PASSING_SCORE,
  },
  isLoading: false,

  // Filtres
  selectedCohortId: null,
  setSelectedCohort: (id) => set({ selectedCohortId: id }),

  // Carregar totes les dades d'IndexedDB
  loadAllData: async () => {
    set({ isLoading: true });
    try {
      const [sessions, cohorts, students, importLogs, settingsArr] = await Promise.all([
        db.sessions.toArray(),
        db.cohorts.toArray(),
        db.students.toArray(),
        db.importLogs.toArray(),
        db.settings.toArray(),
      ]);

      // Crear cohort per defecte si no n'hi ha cap
      if (cohorts.length === 0) {
        const defaultCohort: Cohort = {
          id: 'default-2026',
          name: 'CFGS Higiene Bucodental 2025-2026',
          academicYear: '2025-2026',
          studentCount: 0,
          createdAt: new Date().toISOString(),
          moduleCode: '0732',
        };
        // `put` en lloc d'`add`: `loadAllData` es pot executar dues vegades
        // seguides (StrictMode) i `add` llançava ConstraintError amb el mateix id.
        await db.cohorts.put(defaultCohort);
        cohorts.push(defaultCohort);
      }

      // Crear configuració per defecte
      let settings = settingsArr[0];
      if (!settings) {
        settings = {
          id: 'default',
          theme: 'light',
          language: 'ca',
          defaultCohortId: cohorts[0]?.id || null,
          gradingWeights: DEFAULT_GRADING_WEIGHTS,
          passingScore: DEFAULT_PASSING_SCORE,
        };
        await db.settings.put(settings);
      }

      set({
        sessions,
        cohorts,
        students,
        importLogs,
        settings,
        selectedCohortId: settings.defaultCohortId,
        isLoading: false,
      });
    } catch (error) {
      console.error('Error carregant dades del docent:', error);
      set({ isLoading: false });
    }
  },

  // Afegir una sessió
  addSession: async (session) => {
    await db.sessions.add(session);
    set((state) => ({ sessions: [...state.sessions, session] }));
  },

  // Afegir múltiples sessions (batch import)
  addSessions: async (newSessions) => {
    const keys = await db.sessions.bulkAdd(newSessions, { allKeys: true });
    set((state) => ({ sessions: [...state.sessions, ...newSessions] }));
    return keys.length;
  },

  // Eliminar una sessió
  deleteSession: async (id) => {
    await db.sessions.delete(id);
    set((state) => ({ sessions: state.sessions.filter((s) => s.id !== id) }));
  },

  // Buidar totes les sessions
  clearAllSessions: async () => {
    await db.sessions.clear();
    set({ sessions: [] });
  },

  // === Alumnes importats del SAGA ===
  addStudents: async (newStudents) => {
    // Upsert: si el NIA ja existeix, actualitza; si no, afegeix
    const keys = await db.students.bulkPut(newStudents, { allKeys: true });
    const allStudents = await db.students.toArray();
    set({ students: allStudents });
    return keys.length;
  },

  deleteStudent: async (nia) => {
    await db.students.delete(nia);
    set((state) => ({ students: state.students.filter((s) => s.nia !== nia) }));
  },

  updateStudent: async (nia, updates) => {
    await db.students.update(nia, updates);
    set((state) => ({
      students: state.students.map((s) =>
        s.nia === nia ? { ...s, ...updates } : s
      ),
    }));
  },

  getStudentByNIA: (nia) => {
    return get().students.find((s) => s.nia === nia);
  },

  /**
   * Intenta vincular una sessió JSON amb un alumne importat del SAGA
   * Estratègia: cerca per nom (coincidència parcial, case-insensitive)
   */
  matchSessionToStudent: (session) => {
    const sessionName = session.studentName.toLowerCase().trim();
    return get().students.find((student) => {
      const studentName = student.name.toLowerCase().trim();
      const studentFirst = student.firstName.toLowerCase().trim();
      const studentLast = student.lastName.toLowerCase().trim();
      
      // Coincidència exacta
      if (studentName === sessionName) return true;
      
      // Coincidència per nom+cognoms (ordre invers)
      const reversed = `${studentFirst} ${studentLast}`.toLowerCase();
      if (reversed === sessionName) return true;
      
      // Coincidència parcial (conté el nom de pila i algun cognom)
      if (sessionName.includes(studentFirst) && 
          studentLast.split(' ').some(last => sessionName.includes(last))) {
        return true;
      }
      
      return false;
    });
  },

  clearAllStudents: async () => {
    await db.students.clear();
    set({ students: [] });
  },

  // Cohorts
  addCohort: async (cohortData) => {
    const id = `cohort-${Date.now()}`;
    const cohort: Cohort = {
      ...cohortData,
      id,
      createdAt: new Date().toISOString(),
    };
    await db.cohorts.add(cohort);
    set((state) => ({ cohorts: [...state.cohorts, cohort] }));
    return id;
  },

  deleteCohort: async (id) => {
    await db.cohorts.delete(id);
    // També elimina les sessions associades
    await db.sessions.where('cohortId').equals(id).delete();
    set((state) => ({
      cohorts: state.cohorts.filter((c) => c.id !== id),
      sessions: state.sessions.filter((s) => s.cohortId !== id),
      selectedCohortId: state.selectedCohortId === id ? null : state.selectedCohortId,
    }));
  },

  // Configuració
  updateSettings: async (newSettings) => {
    const current = get().settings;
    const updated = { ...current, ...newSettings, id: 'default' };
    await db.settings.put(updated);
    set({ settings: updated });
  },

  // Sessions filtrades per cohort seleccionada
  getFilteredSessions: () => {
    const { sessions, selectedCohortId } = get();
    if (!selectedCohortId) return sessions;
    return sessions.filter((s) => s.cohortId === selectedCohortId);
  },

  // Estadístiques de la cohort
  getCohortStatistics: (cohortId) => {
    const { sessions, selectedCohortId } = get();
    const targetCohort = cohortId || selectedCohortId;
    const filtered = targetCohort
      ? sessions.filter((s) => s.cohortId === targetCohort)
      : sessions;

    if (filtered.length === 0) {
      return {
        totalStudents: 0,
        totalSessions: 0,
        averageRA5: 0,
        averageRA6: 0,
        passRate: 0,
        mostCommonErrors: [],
        gradeDistribution: [],
        levelDistribution: [],
        averageTimeToComplete: 0,
      };
    }

    // Alumnes únics
    const uniqueStudents = new Set(filtered.map((s) => s.studentName.toLowerCase()));

    // Mitjanes RA
    const averageRA5 = filtered.reduce((sum, s) => sum + s.scoring.ra5Score, 0) / filtered.length;
    const averageRA6 = filtered.reduce((sum, s) => sum + s.scoring.ra6Score, 0) / filtered.length;

    // Taxa d'aprovats
    const passedCount = filtered.filter((s) => s.scoring.passed).length;
    const passRate = (passedCount / filtered.length) * 100;

    // Errors més comuns
    const errorCounts: Record<string, number> = {
      elongation: 0,
      foreshortening: 0,
      overlapping: 0,
      coneCut: 0,
      underexposure: 0,
      overexposure: 0,
    };
    filtered.forEach((s) => {
      if (s.errors.elongation) errorCounts.elongation++;
      if (s.errors.foreshortening) errorCounts.foreshortening++;
      if (s.errors.overlapping) errorCounts.overlapping++;
      if (s.errors.coneCut) errorCounts.coneCut++;
      if (s.errors.underexposure) errorCounts.underexposure++;
      if (s.errors.overexposure) errorCounts.overexposure++;
    });

    const errorLabels: Record<string, string> = {
      elongation: 'Elongació',
      foreshortening: 'Escurçament',
      overlapping: 'Superposició',
      coneCut: 'Tall de con',
      underexposure: 'Subexposició',
      overexposure: 'Sobreexposició',
    };

    const mostCommonErrors = Object.entries(errorCounts)
      .map(([error, count]) => ({
        error: errorLabels[error],
        count,
        percentage: (count / filtered.length) * 100,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Distribució de notes
    const gradeCounts: Record<string, number> = {
      'Excel·lent': 0,
      Notable: 0,
      Apte: 0,
      'No Apte': 0,
    };
    filtered.forEach((s) => {
      gradeCounts[s.scoring.grade]++;
    });
    const gradeDistribution = Object.entries(gradeCounts).map(([grade, count]) => ({
      grade,
      count,
    }));

    // Distribució per nivell
    const levelCounts: Record<string, number> = { Bronze: 0, Plata: 0, Or: 0 };
    filtered.forEach((s) => {
      levelCounts[s.scenarioLevel]++;
    });
    const levelDistribution = Object.entries(levelCounts).map(([level, count]) => ({
      level,
      count,
    }));

    // Temps mitjà
    const averageTimeToComplete =
      filtered.reduce((sum, s) => sum + s.efficiency.timeToComplete, 0) / filtered.length;

    return {
      totalStudents: uniqueStudents.size,
      totalSessions: filtered.length,
      averageRA5,
      averageRA6,
      passRate,
      mostCommonErrors,
      gradeDistribution,
      levelDistribution,
      averageTimeToComplete,
    };
  },
}));
