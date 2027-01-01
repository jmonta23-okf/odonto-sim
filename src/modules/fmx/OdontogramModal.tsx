/**
 * OdontogramModal.tsx
 * Odontograma FDI interactiu (1.8–4.8) sincronitzat amb les dents reals del
 * pacient, patologies, intervencions prèvies i plaques capturades a la sèrie FMX.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Crosshair,
  CheckCircle2,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { RadiographicImage, RadiographicTechnique, Tooth } from '@/types';
import { renderRadiographicImage } from '@/modules/xray-engine/ImageRenderer';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';

interface OdontogramModalProps {
  open: boolean;
  onClose: () => void;
}

const UPPER_RIGHT = ['1.8', '1.7', '1.6', '1.5', '1.4', '1.3', '1.2', '1.1'];
const UPPER_LEFT = ['2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.7', '2.8'];
const LOWER_RIGHT = ['4.8', '4.7', '4.6', '4.5', '4.4', '4.3', '4.2', '4.1'];
const LOWER_LEFT = ['3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7', '3.8'];

const RESTORATION_LABELS: Record<string, string> = {
  amalgam: "Obturació d'amalgama",
  composite: 'Obturació de composite',
  crown: 'Corona protèsica',
  post: 'Pern intraradicular i corona',
  implant: 'Implant dental de titani',
};

const PATHOLOGY_LABELS: Record<string, string> = {
  caries: 'Càries dental',
  cyst: 'Quist periapical',
  abscess: 'Abscés periapical',
  resorption: 'Reabsorció radicular',
  fracture: 'Fractura radicular',
  impaction: 'Inclusió dental',
};

function getToothCategory(fdi: string): 'molar' | 'premolar' | 'canine' | 'incisor' {
  const n = Number(fdi.split('.')[1] ?? 1);
  if (n >= 6) return 'molar';
  if (n >= 4) return 'premolar';
  if (n === 3) return 'canine';
  return 'incisor';
}

function getCategoryLabel(cat: 'molar' | 'premolar' | 'canine' | 'incisor'): string {
  switch (cat) {
    case 'molar':
      return 'Molar';
    case 'premolar':
      return 'Premolar';
    case 'canine':
      return 'Caní';
    default:
      return 'Incisiu';
  }
}

/** Mini canvas de vista prèvia si la dent ja té placa radiogràfica */
const MiniPreviewCanvas: React.FC<{ image: RadiographicImage }> = ({ image }) => {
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
      className="w-full max-h-40 object-contain rounded-lg bg-[#03060C] border border-slate-700"
    />
  );
};

interface ToothSvgProps {
  fdi: string;
  isUpper: boolean;
  tooth?: Tooth;
  isTarget: boolean;
  isSelected: boolean;
  hasPlate: boolean;
  onSelect: () => void;
}

