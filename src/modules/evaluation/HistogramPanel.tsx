/**
 * HistogramPanel.tsx
 * Histograma en temps real de 256 nivells de gris sobre les dades brutes Beer-Lambert,
 * amb la finestra activa (Window Level / Width) ombrejada i clic directe per ajustar el nivell.
 */
import React, { useMemo, useRef, useEffect } from 'react';
import { computeHistogramStats } from '@/modules/xray-engine/ImageRenderer';

interface HistogramPanelProps {
  pixelData: Uint8Array;
  windowLevel: number;
  windowWidth: number;
  onChangeWindowLevel?: (wl: number) => void;
}

export const HistogramPanel: React.FC<HistogramPanelProps> = ({
  pixelData,
  windowLevel,
  windowWidth,
  onChangeWindowLevel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stats = useMemo(() => computeHistogramStats(pixelData), [pixelData]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Fons fosc clínic
    ctx.fillStyle = '#070C14';
    ctx.fillRect(0, 0, w, h);

    // Banda activa de finestra (WL ± WW/2)
    const minX = Math.max(0, ((windowLevel - windowWidth / 2) / 255) * w);
    const maxX = Math.min(w, ((windowLevel + windowWidth / 2) / 255) * w);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fillRect(minX, 0, Math.max(1, maxX - minX), h);

    // Línies límit i centre de finestra
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(minX, 0);
    ctx.lineTo(minX, h);
    ctx.moveTo(maxX, 0);
    ctx.lineTo(maxX, h);
    ctx.stroke();

    // Barres de l'histograma (escala log suau per veure millor teixits subtils)
    const maxLog = Math.log1p(stats.maxCount || 1);
    const barW = w / 256;
    for (let i = 0; i < 256; i++) {
      const c = stats.bins[i];
      if (c === 0) continue;
      const barH = (Math.log1p(c) / maxLog) * (h - 6);
      const x = i * barW;
      const inside = i >= windowLevel - windowWidth / 2 && i <= windowLevel + windowWidth / 2;
      ctx.fillStyle = inside ? '#7DD3FC' : '#334155';
      ctx.fillRect(x, h - barH, Math.max(1, barW), barH);
    }

    // Línia central (WL)
    const wlX = (windowLevel / 255) * w;
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wlX, 0);
    ctx.lineTo(wlX, h);
    ctx.stroke();
  }, [stats, windowLevel, windowWidth]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onChangeWindowLevel) return;
    if (e.buttons !== 1 && e.type !== 'pointerdown') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onChangeWindowLevel(Math.round(u * 255));
  };

  return (
    <div className="rounded-lg bg-slate-900/80 border border-slate-700/80 p-2.5 space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span className="font-semibold text-slate-300 uppercase tracking-wide">
          Histograma d&apos;intensitat
        </span>
        <span className="font-mono tabular-nums">
          WL {windowLevel} · WW {windowWidth}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={256}
        height={64}
        onPointerDown={handlePointer}
        onPointerMove={handlePointer}
        title="Fes clic o arrossega per ajustar el nivell de finestra (WL)"
        className="w-full h-16 rounded border border-slate-800 cursor-ew-resize block"
      />
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
        <span>Mín {stats.min}</span>
        <span>Mitj {stats.mean.toFixed(0)} ± {stats.stdDev.toFixed(0)}</span>
        <span>Màx {stats.max}</span>
      </div>
    </div>
  );
};
