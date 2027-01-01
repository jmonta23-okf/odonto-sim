/**
 * FMXMountModal.tsx
 * Negatoscopi digital FMX de 18 plaques (7 periapicals superiors + 4 bitewings +
 * 7 periapicals inferiors) amb auto-col·locació, arrossegar/intercanviar en 2 clics,
 * comprovació d'errors de muntatge, síntesi ràpida de demostració i exportació PNG.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Shuffle,
  CheckCircle2,
  AlertTriangle,
  Wand2,
  Download,
  Sparkles,
  Crosshair,
  Eye,
  ArrowLeftRight,
} from 'lucide-react';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { RadiographicImage, RadiographicTechnique } from '@/types';
import { renderRadiographicImage } from '@/modules/xray-engine/ImageRenderer';
import {
  FMX_BITEWING_SLOTS,
  FMX_LOWER_SLOTS,
  FMX_SLOTS,
  FMX_UPPER_SLOTS,
  FmxSlot,
  exportFmxMontagePng,
} from '@/modules/fmx/fmxConfig';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';

interface FMXMountModalProps {
  open: boolean;
  onClose: () => void;
}

/** Miniatura real al canvas per a cada casella del negatoscopi */
const FmxCanvasThumb: React.FC<{ image: RadiographicImage; orientation: 'horizontal' | 'vertical' }> = ({
  image,
  orientation,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    renderRadiographicImage(ref.current, image, {
      showAnnotations: false,
      showRulers: false,
      hideQualityBadge: true,
      windowLevel: 132,
      windowWidth: 236,
    });
  }, [image]);

  return (
    <canvas
      ref={ref}
      className={`object-contain mx-auto pointer-events-none ${
        orientation === 'vertical' ? 'h-full w-auto max-w-full' : 'w-full h-full'
      }`}
    />
  );
};

