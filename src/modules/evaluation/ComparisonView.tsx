/**
 * ComparisonView.tsx
 * Comparativa clínica entre dues preses radiogràfiques de la mateixa sessió:
 * - Mode «Costat a costat» amb paràmetres de finestra i LUT sincronitzats
 * - Mode «Cortina» (split slider) per detectar variacions d'elongació o superposició
 */
import React, { useEffect, useRef, useState } from 'react';
import { RadiographicImage } from '@/types';
import { renderRadiographicImage, RenderOptions } from '@/modules/xray-engine/ImageRenderer';
import { Columns2, SplitSquareHorizontal, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ComparisonViewProps {
  currentImage: RadiographicImage;
  history: RadiographicImage[];
  renderOptions: Partial<RenderOptions>;
  compact?: boolean;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  currentImage,
  history,
  renderOptions,
  compact = false,
}) => {
  const candidates = history.filter((img) => img.id !== currentImage.id);
  const [selectedId, setSelectedId] = useState<string>(
    candidates[candidates.length - 1]?.id ?? ''
  );
  const [mode, setMode] = useState<'side-by-side' | 'split'>('side-by-side');
  const [splitPct, setSplitPct] = useState(50);

  const prevCanvasRef = useRef<HTMLCanvasElement>(null);
  const currCanvasRef = useRef<HTMLCanvasElement>(null);

  const prevImage =
    candidates.find((img) => img.id === selectedId) ?? candidates[candidates.length - 1];

  useEffect(() => {
    if (!prevImage) return;
    const synced: Partial<RenderOptions> = {
      ...renderOptions,
      hideQualityBadge: true,
    };
    if (prevCanvasRef.current) {
      renderRadiographicImage(prevCanvasRef.current, prevImage, synced);
    }
    if (currCanvasRef.current) {
      renderRadiographicImage(currCanvasRef.current, currentImage, synced);
    }
  }, [prevImage, currentImage, renderOptions, mode]);

  if (!prevImage) {
    return (
      <div className="rounded-xl bg-slate-900/60 border border-slate-700/80 p-5 text-center space-y-2">
        <Columns2 className="w-8 h-8 text-slate-500 mx-auto" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-200">
          Encara no hi ha una presa anterior per comparar
        </p>
        <p className="text-xs text-slate-400 leading-relaxed">
          Prem <span className="font-semibold text-slate-200">Repetir</span> per ajustar
          l&apos;angulació o l&apos;exposició i fer una segona radiografia; apareixerà aquí
          automàticament per comparar el progrés.
        </p>
      </div>
    );
  }

  const prevIndex = history.findIndex((i) => i.id === prevImage.id) + 1;
  const currIndex = history.findIndex((i) => i.id === currentImage.id) + 1;
  const scoreDelta = currentImage.quality.overallScore - prevImage.quality.overallScore;
  const dv = currentImage.metadata.angulation.vertical - prevImage.metadata.angulation.vertical;
  const dh = currentImage.metadata.angulation.horizontal - prevImage.metadata.angulation.horizontal;

  const resolvedErrors = prevImage.detectedErrors.filter(
    (e) => !currentImage.detectedErrors.includes(e)
  );

  return (
    <div className="space-y-3">
      {/* Selector de presa anterior + mode */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <span className="text-slate-400">Anterior:</span>
          <select
            value={prevImage.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="bg-slate-800 border border-slate-600 rounded-md px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
          >
            {candidates.map((img) => {
              const num = history.findIndex((h) => h.id === img.id) + 1;
              return (
                <option key={img.id} value={img.id}>
                  Presa #{num} · {img.quality.overallScore}%
                </option>
              );
            })}
          </select>
        </label>

        <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
          <button
            type="button"
            onClick={() => setMode('side-by-side')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
              mode === 'side-by-side' ? 'bg-[#2E5F7A] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Costat</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('split')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
              mode === 'split' ? 'bg-[#2E5F7A] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cortina</span>
          </button>
        </div>
      </div>

      {/* Visualització comparativa */}
      {mode === 'side-by-side' ? (
        <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2'}`}>
          <div className="rounded-lg bg-black border border-slate-700 overflow-hidden">
            <div className="flex items-center justify-between px-2 py-1 bg-slate-900 text-[10px] text-slate-300 border-b border-slate-800">
              <span>Presa #{prevIndex}</span>
              <span className="font-mono tabular-nums text-amber-300">
                {prevImage.quality.overallScore}%
              </span>
            </div>
            <canvas
              ref={prevCanvasRef}
              className={`w-full object-contain block ${compact ? 'max-h-[190px]' : 'max-h-[54vh]'}`}
            />
          </div>

          <div className="rounded-lg bg-black border border-[#2E5F7A] overflow-hidden">
            <div className="flex items-center justify-between px-2 py-1 bg-[#122634] text-[10px] text-sky-100 border-b border-[#2E5F7A]/50">
              <span>Actual (#{currIndex})</span>
              <span className="font-mono tabular-nums text-emerald-300">
                {currentImage.quality.overallScore}%
              </span>
            </div>
            <canvas
              ref={currCanvasRef}
              className={`w-full object-contain block ${compact ? 'max-h-[190px]' : 'max-h-[54vh]'}`}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            className={`relative rounded-lg bg-black border border-slate-700 overflow-hidden select-none ${
              compact ? 'h-[220px]' : 'h-[56vh]'
            }`}
          >
            {/* Imatge actual de fons */}
            <canvas
              ref={currCanvasRef}
              className="absolute inset-0 w-full h-full object-contain"
            />
            {/* Imatge anterior retallada a l'esquerra */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
            >
              <canvas
                ref={prevCanvasRef}
                className="w-full h-full object-contain"
              />
            </div>

            {/* Línia divisòria */}
            <div
              className="absolute inset-y-0 w-0.5 bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.85)] pointer-events-none"
              style={{ left: `${splitPct}%` }}
            />

            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono text-amber-300">
              #{prevIndex} · {prevImage.quality.overallScore}%
            </span>
            <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono text-emerald-300">
              #{currIndex} · {currentImage.quality.overallScore}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={splitPct}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            aria-label="Lliscador comparatiu entre presa anterior i actual"
            className="w-full h-1.5 bg-slate-700 rounded-full appearance-none cursor-pointer accent-sky-400"
          />
        </div>
      )}

      {/* Resum de variacions */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-lg bg-slate-800/70 border border-slate-700/80 p-2">
          <span className="text-[10px] text-slate-400 block">Qualitat</span>
          <span
            className={`font-mono font-bold tabular-nums inline-flex items-center gap-0.5 ${
              scoreDelta > 0
                ? 'text-emerald-400'
                : scoreDelta < 0
                  ? 'text-red-400'
                  : 'text-slate-300'
            }`}
          >
            {scoreDelta > 0 ? (
              <TrendingUp className="w-3 h-3" aria-hidden="true" />
            ) : scoreDelta < 0 ? (
              <TrendingDown className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Minus className="w-3 h-3" aria-hidden="true" />
            )}
            {scoreDelta > 0 ? '+' : ''}
            {scoreDelta}%
          </span>
        </div>
        <div className="rounded-lg bg-slate-800/70 border border-slate-700/80 p-2">
          <span className="text-[10px] text-slate-400 block">Δ Vertical</span>
          <span className="font-mono font-semibold text-slate-100 tabular-nums">
            {dv > 0 ? '+' : ''}
            {dv}°
          </span>
        </div>
        <div className="rounded-lg bg-slate-800/70 border border-slate-700/80 p-2">
          <span className="text-[10px] text-slate-400 block">Δ Horitzontal</span>
          <span className="font-mono font-semibold text-slate-100 tabular-nums">
            {dh > 0 ? '+' : ''}
            {dh}°
          </span>
        </div>
      </div>

      {resolvedErrors.length > 0 && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-[11px] text-emerald-300">
          Corregits respecte a la presa #{prevIndex}:{' '}
          <span className="font-semibold">{resolvedErrors.join(', ')}</span>
        </div>
      )}
    </div>
  );
};
