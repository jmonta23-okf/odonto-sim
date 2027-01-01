/**
 * Utilitats d'anàlisi temporal d'errors i comparativa per alumne
 * per al mòdul d'analítica de cohort.
 */
import type { StudentSession } from '../types';

export type TrackedErrorKey = 'elongation' | 'overlapping' | 'coneCut' | 'ra6';

export interface ErrorTrendPoint {
  bucketKey: string;
  label: string;
  totalSessions: number;
  counts: Record<TrackedErrorKey, number>;
  rates: Record<TrackedErrorKey, number>;
  avgRA5: number;
  avgRA6: number;
}

export interface StudentComparisonSummary {
  studentName: string;
  sessionCount: number;
  avgRA5: number;
  avgRA6: number;
  avgScore: number;
  passRate: number;
  errorRates: Record<TrackedErrorKey, number>;
  errorCounts: Record<TrackedErrorKey, number>;
  cohortErrorRates: Record<TrackedErrorKey, number>;
  cohortAvgRA5: number;
  cohortAvgRA6: number;
  cohortPassRate: number;
  sessions: StudentSession[];
}

export function hasRA6Error(session: StudentSession): boolean {
  return (
    session.radioprotection.criticalErrors > 0 ||
    !session.radioprotection.leadApronPlaced ||
    !session.radioprotection.thyroidCollarPlaced ||
    !session.radioprotection.operatorInSafeZone
  );
}

export function sessionHasError(session: StudentSession, key: TrackedErrorKey): boolean {
  if (key === 'ra6') return hasRA6Error(session);
  return Boolean(session.errors[key]);
}

function formatDateShort(date: Date, locale: string): string {
  try {
    return date.toLocaleDateString(locale, { day: '2-digit', month: 'short' });
  } catch {
    return date.toISOString().slice(5, 10);
  }
}

/**
 * Agrupa les sessions cronològicament en punts d'evolució temporal.
 * - Si hi ha <= 10 sessions o dates molt properes, agrupa per dia (o per sessió si totes cauen el mateix dia).
 * - Si hi ha moltes dates diferents (> 12 dies), agrupa per setmana.
 */
export function buildErrorTrendSeries(
  sessions: StudentSession[],
  locale = 'ca-ES',
  maxPoints = 10
): ErrorTrendPoint[] {
  if (sessions.length === 0) return [];

  const sorted = [...sessions].sort(
    (a, b) => new Date(a.exportDate).getTime() - new Date(b.exportDate).getTime()
  );

  const uniqueDays = new Set(
    sorted.map((s) => {
      const d = new Date(s.exportDate);
      return Number.isNaN(d.getTime()) ? s.id : d.toISOString().slice(0, 10);
    })
  );

  // Cas 1: totes les sessions són del mateix dia → evolució per bloc / sessió
  if (uniqueDays.size <= 1) {
    const chunkSize = Math.max(1, Math.ceil(sorted.length / maxPoints));
    const points: ErrorTrendPoint[] = [];
    for (let i = 0; i < sorted.length; i += chunkSize) {
      const slice = sorted.slice(i, i + chunkSize);
      const label =
        chunkSize === 1 ? `S${i + 1}` : `S${i + 1}–${i + slice.length}`;
      points.push(aggregateBucket(`seq-${i}`, label, slice));
    }
    return points;
  }

  // Cas 2: fins a maxPoints dies diferents → agrupar per dia
  const groupByWeek = uniqueDays.size > maxPoints;
  const buckets = new Map<string, { label: string; sortTs: number; items: StudentSession[] }>();

  sorted.forEach((s) => {
    const d = new Date(s.exportDate);
    if (Number.isNaN(d.getTime())) return;

    let key: string;
    let label: string;
    let sortTs: number;

    if (groupByWeek) {
      // Dilluns de la setmana
      const day = d.getDay();
      const diff = (day === 0 ? -6 : 1) - day;
      const monday = new Date(d);
      monday.setHours(0, 0, 0, 0);
      monday.setDate(d.getDate() + diff);
      key = monday.toISOString().slice(0, 10);
      label = formatDateShort(monday, locale);
      sortTs = monday.getTime();
    } else {
      key = d.toISOString().slice(0, 10);
      label = formatDateShort(d, locale);
      sortTs = new Date(key).getTime();
    }

    if (!buckets.has(key)) {
      buckets.set(key, { label, sortTs, items: [] });
    }
    buckets.get(key)!.items.push(s);
  });

  return Array.from(buckets.entries())
    .sort((a, b) => a[1].sortTs - b[1].sortTs)
    .map(([key, bucket]) => aggregateBucket(key, bucket.label, bucket.items));
}

