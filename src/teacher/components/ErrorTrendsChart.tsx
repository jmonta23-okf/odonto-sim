/**
 * Gràfic SVG interactiu d'evolució temporal dels errors més freqüents
 * (Elongació vs. Superposició vs. Tall de con vs. Errors RA6)
 */
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TrendingDown } from 'lucide-react';
import type { StudentSession } from '../types';
import { buildErrorTrendSeries, type TrackedErrorKey } from '../utils/errorTrends';

interface ErrorTrendsChartProps {
  sessions: StudentSession[];
  selectedStudentName?: string | null;
}

const SERIES_META: Array<{
  key: TrackedErrorKey;
  labelKey: string;
  color: string;
  softBg: string;
}> = [
  { key: 'elongation', labelKey: 'error.short.elongation', color: '#2563EB', softBg: 'bg-blue-500' },
  { key: 'overlapping', labelKey: 'error.short.overlapping', color: '#D97706', softBg: 'bg-amber-500' },
  { key: 'coneCut', labelKey: 'error.short.coneCut', color: '#7C3AED', softBg: 'bg-violet-600' },
  { key: 'ra6', labelKey: 'error.short.ra6', color: '#DC2626', softBg: 'bg-red-600' },
];

export const ErrorTrendsChart: React.FC<ErrorTrendsChartProps> = ({
  sessions,
  selectedStudentName = null,
}) => {
  const { t, i18n } = useTranslation();
  const [unit, setUnit] = useState<'rate' | 'count'>('rate');
  const [visible, setVisible] = useState<Record<TrackedErrorKey, boolean>>({
    elongation: true,
    overlapping: true,
    coneCut: true,
    ra6: true,
  });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const locale = i18n.language === 'en' ? 'en-GB' : i18n.language === 'es' ? 'es-ES' : 'ca-ES';

  const points = useMemo(
    () => buildErrorTrendSeries(sessions, locale, 10),
    [sessions, locale]
  );

  const toggleSeries = (key: TrackedErrorKey) => {
    setVisible((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Garantir que almenys una sèrie resti activa
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  if (points.length === 0) {
    return (
      <div className="bg-white dark:bg-[#0D1526] rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
        {t('analytics.noTrendData')}
      </div>
    );
  }

  // Dimensions SVG (viewBox escalable)
  const W = 720;
  const H = 250;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 38;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxCount = Math.max(
    1,
    ...points.flatMap((p) =>
      SERIES_META.filter((s) => visible[s.key]).map((s) => p.counts[s.key])
    )
  );
  const yMax = unit === 'rate' ? 100 : Math.ceil(maxCount * 1.15);

  const xFor = (i: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;

  const yFor = (val: number) => padT + innerH - (val / yMax) * innerH;

  const yTicks = unit === 'rate' ? [0, 25, 50, 75, 100] : [0, Math.round(yMax / 2), yMax];

  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;

  return (
    <div className="bg-white dark:bg-[#0D1526] rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-[#2E5F7A] dark:text-sky-400" />
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">
              {t('analytics.trendsTitle')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('analytics.trendsSubtitle')}{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {selectedStudentName
                ? `${t('analytics.scopeStudent')} ${selectedStudentName}`
                : t('analytics.scopeCohort')}
            </span>
          </p>
        </div>

        <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setUnit('rate')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              unit === 'rate'
                ? 'bg-white dark:bg-[#111A2B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t('analytics.unitPercent')}
          </button>
          <button
            type="button"
            onClick={() => setUnit('count')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              unit === 'count'
                ? 'bg-white dark:bg-[#111A2B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t('analytics.unitCount')}
          </button>
        </div>
      </div>

      {/* Llegenda interactiva */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {SERIES_META.map((series) => {
          const active = visible[series.key];
          return (
            <button
              key={series.key}
              type="button"
              onClick={() => toggleSeries(series.key)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                active
                  ? 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                  : 'border-transparent bg-slate-100/60 dark:bg-slate-900/40 text-slate-400 line-through opacity-60'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${series.softBg}`}
                aria-hidden="true"
              />
              {t(series.labelKey)}
            </button>
          );
        })}
      </div>

      {/* Canvas SVG */}
      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto min-w-[480px] select-none"
          role="img"
          aria-label={t('analytics.trendsTitle')}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Reixeta horitzontal */}
          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={W - padR}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth={1}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {unit === 'rate' ? `${tick}%` : tick}
                </text>
              </g>
            );
          })}

          {/* Línia guia vertical en hover */}
          {hoverIdx !== null && (
            <line
              x1={xFor(hoverIdx)}
              x2={xFor(hoverIdx)}
              y1={padT}
              y2={H - padB}
              stroke="currentColor"
              className="text-slate-300 dark:text-slate-700"
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
          )}

          {/* Sèries temporals */}
          {SERIES_META.filter((s) => visible[s.key]).map((series) => {
            const coords = points.map((p, i) => ({
              x: xFor(i),
              y: yFor(unit === 'rate' ? p.rates[series.key] : p.counts[series.key]),
              val: unit === 'rate' ? p.rates[series.key] : p.counts[series.key],
            }));
            const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
            return (
              <g key={series.key}>
                {coords.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={series.color}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polyline}
                  />
                )}
                {coords.map((c, i) => (
                  <circle
                    key={`${series.key}-${i}`}
                    cx={c.x}
                    cy={c.y}
                    r={hoverIdx === i ? 5.2 : 3.4}
                    fill="#ffffff"
                    stroke={series.color}
                    strokeWidth={2.2}
                  />
                ))}
              </g>
            );
          })}

          {/* Etiquetes eix X + zones d'interacció */}
          {points.map((p, i) => {
            const x = xFor(i);
            const bandW =
              points.length === 1 ? innerW : innerW / Math.max(1, points.length - 1);
            return (
              <g key={p.bucketKey}>
                <text
                  x={x}
                  y={H - 12}
                  textAnchor="middle"
                  className={`text-[10px] font-medium ${
                    hoverIdx === i
                      ? 'fill-slate-900 dark:fill-white font-semibold'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {p.label}
                </text>
                <rect
                  x={Math.max(padL, x - bandW / 2)}
                  y={padT}
                  width={bandW}
                  height={innerH + padB}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                />
              </g>
            );
          })}
        </svg>

        {/* Detall del punt seleccionat */}
        {activePoint && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {activePoint.label} · {activePoint.totalSessions}{' '}
              {activePoint.totalSessions === 1 ? 'sessió' : 'sessions'}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {SERIES_META.filter((s) => visible[s.key]).map((series) => (
                <span
                  key={series.key}
                  className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-700 dark:text-slate-300"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${series.softBg}`}
                    aria-hidden="true"
                  />
                  {t(series.labelKey)}: {activePoint.rates[series.key].toFixed(0)}% (
                  {activePoint.counts[series.key]})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
