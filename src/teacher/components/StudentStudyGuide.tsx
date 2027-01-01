/**
 * Guia d'estudi personalitzada i comparativa individual vs. cohort
 */
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Copy, Check, Users, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import type { StudentComparisonSummary, TrackedErrorKey } from '../utils/errorTrends';

interface StudentStudyGuideProps {
  comparisons: StudentComparisonSummary[];
  selectedStudentName: string | null;
  onSelectStudent: (name: string | null) => void;
}

const ERROR_KEYS: TrackedErrorKey[] = ['elongation', 'overlapping', 'coneCut', 'ra6'];

const STUDY_PRESCRIPTIONS: Record<
  'ca' | 'es' | 'en',
  Record<TrackedErrorKey, { title: string; action: string; focus: string }>
> = {
  ca: {
    elongation: {
      title: 'Angulació vertical (Elongació)',
      action:
        "Practica 5 preses en mode Tutoria amb el feix ideal actiu en molars superiors i incisius centrals (tècnica de la bisectriu).",
      focus: 'RA5 · Bisectriu i goniòmetre',
    },
    overlapping: {
      title: 'Angulació horitzontal (Superposició)',
      action:
        "Realitza una sèrie de 4 plaques bitewing centrant el feix tangent als espais interproximals. Comprova l'anell XCP.",
      focus: 'RA5 · Contactes interproximals',
    },
    coneCut: {
      title: 'Centrat del feix (Tall de con)',
      action:
        "Arrossega directament el capçal 3D i ajusta els eixos X/Y fins alinear la mira làser amb el centre del receptor XCP.",
      focus: 'RA5 · Alineació col·limador PID',
    },
    ra6: {
      title: 'Protocol de radioprotecció (RA6)',
      action:
        "Abans de cada dispar, verifica armilla de plom, collar tiroidal i zona segura rere la mampara (RD 601/2019 i ALARA).",
      focus: 'RA6 · Seguretat pacient/operador',
    },
  },
  es: {
    elongation: {
      title: 'Angulación vertical (Alargamiento)',
      action:
        'Practica 5 tomas en modo Tutoría con el haz ideal activo en molares superiores e incisivos centrales (técnica de la bisectriz).',
      focus: 'RA5 · Bisectriz y goniómetro',
    },
    overlapping: {
      title: 'Angulación horizontal (Superposición)',
      action:
        'Realiza una serie de 4 placas bitewing centrando el haz tangente a los espacios interproximales. Verifica el anillo XCP.',
      focus: 'RA5 · Contactos interproximales',
    },
    coneCut: {
      title: 'Centrado del haz (Corte de cono)',
      action:
        'Arrastra directamente el cabezal 3D y ajusta los ejes X/Y hasta alinear la mira láser con el centro del receptor XCP.',
      focus: 'RA5 · Alineación colimador PID',
    },
    ra6: {
      title: 'Protocolo de radioprotección (RA6)',
      action:
        'Antes de cada disparo, verifica delantal plomado, collarín tiroideo y zona segura tras la mampara (RD 601/2019 y ALARA).',
      focus: 'RA6 · Seguridad paciente/operador',
    },
  },
  en: {
    elongation: {
      title: 'Vertical angulation (Elongation)',
      action:
        'Practice 5 exposures in Tutorial mode with the ideal beam visible on upper molars and central incisors (bisecting angle).',
      focus: 'RA5 · Bisecting & goniometer',
    },
    overlapping: {
      title: 'Horizontal angulation (Overlapping)',
      action:
        'Complete 4 bitewing views directing the beam perpendicular through interproximal contacts. Check the XCP ring.',
      focus: 'RA5 · Interproximal contacts',
    },
    coneCut: {
      title: 'Beam centering (Cone cut)',
      action:
        'Drag the 3D tube head directly and fine-tune X/Y until the optical laser dot aligns with the center of the XCP receptor.',
      focus: 'RA5 · PID collimator alignment',
    },
    ra6: {
      title: 'Radioprotection protocol (RA6)',
      action:
        'Before every exposure, verify lead apron, thyroid collar, and operator safe zone behind the leaded barrier (ALARA).',
      focus: 'RA6 · Patient/operator safety',
    },
  },
};

