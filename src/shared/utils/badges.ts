/**
 * badges.ts
 * Insígnies reals de l'ODONTO-SIM: es calculen a partir de l'històric de
 * sessions completades de l'alumne (mai de comptadors fixos).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import type { CompletedSessionRecord } from '@/data/studentProgress';

export type BadgeId =
  | 'first-shot'
  | 'radiation-guardian'
  | 'angle-master'
  | 'clinical-eye'
  | 'preclinical-expert'
  | 'bronze-complete';

export interface BadgeDefinition {
  id: BadgeId;
  name: string;
  description: string;
  icon: string;
  /** Requisit en paraules (per mostrar-lo a la UI) */
  requirement: string;
}

export interface BadgeStatus extends BadgeDefinition {
  unlocked: boolean;
}

export const BADGES: BadgeDefinition[] = [
  {
    id: 'first-shot',
    name: 'Primera Radiografia',
    description: 'Primera sessió completada amb èxit.',
    icon: '🦷',
    requirement: '1 sessió aprovada',
  },
  {
    id: 'radiation-guardian',
    name: 'Guardià de la Radioprotecció',
    description: 'Tres sessions amb la radioprotecció perfecta (armilla, collar i zona segura).',
    icon: '🛡️',
    requirement: '3 sessions amb RA6 = 100',
  },
  {
    id: 'angle-master',
    name: 'Mestre de l\'Angulació',
    description: 'Angulació impecable: error geomètric màxim de 2° o menys.',
    icon: '📐',
    requirement: '1 sessió amb error ≤ 2°',
  },
  {
    id: 'clinical-eye',
    name: 'Ull Clínic',
    description: 'Has detectat una patologia oculta en una imatge diagnòstica.',
    icon: '🔍',
    requirement: '1 patologia oculta detectada',
  },
  {
    id: 'preclinical-expert',
    name: 'Pre-Clínic Expert',
    description: 'Fase pre-clínica excel·lent (anamnesi, tècnica, biologia i normativa).',
    icon: '📋',
    requirement: 'Pre-clínica ≥ 90',
  },
  {
    id: 'bronze-complete',
    name: 'Base Consolidada',
    description: 'Has completat les tres missions de nivell Bronze.',
    icon: '🥉',
    requirement: '3 missions Bronze superades',
  },
];

/**
 * Avalua les 6 insígnies a partir de l'històric real de sessions de l'alumne.
 * Funció pura: no toca la base de dades.
 */
export function evaluateBadges(sessions: CompletedSessionRecord[]): BadgeStatus[] {
  const passedSessions = sessions.filter((s) => s.passed);
  const bronzeCompleted = new Set(
    passedSessions.filter((s) => s.missionTier === 'bronze').map((s) => s.missionId)
  );

  const unlocked: Record<BadgeId, boolean> = {
    'first-shot': passedSessions.length >= 1,
    'radiation-guardian': sessions.filter((s) => s.ra6Score === 100).length >= 3,
    'angle-master': sessions.some((s) => s.maxGeoErrorDeg <= 2),
    'clinical-eye': sessions.some((s) => s.pathologyDetected),
    'preclinical-expert': sessions.some(
      (s) => s.preClinicalScore !== null && s.preClinicalScore >= 90
    ),
    'bronze-complete': bronzeCompleted.size >= 3,
  };

  return BADGES.map((badge) => ({ ...badge, unlocked: unlocked[badge.id] }));
}

/** Nombre d'insígnies desbloquejades */
export function countUnlockedBadges(sessions: CompletedSessionRecord[]): number {
  return evaluateBadges(sessions).filter((b) => b.unlocked).length;
}
