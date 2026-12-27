/**
 * studentProgress.ts
 * Persistència REAL del progrés de l'alumne a OdontoSimDB (Dexie).
 *
 * Cada simulació completada es desa a `db.analytics` (clau = id de sessió,
 * idempotent: no duplica si es recarrega /debriefing) i s'actualitza el
 * resum a `db.progress` (clau = studentId sanititzat, mai el nom real).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { db } from '@/data/database';
import { evaluateBadges, type BadgeStatus } from '@/shared/utils/badges';
import { sanitizeStudentAlias } from '@/shared/utils/exportMetrics';
import type { MissionDifficulty } from '@/types';

/** Registre d'una simulació completada (el que es desa a db.analytics) */
export interface CompletedSessionRecord {
  /** Clau primària (id de sessió de la simulació) */
  id: string;
  /** Codi o àlies sanititzat de l'alumne (mai el nom real) */
  studentId: string;
  /** Id de l'escenari tal com es va executar */
  scenarioId: string;
  /** Id normalitzat de la missió (sense sufix temporal), per comptar missions */
  missionId: string;
  scenarioTitle: string;
  missionTier: MissionDifficulty;
  timestamp: string;

  overallScore: number;
  preClinicalCompleted: boolean;
  preClinicalScore: number | null;
  ra4Score: number | null;
  ra56Score: number | null;
  ra61Score: number | null;
  ra62Score: number | null;
  simulationScore: number;
  ra5Score: number;
  ra6Score: number;
  imageQuality: number;

  maxGeoErrorDeg: number;
  pathologyDetected: boolean;
  pathologiesDiscovered: string[];
  passed: boolean;
  inSafeZone: boolean;
  attempts: number;

  /** Experiència guanyada en aquesta sessió */
  xp: number;
}

/** Dades d'entrada per desar una sessió completada */
export type SessionCompletionInput = Omit<
  CompletedSessionRecord,
  'studentId' | 'missionId' | 'xp'
> & { studentId: string };

export interface StudentSummary {
  studentId: string;
  totalSessions: number;
  passedSessions: number;
  avgScore: number | null;
  bestScore: number | null;
  totalXP: number;
  level: number;
  completedMissions: string[];
  sessions: CompletedSessionRecord[];
  badges: BadgeStatus[];
}

/** XP per sessió: 10 XP per punt si s'aprova, 5 XP per punt si no */
export function xpForSession(overallScore: number, passed: boolean): number {
  const score = Math.max(0, Math.min(100, overallScore));
  return Math.round(score) * (passed ? 10 : 5);
}

/** Nivell a partir de l'XP total (500 XP per nivell) */
export function levelForXP(totalXP: number): number {
  return Math.floor(Math.max(0, totalXP) / 500) + 1;
}

/** Normalitza l'id d'escenari: treu el sufix temporal afegit per generateRandomScenario */
export function normalizeMissionId(scenarioId: string): string {
  return scenarioId.replace(/_\d{10,}$/, '');
}

/** Resum buit per quan l'alumne encara no té cap sessió */
export function emptyStudentSummary(studentId: string): StudentSummary {
  return {
    studentId,
    totalSessions: 0,
    passedSessions: 0,
    avgScore: null,
    bestScore: null,
    totalXP: 0,
    level: 1,
    completedMissions: [],
    sessions: [],
    badges: evaluateBadges([]),
  };
}

/**
 * Desa una simulació completada. És idempotent: si la sessió (id) ja existeix
 * no es torna a desar ni a sumar XP (per exemple en recarregar /debriefing).
 */
export async function saveCompletedSession(
  input: SessionCompletionInput
): Promise<{ saved: boolean; record: CompletedSessionRecord }> {
  const studentId = sanitizeStudentAlias(input.studentId);
  const missionId = normalizeMissionId(input.scenarioId);
  const record: CompletedSessionRecord = {
    ...input,
    studentId,
    missionId,
    xp: xpForSession(input.overallScore, input.passed),
  };

  const existing = await db.analytics.get(record.id);
  if (existing) {
    return { saved: false, record: existing };
  }

  await db.analytics.put(record);

  // Actualitza el resum agregat (db.progress)
  const sessions = await db.analytics.where('studentId').equals(studentId).toArray();
  const totalXP = sessions.reduce((sum, s) => sum + s.xp, 0);
  const completedMissions = Array.from(
    new Set(sessions.filter((s) => s.passed).map((s) => s.missionId))
  );
  const unlockedAchievements = evaluateBadges(sessions)
    .filter((b) => b.unlocked)
    .map((b) => b.id);

  await db.progress.put({
    studentId,
    totalXP,
    level: levelForXP(totalXP),
    completedMissions,
    unlockedAchievements,
    imageGallery: [],
    sessionHistory: [],
  });

  return { saved: true, record };
}

/** Carrega el resum real de l'alumne (sessions, nota mitjana, XP, insígnies) */
export async function loadStudentSummary(studentNameOrAlias: string): Promise<StudentSummary> {
  const studentId = sanitizeStudentAlias(studentNameOrAlias);
  const sessions = await db.analytics.where('studentId').equals(studentId).toArray();
  sessions.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  if (sessions.length === 0) {
    return emptyStudentSummary(studentId);
  }

  const totalXP = sessions.reduce((sum, s) => sum + s.xp, 0);
  const scores = sessions.map((s) => s.overallScore);

  return {
    studentId,
    totalSessions: sessions.length,
    passedSessions: sessions.filter((s) => s.passed).length,
    avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    bestScore: Math.max(...scores),
    totalXP,
    level: levelForXP(totalXP),
    completedMissions: Array.from(
      new Set(sessions.filter((s) => s.passed).map((s) => s.missionId))
    ),
    sessions,
    badges: evaluateBadges(sessions),
  };
}