export const StudentStudyGuide: React.FC<StudentStudyGuideProps> = ({
  comparisons,
  selectedStudentName,
  onSelectStudent,
}) => {
  const { t, i18n } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (comparisons.length === 0) return null;

  const langKey = (
    i18n.language === 'es' ? 'es' : i18n.language === 'en' ? 'en' : 'ca'
  ) as 'ca' | 'es' | 'en';

  const active =
    comparisons.find((c) => c.studentName === selectedStudentName) || comparisons[0];

  const priorities = ERROR_KEYS.map((key) => ({
    key,
    rate: active.errorRates[key],
    cohortRate: active.cohortErrorRates[key],
    count: active.errorCounts[key],
    delta: active.errorRates[key] - active.cohortErrorRates[key],
  }))
    .filter((item) => item.rate > 0)
    .sort((a, b) => b.rate - a.rate);

  const handleCopyGuide = async () => {
    const lines = [
      `ODONTO-SIM · ${t('analytics.guideTitle')} — ${active.studentName}`,
      `RA5: ${active.avgRA5.toFixed(1)}% (${t('analytics.vsCohort')} ${active.cohortAvgRA5.toFixed(1)}%)`,
      `RA6: ${active.avgRA6.toFixed(1)}% (${t('analytics.vsCohort')} ${active.cohortAvgRA6.toFixed(1)}%)`,
      '',
      `${t('analytics.priorityPlan')}:`,
      ...(priorities.length > 0
        ? priorities.map((p, idx) => {
            const rx = STUDY_PRESCRIPTIONS[langKey][p.key];
            return `${idx + 1}. ${rx.title} (${p.rate.toFixed(0)}%): ${rx.action}`;
          })
        : [t('analytics.allClear')]),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard might be blocked in non-HTTPS contexts; ignore silently
    }
  };

  return (
    <div className="bg-white dark:bg-[#0D1526] rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-6">
      {/* Header + Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#0F766E] dark:text-teal-400" />
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">
              {t('analytics.guideTitle')}
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t('analytics.guideSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="study-guide-student" className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('analytics.selectStudent')}
          </label>
          <select
            id="study-guide-student"
            value={active.studentName}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2E5F7A]/30"
          >
            {comparisons.map((c) => (
              <option key={c.studentName} value={c.studentName}>
                {c.studentName} ({c.avgScore.toFixed(0)}%)
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onSelectStudent(selectedStudentName ? null : active.studentName)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              selectedStudentName
                ? 'border-[#2E5F7A] bg-[#2E5F7A] text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            {selectedStudentName ? t('analytics.scopeCohort') : active.studentName.split(' ')[0]}
          </button>
          <button
            type="button"
            onClick={handleCopyGuide}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                {t('analytics.copied')}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                {t('analytics.copyGuide')}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Comparativa Alumne vs Cohort (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <DeltaMetric
          label="RA5"
          studentValue={active.avgRA5}
          cohortValue={active.cohortAvgRA5}
          vsLabel={t('analytics.vsCohort')}
        />
        <DeltaMetric
          label="RA6"
          studentValue={active.avgRA6}
          cohortValue={active.cohortAvgRA6}
          vsLabel={t('analytics.vsCohort')}
        />
        <DeltaMetric
          label={t('analytics.passRate')}
          studentValue={active.passRate}
          cohortValue={active.cohortPassRate}
          vsLabel={t('analytics.vsCohort')}
        />
      </div>

      {/* Comparativa d'errors en barres duals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ERROR_KEYS.map((key) => {
          const sRate = active.errorRates[key];
          const cRate = active.cohortErrorRates[key];
          const higherIsWorse = sRate > cRate + 2;
          return (
            <div
              key={key}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5"
            >
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {t(`error.short.${key}`)}
                </span>
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    higherIsWorse
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {sRate.toFixed(0)}%{' '}
                  <span className="text-slate-400 font-normal">
                    ({t('analytics.vsCohort')} {cRate.toFixed(0)}%)
                  </span>
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      key === 'ra6' ? 'bg-red-600' : 'bg-[#2E5F7A] dark:bg-sky-500'
                    }`}
                    style={{ width: `${Math.min(100, sRate)}%` }}
                  />
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-800/70 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-400 dark:bg-slate-500"
                    style={{ width: `${Math.min(100, cRate)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pla de reforç personalitzat */}
      <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200/80 dark:border-teal-900/60 p-4">
        <h3 className="text-sm font-bold text-teal-900 dark:text-teal-200 mb-3">
          {t('analytics.priorityPlan')} · {active.studentName}
        </h3>
        {priorities.length === 0 ? (
          <p className="text-sm text-teal-800 dark:text-teal-300">{t('analytics.allClear')}</p>
        ) : (
          <div className="space-y-2.5">
            {priorities.slice(0, 3).map((item, idx) => {
              const rx = STUDY_PRESCRIPTIONS[langKey][item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-start gap-3 bg-white dark:bg-[#0D1526] rounded-lg p-3 border border-teal-100 dark:border-teal-900/40"
                >
                  <span className="w-6 h-6 rounded-md bg-teal-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {rx.title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {item.rate.toFixed(0)}% · {rx.focus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {rx.action}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Taula compacta de tots els alumnes */}
      <div>
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
          {t('analytics.studentTableTitle')}
        </h3>
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2 font-semibold">{t('app.student')}</th>
                <th className="px-3 py-2 font-semibold text-right">RA5</th>
                <th className="px-3 py-2 font-semibold text-right">RA6</th>
                <th className="px-3 py-2 font-semibold text-right">{t('error.short.elongation')}</th>
                <th className="px-3 py-2 font-semibold text-right">{t('error.short.overlapping')}</th>
                <th className="px-3 py-2 font-semibold text-right">{t('error.short.coneCut')}</th>
                <th className="px-3 py-2 font-semibold text-right">{t('error.short.ra6')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {comparisons.map((row) => {
                const isSelected = row.studentName === active.studentName;
                return (
                  <tr
                    key={row.studentName}
                    onClick={() => onSelectStudent(row.studentName)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-50/90 dark:bg-[#2E5F7A]/20'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                    }`}
                  >
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                      {row.studentName}{' '}
                      <span className="text-slate-400 font-normal">({row.sessionCount})</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.avgRA5.toFixed(0)}%
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.avgRA6.toFixed(0)}%
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400">
                      {row.errorRates.elongation.toFixed(0)}%
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {row.errorRates.overlapping.toFixed(0)}%
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-violet-700 dark:text-violet-400">
                      {row.errorRates.coneCut.toFixed(0)}%
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-red-700 dark:text-red-400 font-semibold">
                      {row.errorRates.ra6.toFixed(0)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const DeltaMetric: React.FC<{
  label: string;
  studentValue: number;
  cohortValue: number;
  vsLabel: string;
}> = ({ label, studentValue, cohortValue, vsLabel }) => {
  const delta = studentValue - cohortValue;
  const positive = delta >= 0;
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
        <span
          className={`inline-flex items-center gap-0.5 text-[11px] font-mono font-semibold tabular-nums ${
            positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
          }`}
        >
          {positive ? (
            <ArrowUpRight className="w-3.5 h-3.5" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5" />
          )}
          {positive ? '+' : ''}
          {delta.toFixed(1)}%
        </span>
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
          {studentValue.toFixed(1)}%
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          {vsLabel} {cohortValue.toFixed(1)}%
        </span>
      </div>
    </div>
  );
};
