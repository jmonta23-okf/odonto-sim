/**
 * Visor Diagnòstic Avançat d'Imatges Radiogràfiques (v2.0)
 *
 * Funcionalitats clíniques:
 * - Finestra / Nivell (WL/WW), Gamma, Nitidesa i Auto-ajust (percentils 2%–98%)
 * - Taules de color diagnòstiques (LUT: Grisos, Endodòncia, Càries, Densitat òssia)
 * - Histograma en temps real interactiu amb la banda activa WL/WW
 * - Lupa diagnòstica 2,5× amb lectura de densitat i coordenades en mm
 * - Mesures reals calibrades segons el receptor: distàncies (mm) i angles (°)
 * - Comparativa «Costat a costat» i «Cortina» amb preses anteriors
 * - Mode ampliat tipus negatoscopi digital a pantalla completa (sense sortir de la sessió)
 * - Exportació PNG amb filtres i mesures dibuixades
 */
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import {
  renderRadiographicImage,
  exportAsDataUrl,
  computeAutoWindow,
  getReceptorDimensionsMm,
  RenderOptions,
  DiagnosticLUT,
} from '@/modules/xray-engine/ImageRenderer';
import { DiagnosticZoneCategory, RadiographicError, SimulationMode } from '@/types';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Maximize2,
  Minimize2,
  Sun,
  Contrast,
  Ruler,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
  CircleDashed,
  Moon,
  Wind,
  Crosshair,
  Move,
  Search,
  Sparkles,
  Trash2,
  X,
  Compass,
  Columns2,
  Target,
  Lightbulb,
  ClipboardCheck,
} from 'lucide-react';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { HistogramPanel } from '@/modules/evaluation/HistogramPanel';
import { ComparisonView } from '@/modules/evaluation/ComparisonView';
import { SelfEvaluationCard } from '@/modules/evaluation/SelfEvaluationCard';
import {
  DIAGNOSTIC_PRESETS,
  LUT_OPTIONS,
  DiagnosticMeasurement,
  NormPoint,
  computeDistanceMm,
  computeAngleDeg,
  drawMeasurementsOnCanvas,
  DiagnosticMark,
  DiagnosticGradeResult,
  DIAGNOSTIC_CATEGORIES,
  gradeDiagnosticMarks,
  drawDiagnosticMarksOnCanvas,
} from '@/modules/evaluation/diagnosticUtils';

type ToolMode = 'pan' | 'loupe' | 'distance' | 'angle' | 'diagnose';
type ViewerTab = 'image' | 'compare' | 'analysis' | 'metadata';

