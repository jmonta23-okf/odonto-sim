/**
 * badges.test.ts
 * Proves de les 6 insígnies reals (a partir de l'històric de sessions).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { describe, it, expect } from 'vitest';
import { BADGES, evaluateBadges, countUnlockedBadges } from '../badges';
import type { CompletedSessionRecord } from '@/data/studentProgress';

function session(overrides: Partial<CompletedSessionRecord> = {}): CompletedSessionRecord {
  return {
    id: `s-${Math.random().toString(36).slice(2, 8)}`,
    studentId: 'hbd01',
    scenarioId: 'bronze-1',
    missionId: 'bronze-1',
    scenarioTitle: 'Peraipical 1.6',
    missionTier: 'bronze',
    timestamp: '2026-06-18T09:00:00.000Z',
    overallScore: 80,
    preClinicalCompleted: true,
    preClinicalScore: 80,
    ra4Score: 100,
    ra56Score: 100,
    ra61Score: 80,
    ra62Score: 100,
    simulationScore: 80,
    ra5Score: 80,
    ra6Score: 75,
    imageQuality: 85,
    maxGeoErrorDeg: 5,
    pathologyDetected: false,
    pathologiesDiscovered: [],
    passed: true,
    inSafeZone: true,
    attempts: 1,
    xp: 800,
    ...overrides,
  };
}

function unlockedIds(sessions: CompletedSessionRecord[]): string[] {
  return evaluateBadges(sessions)
    .filter((b) => b.unlocked)
    .map((b) => b.id);
}

describe('catàleg d\'insígnies', () => {
  it('hi ha exactament 6 insígnies amb els ids acordats', () => {
    expect(BADGES).toHaveLength(6);
    expect(BADGES.map((b) => b.id)).toEqual([
      'first-shot',
      'radiation-guardian',
      'angle-master',
      'clinical-eye',
      'preclinical-expert',
      'bronze-complete',
    ]);
  });

  it('sense cap sessió, totes estan bloquejades', () => {
    const badges = evaluateBadges([]);
    expect(badges).toHaveLength(6);
    expect(badges.every((b) => !b.unlocked)).toBe(true);
    expect(countUnlockedBadges([])).toBe(0);
  });
});

describe('first-shot · Primera Radiografia', () => {
  it('es desbloqueja amb 1 sessió aprovada', () => {
    expect(unlockedIds([session({ passed: true })])).toContain('first-shot');
    expect(countUnlockedBadges([session({ passed: true })])).toBe(1);
  });

  it('no es desbloqueja si cap sessió no s\'ha aprovat', () => {
    expect(unlockedIds([session({ passed: false })])).not.toContain('first-shot');
  });
});

describe('radiation-guardian · Guardià de la Radioprotecció', () => {
  it('calen 3 sessions amb RA6 = 100', () => {
    const dues = [session({ ra6Score: 100 }), session({ ra6Score: 100 }), session({ ra6Score: 75 })];
    expect(unlockedIds(dues)).not.toContain('radiation-guardian');

    const tres = [session({ ra6Score: 100 }), session({ ra6Score: 100 }), session({ ra6Score: 100 })];
    expect(unlockedIds(tres)).toContain('radiation-guardian');
  });
});

describe('angle-master · Mestre de l\'Angulació', () => {
  it('es desbloqueja amb error geomètric màxim ≤ 2°', () => {
    expect(unlockedIds([session({ maxGeoErrorDeg: 2 })])).toContain('angle-master');
    expect(unlockedIds([session({ maxGeoErrorDeg: 2.5 })])).not.toContain('angle-master');
  });
});

describe('clinical-eye · Ull Clínic', () => {
  it('es desbloqueja en detectar una patologia oculta', () => {
    expect(unlockedIds([session({ pathologyDetected: false })])).not.toContain('clinical-eye');
    expect(
      unlockedIds([session({ pathologyDetected: true, pathologiesDiscovered: ['caries'] })])
    ).toContain('clinical-eye');
  });
});

describe('preclinical-expert · Pre-Clínic Expert', () => {
  it('es desbloqueja amb pre-clínica ≥ 90 (i no amb menys)', () => {
    expect(unlockedIds([session({ preClinicalScore: 90 })])).toContain('preclinical-expert');
    expect(unlockedIds([session({ preClinicalScore: 89 })])).not.toContain('preclinical-expert');
    expect(unlockedIds([session({ preClinicalScore: null, preClinicalCompleted: false })])).not.toContain(
      'preclinical-expert'
    );
  });
});

describe('bronze-complete · Base Consolidada', () => {
  it('calen les 3 missions Bronze superades (distinctes)', () => {
    const dues = [
      session({ missionId: 'bronze-1' }),
      session({ missionId: 'bronze-2' }),
      session({ missionId: 'bronze-2' }), // repetida: no compta doble
    ];
    expect(unlockedIds(dues)).not.toContain('bronze-complete');

    const tres = [
      session({ missionId: 'bronze-1' }),
      session({ missionId: 'bronze-2' }),
      session({ missionId: 'bronze-3' }),
    ];
    expect(unlockedIds(tres)).toContain('bronze-complete');
  });

  it('les missions Plata no compten per a Bronze', () => {
    const mixtes = [
      session({ missionId: 'bronze-1', missionTier: 'bronze' }),
      session({ missionId: 'bronze-2', missionTier: 'bronze' }),
      session({ missionId: 'silver-1', missionTier: 'silver' }),
    ];
    expect(unlockedIds(mixtes)).not.toContain('bronze-complete');
  });

  it('una missió Bronze no aprovada no compta', () => {
    const suspesa = [
      session({ missionId: 'bronze-1', passed: true }),
      session({ missionId: 'bronze-2', passed: true }),
      session({ missionId: 'bronze-3', passed: false }),
    ];
    expect(unlockedIds(suspesa)).not.toContain('bronze-complete');
  });
});

describe('comptatge global', () => {
  it('una sessió perfecta pot desbloquejar diverses insígnies alhora', () => {
    const perfecta = session({
      missionId: 'bronze-1',
      passed: true,
      ra6Score: 100,
      maxGeoErrorDeg: 0,
      pathologyDetected: true,
      preClinicalScore: 100,
    });
    // first-shot + angle-master + clinical-eye + preclinical-expert
    expect(countUnlockedBadges([perfecta])).toBe(4);
  });
});
