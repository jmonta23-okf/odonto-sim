/**
 * SelfEvaluationCard.tsx
 * Porta d'autoavaluació de qualitat (Apta / Limitada / No apta) abans de revelar
 * els errors automàtics del motor:
 * - Obligatòria en mode Examen
 * - Opcional en modes Tutoria i Pràctica Lliure
 */
import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, ClipboardCheck } from 'lucide-react';
import type { RadiographicImage } from '@/types';

interface SelfEvaluationCardProps {
  image: RadiographicImage;
  required: boolean;
  existing?: { verdict: 'apt' | 'limited' | 'not_apt'; correct: boolean; reason?: string };
  onSubmit: (verdict: 'apt' | 'limited' | 'not_apt', reason?: string) => void;
}

const VERDICTS: Array<{
  id: 'apt' | 'limited' | 'not_apt';
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}> = [
  {
    id: 'apt',
    label: 'Apta',
    desc: 'Vàlida per a diagnòstic',
    icon: CheckCircle2,
    activeClass: 'bg-emerald-600/25 border-emerald-400 text-emerald-200',
  },
  {
    id: 'limited',
    label: 'Limitada',
    desc: 'Deficiències menors',
    icon: AlertTriangle,
    activeClass: 'bg-amber-600/25 border-amber-400 text-amber-200',
  },
  {
    id: 'not_apt',
    label: 'No apta',
    desc: 'Cal repetir la presa',
    icon: XCircle,
    activeClass: 'bg-red-600/25 border-red-400 text-red-200',
  },
];

const REASONS = [
  'Cap error rellevant',
  'Elongació / Escurçament',
  'Superposició de contactes',
  'Tall de con (cone cut)',
  'Exposició incorrecta',
  'Moviment del pacient',
];

export const SelfEvaluationCard: React.FC<SelfEvaluationCardProps> = ({
  image,
  required,
  existing,
  onSubmit,
}) => {
  const [selected, setSelected] = useState<'apt' | 'limited' | 'not_apt' | null>(null);
  const [reason, setReason] = useState<string>(REASONS[0]);

  if (existing) {
    const labelMap = { apt: 'Apta', limited: 'Limitada', not_apt: 'No apta' };
    return (
      <div
        className={`rounded-lg border p-3 text-xs space-y-1 ${
          existing.correct
            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
            : 'bg-amber-500/10 border-amber-500/40 text-amber-100'
        }`}
      >
        <div className="flex items-center gap-1.5 font-semibold">
          {existing.correct ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          )}
          <span>
            {existing.correct
              ? 'Autoavaluació encertada!'
              : 'Diferència respecte al criteri del motor'}
          </span>
        </div>
        <p className="text-[11px] text-slate-300">
          El teu veredicte: <strong>{labelMap[existing.verdict]}</strong> · Motor:{' '}
          <strong>{labelMap[image.quality.diagnosticAdequacy]}</strong>
          {existing.reason && ` · Motiu: ${existing.reason}`}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-slate-900/90 border border-[#2E5F7A]/60 p-3 space-y-3">
      <div className="flex items-start gap-2">
        <ClipboardCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h4 className="text-xs font-semibold text-white">
            {required ? 'Autoavaluació obligatòria (Mode Examen)' : 'Repte d\'autoavaluació'}
          </h4>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
            Valora la qualitat diagnòstica abans de veure la correcció automàtica del motor.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {VERDICTS.map(({ id, label, desc, icon: Icon, activeClass }) => {
          const active = selected === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelected(id)}
              className={`rounded-lg border p-2 text-center transition-colors cursor-pointer ${
                active
                  ? activeClass
                  : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 mx-auto mb-1" aria-hidden="true" />
              <span className="block text-[11px] font-semibold">{label}</span>
              <span className="block text-[9px] opacity-75 leading-tight mt-0.5">{desc}</span>
            </button>
          );
        })}
      </div>

      <label className="block space-y-1">
        <span className="text-[10px] text-slate-400 uppercase tracking-wide font-semibold">
          Motiu principal
        </span>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
        >
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        disabled={!selected}
        onClick={() => selected && onSubmit(selected, reason)}
        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
          selected
            ? 'bg-[#2E5F7A] hover:bg-[#3A7495] text-white cursor-pointer'
            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
        }`}
      >
        Confirmar valoració i veure anàlisi
      </button>
    </div>
  );
};