function aggregateBucket(
  bucketKey: string,
  label: string,
  items: StudentSession[]
): ErrorTrendPoint {
  const total = items.length || 1;
  const counts: Record<TrackedErrorKey, number> = {
    elongation: 0,
    overlapping: 0,
    coneCut: 0,
    ra6: 0,
  };
  let ra5Sum = 0;
  let ra6Sum = 0;

  items.forEach((s) => {
    if (sessionHasError(s, 'elongation')) counts.elongation++;
    if (sessionHasError(s, 'overlapping')) counts.overlapping++;
    if (sessionHasError(s, 'coneCut')) counts.coneCut++;
    if (sessionHasError(s, 'ra6')) counts.ra6++;
    ra5Sum += s.scoring.ra5Score;
    ra6Sum += s.scoring.ra6Score;
  });

  return {
    bucketKey,
    label,
    totalSessions: items.length,
    counts,
    rates: {
      elongation: (counts.elongation / total) * 100,
      overlapping: (counts.overlapping / total) * 100,
      coneCut: (counts.coneCut / total) * 100,
      ra6: (counts.ra6 / total) * 100,
    },
    avgRA5: ra5Sum / total,
    avgRA6: ra6Sum / total,
  };
}

export function computeErrorRates(sessions: StudentSession[]): {
  counts: Record<TrackedErrorKey, number>;
  rates: Record<TrackedErrorKey, number>;
} {
  const counts: Record<TrackedErrorKey, number> = {
    elongation: 0,
    overlapping: 0,
    coneCut: 0,
    ra6: 0,
  };
  if (sessions.length === 0) {
    return {
      counts,
      rates: { elongation: 0, overlapping: 0, coneCut: 0, ra6: 0 },
    };
  }
  sessions.forEach((s) => {
    if (sessionHasError(s, 'elongation')) counts.elongation++;
    if (sessionHasError(s, 'overlapping')) counts.overlapping++;
    if (sessionHasError(s, 'coneCut')) counts.coneCut++;
    if (sessionHasError(s, 'ra6')) counts.ra6++;
  });
  return {
    counts,
    rates: {
      elongation: (counts.elongation / sessions.length) * 100,
      overlapping: (counts.overlapping / sessions.length) * 100,
      coneCut: (counts.coneCut / sessions.length) * 100,
      ra6: (counts.ra6 / sessions.length) * 100,
    },
  };
}

export function buildStudentComparisons(
  cohortSessions: StudentSession[]
): StudentComparisonSummary[] {
  if (cohortSessions.length === 0) return [];

  const cohortErrors = computeErrorRates(cohortSessions);
  const cohortAvgRA5 =
    cohortSessions.reduce((sum, s) => sum + s.scoring.ra5Score, 0) / cohortSessions.length;
  const cohortAvgRA6 =
    cohortSessions.reduce((sum, s) => sum + s.scoring.ra6Score, 0) / cohortSessions.length;
  const cohortPassRate =
    (cohortSessions.filter((s) => s.scoring.passed).length / cohortSessions.length) * 100;

  const grouped = new Map<string, StudentSession[]>();
  cohortSessions.forEach((s) => {
    const key = s.studentName.trim().toLowerCase();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(s);
  });

  return Array.from(grouped.values())
    .map((items) => {
      const sorted = [...items].sort(
        (a, b) => new Date(a.exportDate).getTime() - new Date(b.exportDate).getTime()
      );
      const err = computeErrorRates(sorted);
      const avgRA5 = sorted.reduce((sum, s) => sum + s.scoring.ra5Score, 0) / sorted.length;
      const avgRA6 = sorted.reduce((sum, s) => sum + s.scoring.ra6Score, 0) / sorted.length;
      const avgScore =
        sorted.reduce((sum, s) => sum + s.scoring.overallScore, 0) / sorted.length;
      const passRate =
        (sorted.filter((s) => s.scoring.passed).length / sorted.length) * 100;

      return {
        studentName: sorted[0].studentName,
        sessionCount: sorted.length,
        avgRA5,
        avgRA6,
        avgScore,
        passRate,
        errorRates: err.rates,
        errorCounts: err.counts,
        cohortErrorRates: cohortErrors.rates,
        cohortAvgRA5,
        cohortAvgRA6,
        cohortPassRate,
        sessions: sorted,
      };
    })
    .sort((a, b) => a.avgScore - b.avgScore);
}