export const ImageViewer: React.FC = () => {
  const {
    generatedImage,
    imageHistory,
    setPhase,
    detectedErrors,
    setShowIdealBeam,
    simulationMode,
    selfEvaluations,
    saveSelfEvaluation,
    saveDiagnosticScore,
  } = useSimulationStore();

  const [options, setOptions] = useState<Partial<RenderOptions>>({
    windowLevel: 132,
    windowWidth: 236,
    gamma: 1.0,
    invert: false,
    zoom: 1.0,
    showAnnotations: true,
    showRulers: false,
    sharpen: 0.3,
    lut: 'grayscale',
    hideQualityBadge: false,
  });

  const [activePresetId, setActivePresetId] = useState<string>('standard');
  const [activeTool, setActiveTool] = useState<ToolMode>('pan');
  const [activeTab, setActiveTab] = useState<ViewerTab>('image');
  const [isExpanded, setIsExpanded] = useState(false);

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [measurements, setMeasurements] = useState<DiagnosticMeasurement[]>([]);
  const [pendingPoints, setPendingPoints] = useState<NormPoint[]>([]);
  const [hoverPoint, setHoverPoint] = useState<NormPoint | null>(null);
  const [cursorReadout, setCursorReadout] = useState<{
    xMm: number;
    yMm: number;
    rawValue: number;
    screenX: number;
    screenY: number;
  } | null>(null);

  // Estat d'identificació interactiva i autoavaluació (Bloc 6)
  const [selectedDiagCategory, setSelectedDiagCategory] = useState<DiagnosticZoneCategory>('caries');
  const [diagMarks, setDiagMarks] = useState<DiagnosticMark[]>([]);
  const [diagGrade, setDiagGrade] = useState<DiagnosticGradeResult | null>(null);
  const [showDiagHints, setShowDiagHints] = useState(false);
  const [showOptionalSelfEval, setShowOptionalSelfEval] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  // Reiniciar mesures i marques en carregar una nova imatge
  useEffect(() => {
    setMeasurements([]);
    setPendingPoints([]);
    setPan({ x: 0, y: 0 });
    setDiagMarks([]);
    setDiagGrade(null);
    setShowDiagHints(false);
    setShowOptionalSelfEval(false);
  }, [generatedImage?.id]);

  // Render principal al canvas (inclou mesures vectorials i marques diagnòstiques)
  const renderImage = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !generatedImage) return;
    renderRadiographicImage(canvas, generatedImage, options);
    const ctx = canvas.getContext('2d');
    if (ctx && (measurements.length > 0 || pendingPoints.length > 0)) {
      drawMeasurementsOnCanvas(
        ctx,
        canvas.width,
        canvas.height,
        measurements,
        pendingPoints,
        activeTool,
        hoverPoint,
        generatedImage
      );
    }
    if (
      ctx &&
      (diagMarks.length > 0 || (showDiagHints && (diagGrade?.missedZones.length ?? 0) > 0))
    ) {
      drawDiagnosticMarksOnCanvas(
        ctx,
        canvas.width,
        canvas.height,
        diagGrade ? diagGrade.marks : diagMarks,
        diagGrade?.missedZones ?? [],
        showDiagHints
      );
    }
  }, [generatedImage, options, measurements, pendingPoints, activeTool, hoverPoint, diagMarks, diagGrade, showDiagHints]);

  useEffect(() => {
    if (activeTab === 'image' || isExpanded) {
      renderImage();
    }
  }, [renderImage, activeTab, isExpanded]);

  // Dibuix de la lupa diagnòstica 2.5×
  useEffect(() => {
    if (activeTool !== 'loupe' || !hoverPoint || !loupeCanvasRef.current || !canvasRef.current) {
      return;
    }
    const src = canvasRef.current;
    const dst = loupeCanvasRef.current;
    const ctx = dst.getContext('2d');
    if (!ctx) return;

    const loupeSize = dst.width;
    const zoomFactor = 2.6;
    const sampleW = src.width / zoomFactor;
    const sampleH = src.height / zoomFactor;
    const sx = hoverPoint.x * src.width - sampleW / 2;
    const sy = hoverPoint.y * src.height - sampleH / 2;

    ctx.clearRect(0, 0, loupeSize, loupeSize);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, loupeSize, loupeSize);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, sx, sy, sampleW, sampleH, 0, 0, loupeSize, loupeSize);

    // Reticle central fi
    const mid = loupeSize / 2;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mid - 12, mid);
    ctx.lineTo(mid - 3, mid);
    ctx.moveTo(mid + 3, mid);
    ctx.lineTo(mid + 12, mid);
    ctx.moveTo(mid, mid - 12);
    ctx.lineTo(mid, mid - 3);
    ctx.moveTo(mid, mid + 3);
    ctx.lineTo(mid, mid + 12);
    ctx.stroke();
  }, [activeTool, hoverPoint, options, measurements, diagMarks, diagGrade, showDiagHints]);

  // So de feedback en carregar una nova presa
  const currentImageId = generatedImage?.id;
  const currentAdequacy = generatedImage?.quality.diagnosticAdequacy;
  useEffect(() => {
    if (!currentImageId) return;
    if (currentAdequacy === 'apt') {
      clinicalAudio.play('success');
    } else if (currentAdequacy === 'not_apt') {
      clinicalAudio.play('error-warning');
    }
  }, [currentImageId, currentAdequacy]);

  // Dreceres de teclat quan el visor ampliat està obert
  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsExpanded(false);
        return;
      }
      const lower = e.key.toLowerCase();
      if (lower === 'i') {
        setOptions((prev) => ({ ...prev, invert: !prev.invert }));
      } else if (lower === 'l') {
        setActiveTool((t) => (t === 'loupe' ? 'pan' : 'loupe'));
      } else if (lower === 'r') {
        setActiveTool((t) => (t === 'distance' ? 'pan' : 'distance'));
      } else if (lower === 'a') {
        setOptions((prev) => ({ ...prev, showAnnotations: !prev.showAnnotations }));
      } else if (e.key === '0') {
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  // ============================================
  // HANDLERS
  // ============================================
  const applyPreset = (presetId: string) => {
    const preset = DIAGNOSTIC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setOptions((prev) => ({
      ...prev,
      windowLevel: preset.windowLevel,
      windowWidth: preset.windowWidth,
      gamma: preset.gamma,
      sharpen: preset.sharpen,
      lut: preset.lut,
      invert: preset.invert ?? false,
    }));
    clinicalAudio.play('panel-button');
  };

  const handleAutoWindow = () => {
    if (!generatedImage) return;
    const auto = computeAutoWindow(generatedImage.pixelData);
    setActivePresetId('auto');
    setOptions((prev) => ({
      ...prev,
      windowLevel: auto.windowLevel,
      windowWidth: auto.windowWidth,
    }));
    clinicalAudio.play('panel-button');
  };

  const handleReset = () => {
    setActivePresetId('standard');
    setActiveTool('pan');
    setPendingPoints([]);
    setOptions({
      windowLevel: 132,
      windowWidth: 236,
      gamma: 1.0,
      invert: false,
      zoom: 1.0,
      showAnnotations: true,
      showRulers: false,
      sharpen: 0.3,
      lut: 'grayscale',
      hideQualityBadge: false,
    });
    setPan({ x: 0, y: 0 });
    clinicalAudio.play('panel-button');
  };

  const handleZoomBy = (delta: number) => {
    setOptions((prev) => {
      const nextZoom = Math.max(0.5, Math.min(5.0, Number(((prev.zoom || 1) + delta).toFixed(2))));
      if (nextZoom <= 1) setPan({ x: 0, y: 0 });
      return { ...prev, zoom: nextZoom };
    });
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleZoomBy(e.deltaY < 0 ? 0.2 : -0.2);
  };

  const getNormalizedPoint = (e: React.PointerEvent<HTMLElement>): NormPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    return { x, y };
  };

  const updateReadout = (pt: NormPoint | null, e: React.PointerEvent<HTMLElement>) => {
    if (!pt || !generatedImage || !stageRef.current) {
      setCursorReadout(null);
      return;
    }
    const px = Math.min(generatedImage.width - 1, Math.floor(pt.x * generatedImage.width));
    const py = Math.min(generatedImage.height - 1, Math.floor(pt.y * generatedImage.height));
    const rawValue = generatedImage.pixelData[py * generatedImage.width + px] ?? 0;
    const { widthMm, heightMm } = getReceptorDimensionsMm(generatedImage.metadata.receptor);
    const stageRect = stageRef.current.getBoundingClientRect();
    setCursorReadout({
      xMm: Number((pt.x * widthMm).toFixed(1)),
      yMm: Number((pt.y * heightMm).toFixed(1)),
      rawValue,
      screenX: e.clientX - stageRect.left,
      screenY: e.clientY - stageRect.top,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!generatedImage) return;

    if (activeTool === 'distance') {
      const pt = getNormalizedPoint(e);
      if (!pt) return;
      if (pendingPoints.length === 0) {
        setPendingPoints([pt]);
      } else {
        const a = pendingPoints[0];
        const mm = computeDistanceMm(a, pt, generatedImage);
        if (mm >= 0.3) {
          setMeasurements((prev) => [
            ...prev,
            { id: `d_${Date.now()}`, type: 'distance', a, b: pt, mm },
          ]);
        }
        setPendingPoints([]);
      }
      clinicalAudio.play('panel-button');
      return;
    }

    if (activeTool === 'angle') {
      const pt = getNormalizedPoint(e);
      if (!pt) return;
      if (pendingPoints.length < 2) {
        setPendingPoints((prev) => [...prev, pt]);
      } else {
        const [a, vertex] = pendingPoints;
        const degrees = computeAngleDeg(vertex, a, pt, generatedImage);
        setMeasurements((prev) => [
          ...prev,
          { id: `a_${Date.now()}`, type: 'angle', a, vertex, b: pt, degrees },
        ]);
        setPendingPoints([]);
      }
      clinicalAudio.play('panel-button');
      return;
    }

    if (activeTool === 'diagnose') {
      const pt = getNormalizedPoint(e);
      if (!pt) return;
      const newMark: DiagnosticMark = {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category: selectedDiagCategory,
        x: pt.x,
        y: pt.y,
        status: 'pending',
      };
      setDiagMarks((prev) => [...prev, newMark]);
      setDiagGrade(null);
      setShowDiagHints(false);
      clinicalAudio.play('panel-button');
      return;
    }

    if (activeTool === 'pan' && (options.zoom || 1) > 1) {
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getNormalizedPoint(e);
    setHoverPoint(pt);
    updateReadout(pt, e);

    if (dragRef.current.active) {
      setPan({
        x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerLeave = () => {
    setHoverPoint(null);
    setCursorReadout(null);
  };

  const handleDownload = () => {
    if (!canvasRef.current || !generatedImage) return;
    const dataUrl = exportAsDataUrl(canvasRef.current);
    const link = document.createElement('a');
    link.download = `radiografia_${generatedImage.metadata.tooth}_${generatedImage.id.slice(4, 12)}.png`;
    link.href = dataUrl;
    link.click();
    clinicalAudio.play('success');
  };

  const handleRepeat = () => {
    setIsExpanded(false);
    setPhase('positioning');
    clinicalAudio.play('panel-button');
  };

  const handleCheckMarks = () => {
    if (!generatedImage) return;
    const zones = generatedImage.diagnosticZones ?? [];
    const result = gradeDiagnosticMarks(diagMarks, zones);
    setDiagGrade(result);
    saveDiagnosticScore(generatedImage.id, {
      hits: result.hits,
      misses: result.misses,
      falsePositives: result.falsePositives,
      totalZones: result.totalZones,
      accuracy: result.accuracy,
    });
    clinicalAudio.play(result.accuracy >= 70 ? 'success' : 'error-warning');
  };

  const handleConfirmNormal = () => {
    if (!generatedImage) return;
    const zones = generatedImage.diagnosticZones ?? [];
    const base = gradeDiagnosticMarks([], zones);
    const result: DiagnosticGradeResult = {
      ...base,
      normalConfirmed: zones.length === 0,
      accuracy: zones.length === 0 ? 100 : 0,
    };
    setDiagMarks([]);
    setDiagGrade(result);
    saveDiagnosticScore(generatedImage.id, {
      hits: result.hits,
      misses: result.misses,
      falsePositives: result.falsePositives,
      totalZones: result.totalZones,
      accuracy: result.accuracy,
      normalConfirmed: result.normalConfirmed,
    });
    clinicalAudio.play(zones.length === 0 ? 'success' : 'error-warning');
  };

  const handleSelfEvalSubmit = (verdict: 'apt' | 'limited' | 'not_apt', reason?: string) => {
    if (!generatedImage) return;
    const correct = verdict === generatedImage.quality.diagnosticAdequacy;
    saveSelfEvaluation(generatedImage.id, verdict, correct, reason);
    clinicalAudio.play(correct ? 'success' : 'error-warning');
  };

  const handleFinish = () => {
    setIsExpanded(false);
    setPhase('debriefing');
    clinicalAudio.play('panel-button');
  };

  if (!generatedImage) {
    return (
      <div className="diegetic-panel p-6 text-center">
        <div className="animate-spin w-8 h-8 border-2 border-clinical-blue border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-slate-400">Generant imatge radiogràfica...</p>
      </div>
    );
  }

  const quality = generatedImage.quality;
  const scoreColor =
    quality.overallScore >= 80
      ? 'text-emerald-400'
      : quality.overallScore >= 50
        ? 'text-amber-400'
        : 'text-red-400';

  const adequacyIcon =
    quality.diagnosticAdequacy === 'apt' ? (
      <CheckCircle2 className="w-5 h-5 text-emerald-400" aria-hidden="true" />
    ) : quality.diagnosticAdequacy === 'limited' ? (
      <AlertTriangle className="w-5 h-5 text-amber-400" aria-hidden="true" />
    ) : (
      <XCircle className="w-5 h-5 text-red-400" aria-hidden="true" />
    );

  const adequacyLabel =
    quality.diagnosticAdequacy === 'apt'
      ? 'APTE per al diagnòstic'
      : quality.diagnosticAdequacy === 'limited'
        ? 'LIMITAT - Considerar repetir'
        : 'NO APTE - Cal repetir la presa';

  const isExamMode = simulationMode === SimulationMode.Exam;
  const currentSelfEval = selfEvaluations[generatedImage.id];
  const isFeedbackLocked = isExamMode && !currentSelfEval;

  const stageCursor =
    activeTool === 'loupe'
      ? 'cursor-none'
      : activeTool === 'distance' || activeTool === 'angle' || activeTool === 'diagnose'
        ? 'cursor-crosshair'
        : (options.zoom || 1) > 1
          ? 'cursor-grab active:cursor-grabbing'
          : 'cursor-default';

  const receptorMm = getReceptorDimensionsMm(generatedImage.metadata.receptor);
  const previousCount = Math.max(0, imageHistory.length - 1);
  const realZonesCount = generatedImage.diagnosticZones?.length ?? 0;

  const toolButtons: Array<{ id: ToolMode; label: string; icon: React.ComponentType<{ className?: string }>; tip: string }> = [
    { id: 'pan', label: 'Moure', icon: Move, tip: 'Zoom amb roda i desplaçament' },
    { id: 'loupe', label: 'Lupa', icon: Search, tip: 'Lupa diagnòstica 2,6× (tecla L)' },
    { id: 'distance', label: 'Regle', icon: Ruler, tip: 'Mesurar distàncies en mm (tecla R)' },
    { id: 'angle', label: 'Angle', icon: Compass, tip: 'Mesurar angle en 3 punts (graus)' },
    { id: 'diagnose', label: 'Marcar', icon: Target, tip: 'Identificar patologies i restauracions' },
  ];

  // Secció del canvas interactiu (reutilitzada en mode compacte i ampliat)
  const renderStage = (expanded: boolean) => (
    <div
      ref={stageRef}
      onWheel={handleWheelZoom}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onDoubleClick={() => {
        if (activeTool === 'pan') {
          if ((options.zoom || 1) > 1) {
            setOptions((p) => ({ ...p, zoom: 1.0 }));
            setPan({ x: 0, y: 0 });
          } else {
            setOptions((p) => ({ ...p, zoom: 2.0 }));
          }
        }
      }}
      className={`relative bg-[#03060C] rounded-lg border border-slate-800 overflow-hidden flex items-center justify-center select-none ${stageCursor} ${
        expanded ? 'flex-1 min-h-[420px] h-full' : 'min-h-[260px]'
      }`}
    >
      <canvas
        ref={canvasRef}
        className={`object-contain pointer-events-none ${
          expanded ? 'max-w-[92%] max-h-[82vh] h-[72vh] w-auto' : 'max-w-full max-h-[260px]'
        }`}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${options.zoom ?? 1})`,
          imageRendering: 'pixelated',
        }}
      />

      {/* Lupa diagnòstica flotant */}
      {activeTool === 'loupe' && hoverPoint && cursorReadout && (
        <div
          className="absolute pointer-events-none rounded-full border-2 border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.45)] overflow-hidden"
          style={{
            width: expanded ? 156 : 112,
            height: expanded ? 156 : 112,
            left: cursorReadout.screenX - (expanded ? 78 : 56),
            top: cursorReadout.screenY - (expanded ? 78 : 56),
          }}
        >
          <canvas
            ref={loupeCanvasRef}
            width={expanded ? 156 : 112}
            height={expanded ? 156 : 112}
            className="block"
          />
        </div>
      )}

      {/* Puntuació */}
      <div className="absolute top-2 right-2 bg-black/80 border border-slate-700/80 px-2 py-1 rounded text-[11px] font-mono font-bold tabular-nums pointer-events-none">
        {isFeedbackLocked ? (
          <span className="text-sky-300">Autoavaluar</span>
        ) : (
          <span className={scoreColor}>{quality.overallScore}%</span>
        )}
      </div>

      {/* Ajuda contextual de l'eina activa */}
      {(activeTool === 'distance' || activeTool === 'angle' || activeTool === 'diagnose') && (
        <div className="absolute top-2 left-2 bg-slate-900/90 border border-sky-500/40 px-2 py-1 rounded text-[10px] text-sky-200 pointer-events-none">
          {activeTool === 'diagnose'
            ? `Clica per marcar: ${DIAGNOSTIC_CATEGORIES.find((c) => c.id === selectedDiagCategory)?.label ?? ''}`
            : activeTool === 'distance'
              ? pendingPoints.length === 0
                ? 'Clica el punt inicial (mm)'
                : 'Clica el punt final'
              : pendingPoints.length === 0
                ? 'Clica el 1r extrem'
                : pendingPoints.length === 1
                  ? 'Clica el vèrtex'
                  : 'Clica el 2n extrem'}
        </div>
      )}

      {/* Lectura de píxel i posició */}
      {cursorReadout && (
        <div className="absolute bottom-2 left-2 bg-black/80 border border-slate-700/70 px-2 py-0.5 rounded text-[10px] font-mono text-slate-300 tabular-nums pointer-events-none">
          {cursorReadout.xMm.toFixed(1)}, {cursorReadout.yMm.toFixed(1)} mm · D:{cursorReadout.rawValue}
        </div>
      )}

      {/* Indicador de mida física */}
      <div className="absolute bottom-2 right-2 bg-black/75 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-400 tabular-nums pointer-events-none">
        {receptorMm.widthMm}×{receptorMm.heightMm} mm · {Math.round((options.zoom ?? 1) * 100)}%
      </div>
    </div>
  );

  // Controls comuns (presets, eines, LUT, sliders, histograma, mesures)
  const renderControls = () => (
    <div className="space-y-3">
      {/* Barra d'eines d'interacció */}
      <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
        {toolButtons.map(({ id, label, icon: Icon, tip }) => {
          const active = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              title={tip}
              aria-pressed={active}
              onClick={() => {
                setActiveTool(id);
                setPendingPoints([]);
                clinicalAudio.play('panel-button');
              }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-md text-[9.5px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2E5F7A] text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Panell de marcatge diagnòstic interactiu (Bloc 6) */}
      {(activeTool === 'diagnose' || diagMarks.length > 0 || diagGrade) && (
        <div className="rounded-lg bg-slate-900/90 border border-slate-700/80 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-1">
              <Target className="w-3 h-3 text-sky-400" aria-hidden="true" />
              Identificació diagnòstica
            </span>
            {diagMarks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDiagMarks([]);
                  setDiagGrade(null);
                  setShowDiagHints(false);
                }}
                className="inline-flex items-center gap-1 text-[10px] text-red-300 hover:text-red-200 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>Netejar</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 gap-1">
            {DIAGNOSTIC_CATEGORIES.map((cat) => {
              const selected = selectedDiagCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedDiagCategory(cat.id);
                    setActiveTool('diagnose');
                  }}
                  title={cat.label}
                  className={`px-1 py-1.5 rounded-md border text-[10px] font-medium transition-colors flex flex-col items-center gap-1 cursor-pointer ${
                    selected
                      ? 'bg-slate-800 border-sky-400 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{cat.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {diagMarks.length > 0 && (
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {(diagGrade ? diagGrade.marks : diagMarks).map((m, idx) => {
                const cat = DIAGNOSTIC_CATEGORIES.find((c) => c.id === m.category);
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between text-[10.5px] bg-slate-800/70 rounded px-2 py-1"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            m.status === 'hit'
                              ? '#10B981'
                              : m.status === 'false_positive'
                                ? '#EF4444'
                                : cat?.color ?? '#38BDF8',
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-slate-200 truncate">
                        #{idx + 1} {cat?.shortLabel}
                        {m.matchedZoneLabel ? ` · ${m.matchedZoneLabel}` : ''}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDiagMarks((prev) => prev.filter((item) => item.id !== m.id));
                        setDiagGrade(null);
                        setShowDiagHints(false);
                      }}
                      aria-label="Eliminar marca"
                      className="text-slate-500 hover:text-slate-200 ml-1 shrink-0 cursor-pointer"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={diagMarks.length === 0}
              onClick={handleCheckMarks}
              className={`py-1.5 px-2 rounded-md text-[10.5px] font-semibold transition-colors ${
                diagMarks.length > 0
                  ? 'bg-[#2E5F7A] hover:bg-[#3A7495] text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              Comprovar marques
            </button>
            <button
              type="button"
              onClick={handleConfirmNormal}
              className="py-1.5 px-2 rounded-md text-[10.5px] font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              Placa normal
            </button>
          </div>

          {diagGrade && (
            <div
              className={`rounded-md border p-2 text-[10.5px] space-y-1.5 ${
                diagGrade.accuracy >= 80
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                  : diagGrade.accuracy >= 45
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-100'
                    : 'bg-red-500/10 border-red-500/40 text-red-200'
              }`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span>
                  {diagGrade.normalConfirmed
                    ? 'Correcte: sense troballes'
                    : `Precisió: ${diagGrade.accuracy}%`}
                </span>
                <span className="font-mono tabular-nums text-[10px]">
                  {diagGrade.hits}/{diagGrade.totalZones}
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Encerts: {diagGrade.hits} · No trobades: {diagGrade.misses} · Falsos positius:{' '}
                {diagGrade.falsePositives}
              </p>
              {diagGrade.missedZones.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowDiagHints((v) => !v)}
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  <Lightbulb className="w-3 h-3" aria-hidden="true" />
                  <span>{showDiagHints ? 'Amagar pistes' : 'Mostrar pistes'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Zoom i accions ràpides */}
      <div className="flex items-center gap-1 flex-wrap">
        <button
          type="button"
          onClick={() => handleZoomBy(-0.25)}
          aria-label="Reduir zoom"
          className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded transition-colors cursor-pointer"
          title="Reduir zoom"
        >
          <ZoomOut className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        </button>
        <span className="text-[11px] font-mono text-slate-300 w-10 text-center tabular-nums">
          {Math.round((options.zoom || 1) * 100)}%
        </span>
        <button
          type="button"
          onClick={() => handleZoomBy(0.25)}
          aria-label="Ampliar zoom"
          className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded transition-colors cursor-pointer"
          title="Ampliar zoom"
        >
          <ZoomIn className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleAutoWindow}
          title="Auto-ajust de contrast (percentils 2%–98%)"
          className={`inline-flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-medium transition-colors ml-auto cursor-pointer ${
            activePresetId === 'auto'
              ? 'bg-sky-600 text-white'
              : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
          }`}
        >
          <Sparkles className="w-3 h-3" aria-hidden="true" />
          <span>Auto</span>
        </button>

        <button
          type="button"
          onClick={() => setOptions((p) => ({ ...p, showAnnotations: !p.showAnnotations }))}
          aria-label="Anotacions d'errors"
          aria-pressed={Boolean(options.showAnnotations)}
          title="Anotacions d'errors (tecla A)"
          className={`p-1.5 rounded transition-colors cursor-pointer ${
            options.showAnnotations ? 'bg-[#2E5F7A]' : 'bg-slate-700 hover:bg-slate-600'
          }`}
        >
          {options.showAnnotations ? (
            <Eye className="w-3.5 h-3.5 text-white" aria-hidden="true" />
          ) : (
            <EyeOff className="w-3.5 h-3.5 text-white" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setOptions((p) => ({ ...p, invert: !p.invert }))}
          aria-label="Invertir negatiu/positiu"
          aria-pressed={Boolean(options.invert)}
          title="Invertir negatiu/positiu (tecla I)"
          className={`p-1.5 rounded transition-colors cursor-pointer ${
            options.invert ? 'bg-[#2E5F7A]' : 'bg-slate-700 hover:bg-slate-600'
          }`}
        >
          <Sun className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setOptions((p) => ({ ...p, showRulers: !p.showRulers }))}
          aria-label="Mostrar regles en mil·límetres"
          aria-pressed={Boolean(options.showRulers)}
          title="Graella i regles en mm"
          className={`p-1.5 rounded transition-colors cursor-pointer ${
            options.showRulers ? 'bg-[#2E5F7A]' : 'bg-slate-700 hover:bg-slate-600'
          }`}
        >
          <Ruler className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Restablir imatge"
          title="Restablir (tecla 0)"
          className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        </button>
      </div>

      {/* Presets diagnòstics */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block">
          Presets clínics
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {DIAGNOSTIC_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              title={preset.description}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium text-left transition-colors border cursor-pointer ${
                activePresetId === preset.id
                  ? 'bg-[#2E5F7A]/35 border-sky-500/60 text-sky-200'
                  : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Paletes diagnòstiques (LUT) */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block">
          Paleta de densitat (LUT)
        </span>
        <div className="grid grid-cols-4 gap-1">
          {LUT_OPTIONS.map((lutOpt) => {
            const active = (options.lut ?? 'grayscale') === lutOpt.id;
            return (
              <button
                key={lutOpt.id}
                type="button"
                onClick={() => {
                  setOptions((p) => ({ ...p, lut: lutOpt.id as DiagnosticLUT }));
                  setActivePresetId('custom');
                }}
                className={`p-1 rounded-md border text-[9.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-sky-400 bg-slate-800 text-sky-200'
                    : 'border-slate-700/70 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className="block h-2 rounded-sm mb-1"
                  style={{ background: lutOpt.swatch }}
                  aria-hidden="true"
                />
                <span className="block truncate">{lutOpt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders WL / WW / Gamma / Nitidesa */}
      <div className="space-y-2 rounded-lg bg-slate-800/40 border border-slate-700/60 p-2.5">
        <SliderRow
          id="viewer-window-level"
          label="Nivell"
          min={0}
          max={255}
          step={1}
          value={options.windowLevel ?? 132}
          display={String(options.windowLevel ?? 132)}
          onChange={(v) => {
            setActivePresetId('custom');
            setOptions((p) => ({ ...p, windowLevel: v }));
          }}
        />
        <SliderRow
          id="viewer-window-width"
          label="Amplada"
          min={10}
          max={255}
          step={1}
          value={options.windowWidth ?? 236}
          display={String(options.windowWidth ?? 236)}
          onChange={(v) => {
            setActivePresetId('custom');
            setOptions((p) => ({ ...p, windowWidth: v }));
          }}
        />
        <SliderRow
          id="viewer-gamma"
          label="Gamma"
          min={0.5}
          max={2.2}
          step={0.05}
          value={options.gamma ?? 1.0}
          display={(options.gamma ?? 1.0).toFixed(2)}
          onChange={(v) => {
            setActivePresetId('custom');
            setOptions((p) => ({ ...p, gamma: v }));
          }}
        />
        <SliderRow
          id="viewer-sharpen"
          label="Nitidesa"
          min={0}
          max={1}
          step={0.05}
          value={options.sharpen ?? 0.3}
          display={`${Math.round((options.sharpen ?? 0.3) * 100)}%`}
          onChange={(v) => {
            setActivePresetId('custom');
            setOptions((p) => ({ ...p, sharpen: v }));
          }}
        />
      </div>

      {/* Histograma interactiu */}
      <HistogramPanel
        pixelData={generatedImage.pixelData}
        windowLevel={options.windowLevel ?? 132}
        windowWidth={options.windowWidth ?? 236}
        onChangeWindowLevel={(wl) => {
          setActivePresetId('custom');
          setOptions((p) => ({ ...p, windowLevel: wl }));
        }}
      />

      {/* Llista de mesures guardades */}
      {measurements.length > 0 && (
        <div className="rounded-lg bg-slate-900/80 border border-slate-700/80 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wide">
              Mesures ({measurements.length})
            </span>
            <button
              type="button"
              onClick={() => setMeasurements([])}
              className="inline-flex items-center gap-1 text-[10px] text-red-300 hover:text-red-200 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              <span>Netejar</span>
            </button>
          </div>
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {measurements.map((m, idx) => (
              <div
                key={m.id}
                className="flex items-center justify-between text-[11px] bg-slate-800/70 rounded px-2 py-1"
              >
                <span className="text-slate-300 flex items-center gap-1.5">
                  {m.type === 'distance' ? (
                    <Ruler className="w-3 h-3 text-sky-400" aria-hidden="true" />
                  ) : (
                    <Compass className="w-3 h-3 text-amber-400" aria-hidden="true" />
                  )}
                  <span className="font-mono tabular-nums">
                    #{idx + 1} · {m.type === 'distance' ? `${m.mm.toFixed(1)} mm` : `${m.degrees.toFixed(1)}°`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setMeasurements((prev) => prev.filter((item) => item.id !== m.id))}
                  aria-label="Eliminar mesura"
                  className="text-slate-500 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // ============================================
  // RENDER MODE AMPLIAT (NEGATOSCOPI DIGITAL)
  // ============================================
  const expandedModal = isExpanded ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Visor diagnòstic ampliat"
      className="fixed inset-0 z-50 bg-[#050911] flex flex-col text-slate-100"
    >
      {/* Capçalera */}
      <div className="h-14 px-4 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {isFeedbackLocked ? (
            <ClipboardCheck className="w-5 h-5 text-sky-400" aria-hidden="true" />
          ) : (
            adequacyIcon
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate">
              Visor diagnòstic ampliat · Dent {generatedImage.metadata.tooth}
            </h2>
            <p className={`text-xs ${isFeedbackLocked ? 'text-sky-300' : scoreColor}`}>
              {isFeedbackLocked ? 'Autoavaluació pendent (Mode Examen)' : adequacyLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {previousCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab((t) => (t === 'compare' ? 'image' : 'compare'))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                activeTab === 'compare'
                  ? 'bg-[#2E5F7A] border-sky-500/60 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Comparar ({imageHistory.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar PNG</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(false)}
            aria-label="Tancar visor ampliat"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tancar (Esc)</span>
          </button>
        </div>
      </div>

      {/* Cos */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 p-4 flex flex-col min-w-0 min-h-0">
          {activeTab === 'compare' ? (
            <div className="flex-1 overflow-y-auto">
              <ComparisonView
                currentImage={generatedImage}
                history={imageHistory}
                renderOptions={options}
              />
            </div>
          ) : (
            renderStage(true)
          )}
        </div>
        <aside className="w-full lg:w-[320px] border-t lg:border-t-0 lg:border-l border-slate-800 p-4 overflow-y-auto shrink-0 bg-[#0B111E]">
          {renderControls()}
          <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
            <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
              Criteris de qualitat
            </h4>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <QualityIndicator label="Àpexs" value={quality.apexVisibility} />
              <QualityIndicator label="Corones" value={quality.crownVisibility} />
              <QualityIndicator label="Interprox." value={quality.interproximalClarity} />
              <QualityIndicator label="Contrast" value={quality.contrastAdequacy} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  ) : null;

  // ============================================
  // RENDER MODE COMPACTE (PANELL ESQUERRE)
  // ============================================
  return (
    <>
      <div className="diegetic-panel flex flex-col h-full overflow-hidden">
        {/* Capçalera */}
        <div className="flex items-center justify-between px-3.5 py-3 border-b border-slate-700">
          <div className="flex items-center gap-2 min-w-0">
            {isFeedbackLocked ? (
              <ClipboardCheck className="w-5 h-5 text-sky-400" aria-hidden="true" />
            ) : (
              adequacyIcon
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white truncate">Visor diagnòstic</h3>
              <p className={`text-xs truncate ${isFeedbackLocked ? 'text-sky-300' : scoreColor}`}>
                {isFeedbackLocked ? 'Pendent d\'autoavaluació' : adequacyLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              aria-label="Obrir visor diagnòstic ampliat"
              title="Ampliar visor (negatoscopi digital)"
              className="p-1.5 hover:bg-slate-700 rounded transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4 text-sky-300" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Descarregar radiografia en PNG"
              title="Descarregar PNG"
              className="p-1.5 hover:bg-slate-700 rounded transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-slate-300" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Pestanyes */}
        <div role="tablist" aria-label="Vistes del visor radiogràfic" className="flex border-b border-slate-700">
          {(
            [
              { id: 'image', label: 'Imatge' },
              { id: 'compare', label: previousCount > 0 ? `Comparar (${imageHistory.length})` : 'Comparar' },
              { id: 'analysis', label: isFeedbackLocked ? 'Anàlisi' : `Anàlisi (${detectedErrors.length})` },
              { id: 'metadata', label: 'Dades' },
            ] as Array<{ id: ViewerTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 px-1.5 py-2 text-[11px] font-medium transition-colors tabular-nums cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-sky-300 border-b-2 border-[#2E5F7A] bg-slate-800/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Contingut */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {activeTab === 'image' && !isExpanded && (
            <>
              {renderStage(false)}
              {renderControls()}
              <div className="bg-slate-800/50 rounded-lg p-3 space-y-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-1">
                  <Info className="w-3 h-3" aria-hidden="true" />
                  Qualitat Diagnòstica
                </h4>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  <QualityIndicator label="Àpexs" value={quality.apexVisibility} />
                  <QualityIndicator label="Corones" value={quality.crownVisibility} />
                  <QualityIndicator label="Interprox." value={quality.interproximalClarity} />
                  <QualityIndicator label="Contrast" value={quality.contrastAdequacy} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'compare' && (
            <ComparisonView
              currentImage={generatedImage}
              history={imageHistory}
              renderOptions={options}
              compact
            />
          )}

          {activeTab === 'analysis' && (
            <div className="space-y-3">
              {isFeedbackLocked ? (
                <SelfEvaluationCard
                  image={generatedImage}
                  required
                  onSubmit={handleSelfEvalSubmit}
                />
              ) : (
                <>
                  {currentSelfEval ? (
                    <SelfEvaluationCard
                      image={generatedImage}
                      required={isExamMode}
                      existing={currentSelfEval}
                      onSubmit={handleSelfEvalSubmit}
                    />
                  ) : showOptionalSelfEval ? (
                    <SelfEvaluationCard
                      image={generatedImage}
                      required={false}
                      onSubmit={handleSelfEvalSubmit}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowOptionalSelfEval(true)}
                      className="w-full py-2 px-3 bg-slate-800/80 hover:bg-slate-800 text-sky-300 text-xs font-medium rounded-lg border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Fer autoavaluació de qualitat (opcional)
                    </button>
                  )}

                  {generatedImage.motionBlurApplied && (
                    <div className="rounded-lg bg-amber-500/10 border border-amber-500/40 p-2.5 text-[11px] text-amber-100 flex items-start gap-2">
                      <Wind className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Artefacte de moviment aplicat</p>
                        <p className="text-amber-200/80 mt-0.5">
                          El confort del pacient era baix durant el tret i ha generat borrositat direccional.
                        </p>
                      </div>
                    </div>
                  )}

                  {detectedErrors.length === 0 ? (
                    <div className="text-center py-6">
                      <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-2" aria-hidden="true" />
                      <p className="text-sm text-emerald-400 font-semibold">Sense errors detectats</p>
                      <p className="text-xs text-slate-400 mt-1">
                        La imatge compleix els criteris de qualitat diagnòstica
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-400 mb-2">
                        {detectedErrors.length} error(s) detectat(s):
                      </p>
                      {detectedErrors.map((error, i) => (
                        <ErrorCard key={`${error}-${i}`} error={error} />
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowIdealBeam(true);
                      setPhase('positioning');
                    }}
                    className="w-full py-2 px-3 bg-[#2E5F7A]/25 hover:bg-[#2E5F7A]/40 text-sky-300 text-xs font-medium rounded-lg transition-colors border border-[#2E5F7A]/50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                    Veure el Feix Ideal en 3D (Mode Anàlisi)
                  </button>
                </>
              )}
            </div>
          )}

          {activeTab === 'metadata' && (
            <div className="space-y-3 text-xs">
              <MetadataRow label="ID" value={generatedImage.id.slice(0, 16) + '...'} />
              <MetadataRow label="Tècnica" value={generatedImage.metadata.technique} />
              <MetadataRow label="Dent" value={generatedImage.metadata.tooth} />
              <MetadataRow label="Quadrant" value={String(generatedImage.metadata.quadrant)} />
              <MetadataRow
                label="Receptor"
                value={`Mida ${generatedImage.metadata.receptor} (${receptorMm.widthMm}×${receptorMm.heightMm} mm)`}
              />
              <div className="border-t border-slate-700 pt-2">
                <MetadataRow label="kV" value={String(generatedImage.metadata.exposure.kV)} />
                <MetadataRow label="mA" value={String(generatedImage.metadata.exposure.mA)} />
                <MetadataRow label="Temps" value={`${generatedImage.metadata.exposure.time}s`} />
                <MetadataRow
                  label="Dosi calc."
                  value={`${generatedImage.metadata.exposure.calculatedDose.toFixed(3)} mGy`}
                />
              </div>
              <div className="border-t border-slate-700 pt-2">
                <MetadataRow label="Ang. Vertical" value={`${generatedImage.metadata.angulation.vertical}°`} />
                <MetadataRow label="Ang. Horitzontal" value={`${generatedImage.metadata.angulation.horizontal}°`} />
              </div>
              <div className="border-t border-slate-700 pt-2">
                <MetadataRow
                  label="Pèrdua òssia"
                  value={`${(generatedImage.boneLossMm ?? 0).toFixed(1)} mm`}
                />
                <MetadataRow
                  label="Moviment"
                  value={generatedImage.motionBlurApplied ? 'Sí (borrositat)' : 'No'}
                />
                <MetadataRow label="Troballes reals" value={String(realZonesCount)} />
              </div>
              <div className="border-t border-slate-700 pt-2">
                <MetadataRow label="Resolució" value={`${generatedImage.width}×${generatedImage.height} px`} />
                <MetadataRow label="Hora" value={generatedImage.timestamp.toLocaleTimeString('ca')} />
                <MetadataRow label="Preses sessió" value={String(imageHistory.length)} />
              </div>
            </div>
          )}
        </div>

        {/* Accions finals */}
        <div className="p-3 border-t border-slate-700 flex gap-2">
          <button
            type="button"
            onClick={handleRepeat}
            className="flex-1 py-2 px-3 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Repetir
          </button>
          <button
            type="button"
            onClick={handleFinish}
            className={`flex-1 py-2 px-3 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
              quality.diagnosticAdequacy === 'apt'
                ? 'bg-[#0F766E] hover:bg-teal-700'
                : 'bg-[#2E5F7A] hover:bg-[#234A60]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Finalitzar
          </button>
        </div>
      </div>

      {expandedModal}
    </>
  );
};

// ============================================
// SUBCOMPONENTS
// ============================================

const SliderRow: React.FC<{
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  onChange: (value: number) => void;
}> = ({ id, label, min, max, step, value, display, onChange }) => (
  <div className="flex items-center gap-2">
    <Contrast className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
    <label htmlFor={id} className="text-[11px] text-slate-400 w-14 shrink-0">
      {label}
    </label>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="flex-1 h-1 bg-slate-600 rounded-full appearance-none cursor-pointer accent-[#2E5F7A]"
    />
    <span className="text-[11px] font-mono text-slate-300 w-10 text-right tabular-nums">
      {display}
    </span>
  </div>
);

const QualityIndicator: React.FC<{ label: string; value: boolean }> = ({ label, value }) => (
  <div className="flex items-center justify-between bg-slate-700/50 px-2 py-1 rounded">
    <span className="text-slate-400">{label}</span>
    {value ? (
      <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
    ) : (
      <XCircle className="w-3 h-3 text-red-400" aria-hidden="true" />
    )}
  </div>
);

const ErrorCard: React.FC<{ error: RadiographicError }> = ({ error }) => {
  const errorInfo: Record<
    RadiographicError,
    {
      title: string;
      cause: string;
      fix: string;
      severity: 'high' | 'medium' | 'low';
      icon: React.ComponentType<{ className?: string }>;
    }
  > = {
    [RadiographicError.Elongation]: {
      title: 'Elongació',
      cause: 'Angulació vertical insuficient respecte a la bisectriu',
      fix: "Augmentar l'angulació vertical (+5° a +10°)",
      severity: 'medium',
      icon: ArrowUp,
    },
    [RadiographicError.Foreshortening]: {
      title: 'Escurçament',
      cause: 'Angulació vertical excessiva respecte a la bisectriu',
      fix: "Disminuir l'angulació vertical (-5° a -10°)",
      severity: 'medium',
      icon: ArrowDown,
    },
    [RadiographicError.Overlapping]: {
      title: 'Superposició de contactes',
      cause: "L'angulació horitzontal no és tangent als espais interproximals",
      fix: "Ajustar l'angulació horitzontal per passar tangent als contactes",
      severity: 'medium',
      icon: ArrowLeftRight,
    },
    [RadiographicError.ConeCut]: {
      title: 'Tall de con (Cone Cut)',
      cause: 'El feix de raigs no cobreix tot el sensor',
      fix: 'Centrar el con respecte al receptor (ajustar X/Y)',
      severity: 'high',
      icon: CircleDashed,
    },
    [RadiographicError.Underexposure]: {
      title: 'Subexposició',
      cause: 'kV/mA/temps insuficients per a la densitat del teixit',
      fix: "Augmentar els paràmetres d'exposició",
      severity: 'high',
      icon: Moon,
    },
    [RadiographicError.Overexposure]: {
      title: 'Sobreexposició',
      cause: 'kV/mA/temps excessius, pèrdua de contrast',
      fix: "Disminuir els paràmetres d'exposició",
      severity: 'medium',
      icon: Sun,
    },
    [RadiographicError.Motion]: {
      title: 'Artefacte de moviment',
      cause: "El pacient s'ha mogut durant l'exposició",
      fix: 'Assegurar la immobilitat del pacient',
      severity: 'high',
      icon: Wind,
    },
  };

  const info = errorInfo[error];
  const Icon = info.icon;
  const severityColor =
    info.severity === 'high'
      ? 'border-red-500/50 bg-red-500/5'
      : info.severity === 'medium'
        ? 'border-yellow-500/50 bg-yellow-500/5'
        : 'border-sky-500/50 bg-sky-500/5';

  return (
    <div className={`border rounded-lg p-3 ${severityColor}`}>
      <h5 className="text-xs font-semibold text-white mb-1 flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5 shrink-0 text-slate-300" aria-hidden="true" />
        <span>{info.title}</span>
      </h5>
      <p className="text-xs text-slate-400 mb-1">
        <span className="text-slate-500">Causa:</span> {info.cause}
      </p>
      <p className="text-xs text-sky-300">
        <span className="text-slate-500">Solució:</span> {info.fix}
      </p>
    </div>
  );
};

const MetadataRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex justify-between py-0.5">
    <span className="text-slate-500">{label}</span>
    <span className="text-slate-300 font-mono tabular-nums">{value}</span>
  </div>
);