export const FMXMountModal: React.FC<FMXMountModalProps> = ({ open, onClose }) => {
  const {
    patient,
    fmxAssignments,
    fmxReferenceIds,
    fmxCheckResult,
    swapFmxSlots,
    shuffleFmxSlots,
    autoOrderFmxSlots,
    checkFmxMounting,
    fillMissingFmxSlots,
    openImageInViewer,
    setActiveTargetTooth,
  } = useSimulationStore();

  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [draggedSlotId, setDraggedSlotId] = useState<string | null>(null);
  const [dragOverSlotId, setDragOverSlotId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedSlotId(null);
      setDraggedSlotId(null);
      setDragOverSlotId(null);
      setNotice(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !patient) return null;

  const filledCount = Object.keys(fmxAssignments).length;
  const hasEmptySlots = filledCount < FMX_SLOTS.length;
  const wrongSet = new Set(fmxCheckResult?.wrongSlotIds ?? []);
  const hasReferences = Object.keys(fmxReferenceIds).length > 0;

  const handleSlotClick = (slot: FmxSlot) => {
    const hasImg = Boolean(fmxAssignments[slot.id]);

    // Si ja hi ha una casella seleccionada -> intercanvia!
    if (selectedSlotId) {
      if (selectedSlotId === slot.id) {
        setSelectedSlotId(null);
      } else {
        swapFmxSlots(selectedSlotId, slot.id);
        setSelectedSlotId(null);
        clinicalAudio.play('panel-button');
        setNotice(`Plaques intercanviades (${slot.shortLabel}).`);
      }
      return;
    }

    // Si no hi ha res seleccionat i la casella té imatge -> marca per intercanviar
    if (hasImg) {
      setSelectedSlotId(slot.id);
      clinicalAudio.play('panel-button');
      setNotice(`Origen seleccionat: ${slot.shortLabel}. Clica una altra casella per intercanviar.`);
    }
  };

  const handleDrop = (targetSlotId: string) => {
    setDragOverSlotId(null);
    if (!draggedSlotId || draggedSlotId === targetSlotId) {
      setDraggedSlotId(null);
      return;
    }
    swapFmxSlots(draggedSlotId, targetSlotId);
    setDraggedSlotId(null);
    setSelectedSlotId(null);
    clinicalAudio.play('panel-button');
    setNotice('Plaques reordenades.');
  };

  const handleFillDemo = () => {
    fillMissingFmxSlots();
    clinicalAudio.play('success');
    setNotice('Sèrie completa generada a partir de l\'odontograma real del pacient.');
  };

  const handleShuffle = () => {
    shuffleFmxSlots();
    setSelectedSlotId(null);
    clinicalAudio.play('panel-button');
    setNotice('Plaques barrejades. Arrossega o clica de dues en dues per muntar la sèrie.');
  };

  const handleCheck = () => {
    checkFmxMounting();
    clinicalAudio.play('panel-button');
    setNotice(null);
  };

  const handleAutoOrder = () => {
    autoOrderFmxSlots();
    setSelectedSlotId(null);
    clinicalAudio.play('success');
    setNotice('Totes les plaques s\'han ordenat a la seva regió anatòmica.');
  };

  const handleExport = () => {
    exportFmxMontagePng(fmxAssignments, patient.name, patient.age);
    clinicalAudio.play('success');
    setNotice('Muntatge FMX exportat en format PNG.');
  };

  const handleShootSlot = (slot: FmxSlot) => {
    const tech = slot.isBitewing
      ? RadiographicTechnique.Bitewing
      : RadiographicTechnique.ParallelTechnique;
    setActiveTargetTooth(slot.primaryTooth, tech);
    clinicalAudio.play('panel-button');
    onClose();
  };

  const handleInspectSlot = (img: RadiographicImage) => {
    openImageInViewer(img);
    clinicalAudio.play('panel-button');
    onClose();
  };

  const renderSlot = (slot: FmxSlot) => {
    const img = fmxAssignments[slot.id];
    const isRef = Boolean(fmxReferenceIds[slot.id]);
    const isSelected = selectedSlotId === slot.id;
    const isOver = dragOverSlotId === slot.id;
    const isWrong = Boolean(fmxCheckResult?.checked && img && wrongSet.has(slot.id));
    const isCorrect = Boolean(fmxCheckResult?.checked && img && !wrongSet.has(slot.id));

    const borderClass = isSelected
      ? 'border-sky-400 ring-2 ring-sky-400/40'
      : isOver
        ? 'border-teal-400 bg-teal-950/30'
        : isWrong
          ? 'border-red-500'
          : isCorrect
            ? 'border-emerald-500'
            : 'border-slate-800 hover:border-slate-600';

    const heightClass =
      slot.row === 'bitewing'
        ? 'h-[118px] sm:h-[132px]'
        : slot.orientation === 'vertical'
          ? 'h-[136px] sm:h-[154px]'
          : 'h-[120px] sm:h-[136px]';

    return (
      <div
        key={slot.id}
        draggable={Boolean(img)}
        onDragStart={() => setDraggedSlotId(slot.id)}
        onDragEnd={() => {
          setDraggedSlotId(null);
          setDragOverSlotId(null);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (dragOverSlotId !== slot.id) setDragOverSlotId(slot.id);
        }}
        onDragLeave={() => {
          if (dragOverSlotId === slot.id) setDragOverSlotId(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          handleDrop(slot.id);
        }}
        onClick={() => handleSlotClick(slot)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSlotClick(slot);
          }
        }}
        aria-label={`Casella ${slot.label} (${slot.shortLabel})${img ? `, placa de dent ${img.metadata.tooth}` : ', buida'}`}
        className={`group relative rounded-lg border bg-[#0B111E] p-1.5 flex flex-col justify-between transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${borderClass} ${heightClass}`}
      >
        {/* Contingut */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded bg-[#03060C]">
          {img ? (
            <>
              <FmxCanvasThumb image={img} orientation={slot.orientation} />
              {/* Botó flotant per obrir al visor */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleInspectSlot(img);
                }}
                title="Obrir al visor diagnòstic"
                aria-label={`Obrir placa ${img.metadata.tooth} al visor`}
                className="absolute top-1 right-1 p-1 rounded bg-slate-950/85 hover:bg-[#2E5F7A] text-slate-200 hover:text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
              >
                <Eye className="w-3 h-3" aria-hidden="true" />
              </button>
              {/* Etiqueta de verificació de muntatge */}
              {isWrong && (
                <div className="absolute bottom-1 left-1 right-1 bg-red-600/92 text-white text-[9px] font-semibold px-1 py-0.5 rounded flex items-center justify-center gap-0.5">
                  <AlertTriangle className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Dent {img.metadata.tooth}</span>
                </div>
              )}
              {isCorrect && (
                <div className="absolute bottom-1 right-1 bg-emerald-600/92 text-white text-[9px] font-semibold px-1 py-0.5 rounded inline-flex items-center gap-0.5">
                  <CheckCircle2 className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                  <span>OK</span>
                </div>
              )}
              {isRef && !isWrong && !isCorrect && (
                <span className="absolute top-1 left-1 bg-slate-950/80 text-slate-300 text-[8.5px] px-1 py-0.5 rounded font-mono">
                  REF
                </span>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (selectedSlotId) {
                  handleSlotClick(slot);
                } else {
                  handleShootSlot(slot);
                }
              }}
              className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-sky-300 transition-colors cursor-pointer"
            >
              <Crosshair className="w-4 h-4 opacity-70" aria-hidden="true" />
              <span className="text-[10px] font-medium">
                {selectedSlotId ? 'Moure aquí' : 'Disparar'}
              </span>
            </button>
          )}
        </div>

        {/* Peu de casella */}
        <div className="pt-1 flex items-center justify-between gap-1 text-[9.5px] leading-none">
          <span className="font-mono font-semibold text-slate-300 tabular-nums truncate">
            {slot.shortLabel}
          </span>
          {img && (
            <span className="text-slate-500 font-mono tabular-nums shrink-0">
              {img.metadata.tooth}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Negatoscopi FMX de 18 plaques"
      className="fixed inset-0 z-[70] bg-[#050911] text-slate-100 flex flex-col"
    >
      {/* Capçalera del negatoscopi */}
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[#080E1A]">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-semibold text-white truncate">
            Negatoscopi FMX (18 plaques) · {patient.name}
          </h2>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {filledCount}/18 plaques col·locades
            {hasReferences ? ' · Inclou preses de referència (REF)' : ''}
            {selectedSlotId ? ' · Selecciona la casella destí' : ' · Arrossega o clica 2 caselles per intercanviar'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasEmptySlots && (
            <button
              type="button"
              onClick={handleFillDemo}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#0F766E] hover:bg-teal-700 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Omplir sèrie</span>
            </button>
          )}
          <button
            type="button"
            disabled={filledCount < 2}
            onClick={handleShuffle}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              filledCount >= 2
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100 cursor-pointer'
                : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Barrejar</span>
          </button>
          <button
            type="button"
            disabled={filledCount === 0}
            onClick={handleCheck}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              filledCount > 0
                ? 'bg-[#2E5F7A] hover:bg-[#3A7495] text-white cursor-pointer'
                : 'bg-slate-900 text-slate-600 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Comprovar muntatge</span>
          </button>
          <button
            type="button"
            disabled={filledCount === 0}
            onClick={handleAutoOrder}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              filledCount > 0
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100 cursor-pointer'
                : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Auto-ordenar</span>
          </button>
          <button
            type="button"
            disabled={filledCount === 0}
            onClick={handleExport}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              filledCount > 0
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100 cursor-pointer'
                : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar PNG</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar negatoscopi FMX"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 whitespace-nowrap cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tancar</span>
          </button>
        </div>
      </div>

      {/* Barra de resultat o avís breu */}
      {(fmxCheckResult?.checked || notice) && (
        <div
          className={`px-4 py-2 text-xs border-b border-slate-800 flex items-center justify-between gap-3 shrink-0 ${
            fmxCheckResult?.checked
              ? fmxCheckResult.wrongSlotIds.length === 0
                ? 'bg-emerald-950/60 text-emerald-200'
                : 'bg-amber-950/60 text-amber-100'
              : 'bg-slate-900/90 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {fmxCheckResult?.checked ? (
              fmxCheckResult.wrongSlotIds.length === 0 ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>
                    Muntatge perfecte: <strong>{fmxCheckResult.correctCount}/{fmxCheckResult.totalFilled}</strong> plaques a la seva regió anatòmica.
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>{fmxCheckResult.correctCount}/{fmxCheckResult.totalFilled}</strong> correctes ·{' '}
                    <strong>{fmxCheckResult.wrongSlotIds.length}</strong> placa(es) fora de lloc marcades en vermell.
                  </span>
                </>
              )
            ) : (
              <>
                <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span>{notice}</span>
              </>
            )}
          </div>
          {selectedSlotId && (
            <button
              type="button"
              onClick={() => setSelectedSlotId(null)}
              className="text-[11px] underline underline-offset-2 text-slate-300 hover:text-white cursor-pointer"
            >
              Cancel·lar selecció
            </button>
          )}
        </div>
      )}

      {/* Graella clàssica FMX 7 – 4 – 7 */}
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="max-w-[1440px] mx-auto space-y-5 min-w-[780px]">
          <div className="flex items-center justify-between text-xs font-semibold text-sky-300/90 px-1">
            <span>Dreta del pacient (Q1 / Q4)</span>
            <span className="text-slate-400 font-normal">
              Periapicals superiors · Aletes de mossegada · Periapicals inferiors
            </span>
            <span>Esquerra del pacient (Q2 / Q3)</span>
          </div>

          {/* Fila 1: 7 Periapicals superiors */}
          <div className="grid grid-cols-7 gap-2.5 items-end">
            {FMX_UPPER_SLOTS.map(renderSlot)}
          </div>

          {/* Fila 2: 4 Bitewings centrats */}
          <div className="grid grid-cols-4 gap-3 max-w-[820px] mx-auto py-1">
            {FMX_BITEWING_SLOTS.map(renderSlot)}
          </div>

          {/* Fila 3: 7 Periapicals inferiors */}
          <div className="grid grid-cols-7 gap-2.5 items-start">
            {FMX_LOWER_SLOTS.map(renderSlot)}
          </div>
        </div>
      </div>
    </div>
  );
};