const ToothSlotButton: React.FC<ToothSvgProps> = ({
  fdi,
  isUpper,
  tooth,
  isTarget,
  isSelected,
  hasPlate,
  onSelect,
}) => {
  const cat = getToothCategory(fdi);
  const restType = tooth?.restoration?.type;
  const isImplant = restType === 'implant';
  const hasEndo = Boolean(tooth?.endodontic);
  const hasPathology = Boolean(tooth?.pathology);
  const missing = !tooth;

  // Dimensions SVG coherents: molars més amples, incisius més estrets
  const width = cat === 'molar' ? 44 : cat === 'premolar' ? 36 : cat === 'canine' ? 32 : 30;
  const rootColor = missing ? '#CBD5E1' : '#E2E8F0';
  const crownFill = missing
    ? 'transparent'
    : restType === 'crown' || restType === 'post'
      ? '#FEF3C7'
      : '#F8FAFC';
  const crownStroke = isTarget
    ? '#0F766E'
    : isSelected
      ? '#2E5F7A'
      : restType === 'crown' || restType === 'post'
        ? '#D97706'
        : '#64748B';

  const statusText = [
    `Dent ${fdi}`,
    missing ? 'absent' : getCategoryLabel(cat),
    restType ? RESTORATION_LABELS[restType] : null,
    hasEndo ? 'Endodòncia' : null,
    hasPathology ? 'Patologia' : null,
    isTarget ? 'objectiu actual' : null,
    hasPlate ? 'amb radiografia' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={statusText}
      aria-pressed={isSelected}
      className={`group flex flex-col items-center gap-1 p-1 rounded-lg border transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        isSelected
          ? 'bg-sky-50 border-[#2E5F7A] dark:bg-[#2E5F7A]/25 dark:border-sky-400'
          : isTarget
            ? 'bg-teal-50 border-[#0F766E] dark:bg-[#0F766E]/20 dark:border-teal-400'
            : 'bg-transparent border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70'
      }`}
    >
      {isUpper && (
        <span
          className={`text-[10px] font-mono font-semibold tabular-nums ${
            isTarget
              ? 'text-[#0F766E] dark:text-teal-300'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {fdi}
        </span>
      )}

      <div className="relative flex items-center justify-center h-[68px]" style={{ width }}>
        <svg
          viewBox="0 0 40 72"
          className={`w-full h-full ${isUpper ? '' : 'rotate-180'} ${missing ? 'opacity-40' : ''}`}
          aria-hidden="true"
        >
          {/* Arrels o implant de titani */}
          {isImplant ? (
            <g>
              <rect x="14" y="6" width="12" height="32" rx="2" fill="#475569" stroke="#1E293B" strokeWidth="1.2" />
              {[11, 16, 21, 26, 31].map((y) => (
                <line key={y} x1="12" y1={y} x2="28" y2={y + 1.5} stroke="#94A3B8" strokeWidth="1.6" />
              ))}
            </g>
          ) : cat === 'molar' ? (
            <g fill={rootColor} stroke="#64748B" strokeWidth="1.2" strokeDasharray={missing ? '3 2' : undefined}>
              <path d="M12 38 L8 10 Q10 6 13 10 L18 36 Z" />
              <path d="M28 38 L32 10 Q30 6 27 10 L22 36 Z" />
              {isUpper && <path d="M17 38 L20 8 L23 38 Z" opacity="0.85" />}
            </g>
          ) : (
            <path
              d="M13 38 L18 9 Q20 5 22 9 L27 38 Z"
              fill={rootColor}
              stroke="#64748B"
              strokeWidth="1.2"
              strokeDasharray={missing ? '3 2' : undefined}
            />
          )}

          {/* Endodòncia (gutaperxa vermella als conductes) */}
          {hasEndo && !isImplant && (
            cat === 'molar' ? (
              <g stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round">
                <line x1="14.5" y1="39" x2="10.8" y2="11" />
                <line x1="25.5" y1="39" x2="29.2" y2="11" />
              </g>
            ) : (
              <line x1="20" y1="40" x2="20" y2="10" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
            )
          )}

          {/* Pern intraradicular metàl·lic */}
          {restType === 'post' && (
            <line x1="20" y1="46" x2="20" y2="19" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
          )}

          {/* Corona */}
          <path
            d={
              cat === 'molar'
                ? 'M5 40 Q4 36 10 36 L30 36 Q36 36 35 40 L34 59 Q32 65 25 63 Q20 60 15 63 Q8 65 6 59 Z'
                : cat === 'premolar'
                  ? 'M8 40 Q8 36 13 36 L27 36 Q32 36 32 40 L30 58 Q28 65 20 62 Q12 65 10 58 Z'
                  : cat === 'canine'
                    ? 'M10 40 Q10 36 14 36 L26 36 Q30 36 30 40 L28 56 L20 66 L12 56 Z'
                    : 'M10 40 Q10 36 14 36 L26 36 Q30 36 30 40 L29 63 Q20 65 11 63 Z'
            }
            fill={crownFill}
            stroke={crownStroke}
            strokeWidth={restType === 'crown' || restType === 'post' ? '2.8' : '1.6'}
            strokeDasharray={missing ? '3 2' : undefined}
          />

          {/* Obturació d'amalgama (caixa metàl·lica fosca) */}
          {restType === 'amalgam' && (
            <rect
              x="12"
              y="45"
              width="16"
              height="12"
              rx="1.5"
              fill="#334155"
              stroke="#0F172A"
              strokeWidth="1"
            />
          )}

          {/* Obturació de composite (blau suau arrodonit) */}
          {restType === 'composite' && (
            <ellipse cx="20" cy="51" rx="7.5" ry="5.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
          )}

          {/* Patologia (càries o lesió periapical) */}
          {hasPathology && (
            tooth?.pathology?.type === 'caries' ? (
              <circle cx="30" cy="48" r="4.5" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.2" />
            ) : (
              <circle cx="20" cy="8" r="5" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.2" />
            )
          )}
        </svg>

        {/* Marca discreta si ja té radiografia a la sèrie FMX */}
        {hasPlate && (
          <CheckCircle2
            className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 text-[#0F766E] dark:text-emerald-400 bg-white dark:bg-[#0B111E] rounded-full"
            aria-hidden="true"
          />
        )}
      </div>

      {!isUpper && (
        <span
          className={`text-[10px] font-mono font-semibold tabular-nums ${
            isTarget
              ? 'text-[#0F766E] dark:text-teal-300'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {fdi}
        </span>
      )}
    </button>
  );
};

export const OdontogramModal: React.FC<OdontogramModalProps> = ({ open, onClose }) => {
  const {
    patient,
    scenario,
    fmxAssignments,
    setActiveTargetTooth,
    openImageInViewer,
  } = useSimulationStore();

  const currentTarget = scenario?.clinicalRequest?.tooth || '1.6';
  const [selectedFdi, setSelectedFdi] = useState<string>(currentTarget);

  useEffect(() => {
    if (open) {
      setSelectedFdi(currentTarget);
    }
  }, [open, currentTarget]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const toothMap = useMemo(() => {
    const map = new Map<string, Tooth>();
    if (patient?.teeth) {
      for (const t of patient.teeth) {
        map.set(t.fdiCode, t);
      }
    }
    return map;
  }, [patient?.teeth]);

  const plateByTooth = useMemo(() => {
    const map = new Map<string, RadiographicImage>();
    for (const img of Object.values(fmxAssignments)) {
      if (img?.metadata?.tooth && !map.has(img.metadata.tooth)) {
        map.set(img.metadata.tooth, img);
      }
    }
    return map;
  }, [fmxAssignments]);

  if (!open || !patient) return null;

  const selectedTooth = toothMap.get(selectedFdi);
  const selectedCat = getToothCategory(selectedFdi);
  const selectedPlate = plateByTooth.get(selectedFdi);
  const isPosterior = selectedCat === 'molar' || selectedCat === 'premolar';

  const handleSetTarget = (technique: RadiographicTechnique) => {
    setActiveTargetTooth(selectedFdi, technique);
    clinicalAudio.play('panel-button');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Odontograma FDI interactiu"
      className="fixed inset-0 z-[70] bg-slate-950/75 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-6xl max-h-[92vh] bg-white dark:bg-[#0B111E] text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Capçalera */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Odontograma FDI · {patient.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {patient.age} anys · {patient.teeth.length} dents presents · Pèrdua òssia:{' '}
              {(patient.bone?.boneLoss ?? 0).toFixed(1)} mm · Objectiu actual: {currentTarget}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar odontograma"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Tancar</span>
          </button>
        </div>

        {/* Cos principal: 2 zones (Arcades FDI + Fitxa de la dent) */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Arcades dentals */}
          <div className="flex-1 p-5 overflow-x-auto lg:overflow-y-auto space-y-6">
            {/* Etiquetes laterals */}
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1">
              <span>Dreta del pacient (Q1 / Q4)</span>
              <span>Esquerra del pacient (Q2 / Q3)</span>
            </div>

            {/* Arcada superior */}
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Arcada superior (Maxil·lar)
              </div>
              <div className="flex items-end justify-center gap-0.5 sm:gap-1 py-3 px-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 min-w-max">
                {UPPER_RIGHT.map((fdi) => (
                  <ToothSlotButton
                    key={fdi}
                    fdi={fdi}
                    isUpper
                    tooth={toothMap.get(fdi)}
                    isTarget={currentTarget === fdi}
                    isSelected={selectedFdi === fdi}
                    hasPlate={plateByTooth.has(fdi)}
                    onSelect={() => setSelectedFdi(fdi)}
                  />
                ))}
                <span aria-hidden="true" className="w-px h-16 bg-slate-300 dark:bg-slate-700 mx-1.5" />
                {UPPER_LEFT.map((fdi) => (
                  <ToothSlotButton
                    key={fdi}
                    fdi={fdi}
                    isUpper
                    tooth={toothMap.get(fdi)}
                    isTarget={currentTarget === fdi}
                    isSelected={selectedFdi === fdi}
                    hasPlate={plateByTooth.has(fdi)}
                    onSelect={() => setSelectedFdi(fdi)}
                  />
                ))}
              </div>
            </div>

            {/* Arcada inferior */}
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Arcada inferior (Mandíbula)
              </div>
              <div className="flex items-start justify-center gap-0.5 sm:gap-1 py-3 px-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 min-w-max">
                {LOWER_RIGHT.map((fdi) => (
                  <ToothSlotButton
                    key={fdi}
                    fdi={fdi}
                    isUpper={false}
                    tooth={toothMap.get(fdi)}
                    isTarget={currentTarget === fdi}
                    isSelected={selectedFdi === fdi}
                    hasPlate={plateByTooth.has(fdi)}
                    onSelect={() => setSelectedFdi(fdi)}
                  />
                ))}
                <span aria-hidden="true" className="w-px h-16 bg-slate-300 dark:bg-slate-700 mx-1.5" />
                {LOWER_LEFT.map((fdi) => (
                  <ToothSlotButton
                    key={fdi}
                    fdi={fdi}
                    isUpper={false}
                    tooth={toothMap.get(fdi)}
                    isTarget={currentTarget === fdi}
                    isSelected={selectedFdi === fdi}
                    hasPlate={plateByTooth.has(fdi)}
                    onSelect={() => setSelectedFdi(fdi)}
                  />
                ))}
              </div>
            </div>

            {/* Llegenda clínica dual-codificada */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
              <LegendItem swatch="bg-[#334155]" label="Amalgama" />
              <LegendItem swatch="bg-[#38BDF8]" label="Composite" />
              <LegendItem swatch="border-2 border-[#D97706] bg-[#FEF3C7]" label="Corona / Pern" />
              <LegendItem swatch="bg-[#DC2626]" label="Endodòncia" />
              <LegendItem swatch="bg-[#475569] border border-slate-400" label="Implant titani" />
              <LegendItem swatch="bg-[#EF4444] rounded-full" label="Càries / Lesió" />
              <LegendItem swatch="border-2 border-[#0F766E] bg-teal-50" label="Dent objectiu" />
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Radiografiada</span>
              </div>
            </div>
          </div>

          {/* Fitxa lateral de la dent seleccionada */}
          <aside className="w-full lg:w-[320px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F172A] p-5 space-y-4 overflow-y-auto">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Quadrant {selectedFdi.split('.')[0]} · {getCategoryLabel(selectedCat)}
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                Dent {selectedFdi}
              </h3>
            </div>

            {!selectedTooth ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs text-slate-600 dark:text-slate-300">
                Aquesta peça no consta a la dentició present del pacient.
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3 space-y-1.5">
                  <Row label="Arrels" value={String(selectedTooth.anatomy.root.count)} />
                  <Row label="Long. radicular" value={`${selectedTooth.anatomy.root.length.toFixed(1)} mm`} />
                  <Row label="Gruix esmalt" value={`${selectedTooth.anatomy.crown.enamelThickness.toFixed(1)} mm`} />
                  <Row label="Pèrdua òssia" value={`${(patient.bone?.boneLoss ?? 0).toFixed(1)} mm`} />
                </div>

                {/* Intervencions i patologies */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Estat clínic i historial
                  </div>
                  {!selectedTooth.restoration && !selectedTooth.endodontic && !selectedTooth.pathology && (
                    <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-2.5 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Peça sana sense restauracions registrades.</span>
                    </div>
                  )}
                  {selectedTooth.restoration && (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-slate-700 dark:text-slate-200">
                      <span className="font-semibold block">
                        {RESTORATION_LABELS[selectedTooth.restoration.type] || selectedTooth.restoration.type}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Visible en radiografia segons la seva radioopacitat real.
                      </span>
                    </div>
                  )}
                  {selectedTooth.endodontic && (
                    <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-2.5 text-rose-900 dark:text-rose-200">
                      Tractament endodòntic (conductes amb gutaperxa).
                    </div>
                  )}
                  {selectedTooth.pathology && (
                    <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-amber-900 dark:text-amber-100 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <div>
                        <span className="font-semibold block">
                          {PATHOLOGY_LABELS[selectedTooth.pathology.type] || selectedTooth.pathology.type}
                        </span>
                        <span className="text-[11px]">
                          Severitat: {selectedTooth.pathology.severity} · Mida aproximada:{' '}
                          {selectedTooth.pathology.size.toFixed(1)} mm
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Vista prèvia de la placa si existeix */}
                {selectedPlate && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Placa disponible a la sèrie FMX
                    </div>
                    <MiniPreviewCanvas image={selectedPlate} />
                    <button
                      type="button"
                      onClick={() => {
                        openImageInViewer(selectedPlate);
                        onClose();
                      }}
                      className="w-full py-2 px-3 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Obrir al visor diagnòstic</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Accions per seleccionar dent objectiu */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => handleSetTarget(RadiographicTechnique.ParallelTechnique)}
                className="w-full py-2.5 px-3 rounded-lg text-xs font-semibold bg-[#2E5F7A] hover:bg-[#234A60] text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Establir com a dent objectiu (Periapical)</span>
              </button>
              {isPosterior && (
                <button
                  type="button"
                  onClick={() => handleSetTarget(RadiographicTechnique.Bitewing)}
                  className="w-full py-2 px-3 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                >
                  Preparar aleta de mossegada (Bitewing)
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <span className="text-slate-500 dark:text-slate-400">{label}</span>
    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
      {value}
    </span>
  </div>
);

const LegendItem: React.FC<{ swatch: string; label: string }> = ({ swatch, label }) => (
  <div className="flex items-center gap-1.5">
    <span className={`w-3 h-3 rounded-sm shrink-0 ${swatch}`} aria-hidden="true" />
    <span>{label}</span>
  </div>
);
