/**
 * Visualitzador d'Imatges Radiogràfiques amb Canvas 2D
 * 
 * Mostra la imatge generada pel motor de ray tracing amb controls
 * professionals de finestra/nivell, zoom, i anotacions d'errors.
 * 
 * Funcionalitats:
 * - Renderitzat en temps real del pixelData
 * - Controls de contrast (Window Level / Window Width)
 * - Zoom i pan
 * - Superposició d'errors detectats
 * - Exportació PNG
 * - Mesures sobre la imatge
 */
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { renderRadiographicImage, exportAsDataUrl, RenderOptions } from '@/modules/xray-engine/ImageRenderer';
import { RadiographicError } from '@/types';
import {
  ZoomIn, ZoomOut, RotateCcw, Download, Maximize2,
  Sun, Contrast, Ruler, AlertTriangle, CheckCircle2, XCircle,
  Info
} from 'lucide-react';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';

export const ImageViewer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { generatedImage, setPhase, detectedErrors, setShowIdealBeam } = useSimulationStore();
  
  const [options, setOptions] = useState<Partial<RenderOptions>>({
    // Finestra inicial calibrada per a la síntesi Beer-Lambert (negres, grisos i blancs nítids)
    windowLevel: 132,
    windowWidth: 236,
    invert: false,
    zoom: 1.0,
    showAnnotations: true,
    showRulers: false,
    sharpen: 0.3,
  });
  
  const [, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState<'image' | 'analysis' | 'metadata'>('image');
  
  // ============================================
  // RENDERITZAR IMATGE AL CANVAS
  // ============================================
  const renderImage = useCallback(() => {
    if (!canvasRef.current || !generatedImage) return;
    renderRadiographicImage(canvasRef.current, generatedImage, options);
  }, [generatedImage, options]);
  
  useEffect(() => {
    renderImage();
  }, [renderImage]);
  
  // So de feedback quan es carrega la imatge
  useEffect(() => {
    if (generatedImage) {
      if (generatedImage.quality.diagnosticAdequacy === 'apt') {
        clinicalAudio.play('success');
      } else if (generatedImage.quality.diagnosticAdequacy === 'not_apt') {
        clinicalAudio.play('error-warning');
      }
    }
  }, [generatedImage]);
  
  // ============================================
  // HANDLERS
  // ============================================
  const handleZoomIn = () => {
    setOptions((prev) => ({ ...prev, zoom: Math.min(4.0, (prev.zoom || 1.0) + 0.25) }));
    clinicalAudio.play('panel-button');
  };
  
  const handleZoomOut = () => {
    setOptions((prev) => ({ ...prev, zoom: Math.max(0.5, (prev.zoom || 1.0) - 0.25) }));
    clinicalAudio.play('panel-button');
  };
  
  const handleReset = () => {
    setOptions({
      windowLevel: 132,
      windowWidth: 236,
      invert: false,
      zoom: 1.0,
      showAnnotations: true,
      showRulers: false,
      sharpen: 0.3,
    });
    clinicalAudio.play('panel-button');
  };
  
  const handleToggleInvert = () => {
    setOptions((prev) => ({ ...prev, invert: !prev.invert }));
    clinicalAudio.play('panel-button');
  };
  
  const handleToggleRulers = () => {
    setOptions((prev) => ({ ...prev, showRulers: !prev.showRulers }));
    clinicalAudio.play('panel-button');
  };
  
  const handleWindowLevel = (e: React.ChangeEvent<HTMLInputElement>) => {
    setOptions((prev) => ({ ...prev, windowLevel: parseInt(e.target.value) }));
  };
  
  const handleWindowWidth = (e: React.ChangeEvent<HTMLInputElement>) => {
    setOptions((prev) => ({ ...prev, windowWidth: parseInt(e.target.value) }));
  };
  
  const handleDownload = () => {
    if (!canvasRef.current) return;
    const dataUrl = exportAsDataUrl(canvasRef.current);
    const link = document.createElement('a');
    link.download = `radiografia_${generatedImage?.id || 'img'}.png`;
    link.href = dataUrl;
    link.click();
    clinicalAudio.play('success');
  };
  
  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };
  
  const handleRepeat = () => {
    setPhase('positioning');
    clinicalAudio.play('panel-button');
  };
  
  const handleFinish = () => {
    setPhase('debriefing');
    clinicalAudio.play('panel-button');
  };
  
  // ============================================
  // RENDER
  // ============================================
  if (!generatedImage) {
    return (
      <div className="diegetic-panel p-6 text-center">
        <div className="animate-spin w-8 h-8 border-2 border-clinical-blue border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-slate-400">Generant imatge radiogràfica...</p>
      </div>
    );
  }
  
  const quality = generatedImage.quality;
  const scoreColor = quality.overallScore >= 80 
    ? 'text-green-400' 
    : quality.overallScore >= 50 
      ? 'text-yellow-400' 
      : 'text-red-400';
  
  const adequacyIcon = quality.diagnosticAdequacy === 'apt' 
    ? <CheckCircle2 className="w-5 h-5 text-green-400" />
    : quality.diagnosticAdequacy === 'limited'
      ? <AlertTriangle className="w-5 h-5 text-yellow-400" />
      : <XCircle className="w-5 h-5 text-red-400" />;
  
  const adequacyLabel = quality.diagnosticAdequacy === 'apt'
    ? 'APTE per al diagnòstic'
    : quality.diagnosticAdequacy === 'limited'
      ? 'LIMITAT - Considerar repetir'
      : 'NO APTE - Cal repetir la presa';
  
  return (
    <div ref={containerRef} className="diegetic-panel flex flex-col h-full overflow-hidden">
      {/* ============================================ */}
      {/* CAPÇALERA */}
      {/* ============================================ */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
        <div className="flex items-center gap-2">
          {adequacyIcon}
          <div>
            <h3 className="text-sm font-semibold text-white">Imatge Radiogràfica</h3>
            <p className={`text-xs ${scoreColor}`}>{adequacyLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleFullscreen}
            className="p-1.5 hover:bg-slate-700 rounded transition-colors"
            title="Pantalla completa"
          >
            <Maximize2 className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={handleDownload}
            className="p-1.5 hover:bg-slate-700 rounded transition-colors"
            title="Descarregar PNG"
          >
            <Download className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>
      
      {/* ============================================ */}
      {/* PESTANYES */}
      {/* ============================================ */}
      <div className="flex border-b border-slate-700">
        <button
          onClick={() => setActiveTab('image')}
          className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
            activeTab === 'image' 
              ? 'text-clinical-blue border-b-2 border-clinical-blue bg-slate-800/50' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Imatge
        </button>
        <button
          onClick={() => setActiveTab('analysis')}
          className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
            activeTab === 'analysis' 
              ? 'text-clinical-blue border-b-2 border-clinical-blue bg-slate-800/50' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Anàlisi ({detectedErrors.length})
        </button>
        <button
          onClick={() => setActiveTab('metadata')}
          className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
            activeTab === 'metadata' 
              ? 'text-clinical-blue border-b-2 border-clinical-blue bg-slate-800/50' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Metadades
        </button>
      </div>
      
      {/* ============================================ */}
      {/* CONTINGUT */}
      {/* ============================================ */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === 'image' && (
          <div className="space-y-3">
            {/* Canvas de la imatge */}
            <div 
              className="relative bg-black rounded-lg overflow-hidden flex items-center justify-center"
              style={{ minHeight: '280px' }}
            >
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[280px] object-contain"
                style={{ 
                  transform: `scale(${options.zoom})`,
                  imageRendering: 'pixelated',
                }}
              />
              
              {/* Overlay de puntuació */}
              <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded">
                <span className={`text-xs font-bold ${scoreColor}`}>
                  {quality.overallScore}%
                </span>
              </div>
            </div>
            
            {/* Controls de zoom i contrast */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleZoomOut}
                className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded transition-colors"
                title="Reduir zoom"
              >
                <ZoomOut className="w-4 h-4 text-white" />
              </button>
              <span className="text-xs text-slate-400 w-12 text-center">
                {Math.round((options.zoom || 1) * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded transition-colors"
                title="Ampliar zoom"
              >
                <ZoomIn className="w-4 h-4 text-white" />
              </button>
              <button
                onClick={handleReset}
                className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded transition-colors ml-auto"
                title="Restablir"
              >
                <RotateCcw className="w-4 h-4 text-white" />
              </button>
              <button
                onClick={handleToggleInvert}
                className={`p-1.5 rounded transition-colors ${
                  options.invert ? 'bg-clinical-blue' : 'bg-slate-700 hover:bg-slate-600'
                }`}
                title="Invertir negatiu/positiu"
              >
                <Sun className="w-4 h-4 text-white" />
              </button>
              <button
                onClick={handleToggleRulers}
                className={`p-1.5 rounded transition-colors ${
                  options.showRulers ? 'bg-clinical-blue' : 'bg-slate-700 hover:bg-slate-600'
                }`}
                title="Mostrar regles"
              >
                <Ruler className="w-4 h-4 text-white" />
              </button>
            </div>
            
            {/* Sliders de contrast */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Contrast className="w-3 h-3 text-slate-400 flex-shrink-0" />
                <span className="text-xs text-slate-400 w-16">Nivell</span>
                <input
                  type="range"
                  min="0"
                  max="255"
                  value={options.windowLevel ?? 132}
                  onChange={handleWindowLevel}
                  className="flex-1 h-1 bg-slate-600 rounded-full appearance-none cursor-pointer accent-clinical-blue"
                />
                <span className="text-xs text-slate-500 w-8 text-right">
                  {options.windowLevel}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Contrast className="w-3 h-3 text-slate-400 flex-shrink-0" />
                <span className="text-xs text-slate-400 w-16">Amplada</span>
                <input
                  type="range"
                  min="10"
                  max="255"
                  value={options.windowWidth ?? 236}
                  onChange={handleWindowWidth}
                  className="flex-1 h-1 bg-slate-600 rounded-full appearance-none cursor-pointer accent-clinical-blue"
                />
                <span className="text-xs text-slate-500 w-8 text-right">
                  {options.windowWidth}
                </span>
              </div>
            </div>
            
            {/* Qualitat diagnòstica */}
            <div className="bg-slate-800/50 rounded-lg p-3 space-y-2">
              <h4 className="text-xs font-semibold text-white flex items-center gap-1">
                <Info className="w-3 h-3" />
                Qualitat Diagnòstica
              </h4>
              <div className="grid grid-cols-2 gap-1 text-xs">
                <QualityIndicator label="Àpexs" value={quality.apexVisibility} />
                <QualityIndicator label="Corones" value={quality.crownVisibility} />
                <QualityIndicator label="Interprox." value={quality.interproximalClarity} />
                <QualityIndicator label="Contrast" value={quality.contrastAdequacy} />
              </div>
            </div>
          </div>
        )}
        
        {activeTab === 'analysis' && (
          <div className="space-y-3">
            {detectedErrors.length === 0 ? (
              <div className="text-center py-6">
                <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-2" />
                <p className="text-sm text-green-400 font-semibold">Sense errors detectats</p>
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
                  <ErrorCard key={i} error={error} />
                ))}
              </div>
            )}
            
            {/* Botó per mostrar feix ideal */}
            <button
              onClick={() => {
                setShowIdealBeam(true);
                setPhase('positioning');
              }}
              className="w-full py-2 px-3 bg-clinical-blue/20 hover:bg-clinical-blue/30 text-clinical-blue text-xs font-medium rounded-lg transition-colors border border-clinical-blue/30"
            >
              🔍 Veure el Feix Ideal en 3D (Mode Anàlisi)
            </button>
          </div>
        )}
        
        {activeTab === 'metadata' && (
          <div className="space-y-3 text-xs">
            <MetadataRow label="ID" value={generatedImage.id.slice(0, 16) + '...'} />
            <MetadataRow label="Tècnica" value={generatedImage.metadata.technique} />
            <MetadataRow label="Dent" value={generatedImage.metadata.tooth} />
            <MetadataRow label="Quadrant" value={String(generatedImage.metadata.quadrant)} />
            <MetadataRow label="Receptor" value={`Mida ${generatedImage.metadata.receptor}`} />
            <div className="border-t border-slate-700 pt-2">
              <MetadataRow label="kV" value={String(generatedImage.metadata.exposure.kV)} />
              <MetadataRow label="mA" value={String(generatedImage.metadata.exposure.mA)} />
              <MetadataRow label="Temps" value={`${generatedImage.metadata.exposure.time}s`} />
            </div>
            <div className="border-t border-slate-700 pt-2">
              <MetadataRow label="Ang. Vertical" value={`${generatedImage.metadata.angulation.vertical}°`} />
              <MetadataRow label="Ang. Horitzontal" value={`${generatedImage.metadata.angulation.horizontal}°`} />
            </div>
            <div className="border-t border-slate-700 pt-2">
              <MetadataRow label="Dimensions" value={`${generatedImage.width}×${generatedImage.height}px`} />
              <MetadataRow label="Timestamp" value={generatedImage.timestamp.toLocaleTimeString('ca')} />
            </div>
          </div>
        )}
      </div>
      
      {/* ============================================ */}
      {/* ACCIONS FINALS */}
      {/* ============================================ */}
      <div className="p-3 border-t border-slate-700 flex gap-2">
        <button
          onClick={handleRepeat}
          className="flex-1 py-2 px-3 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors"
        >
          🔄 Repetir
        </button>
        <button
          onClick={handleFinish}
          className={`flex-1 py-2 px-3 text-white text-xs font-medium rounded-lg transition-colors ${
            quality.diagnosticAdequacy === 'apt' 
              ? 'bg-green-600 hover:bg-green-500' 
              : 'bg-clinical-blue hover:bg-blue-500'
          }`}
        >
          ✓ Finalitzar
        </button>
      </div>
    </div>
  );
};

// ============================================
// SUBCOMPONENTS
// ============================================

const QualityIndicator: React.FC<{ label: string; value: boolean }> = ({ label, value }) => (
  <div className="flex items-center justify-between bg-slate-700/50 px-2 py-1 rounded">
    <span className="text-slate-400">{label}</span>
    {value ? (
      <CheckCircle2 className="w-3 h-3 text-green-400" />
    ) : (
      <XCircle className="w-3 h-3 text-red-400" />
    )}
  </div>
);

const ErrorCard: React.FC<{ error: RadiographicError }> = ({ error }) => {
  const errorInfo: Record<RadiographicError, { 
    title: string; 
    cause: string; 
    fix: string;
    severity: 'high' | 'medium' | 'low';
  }> = {
    [RadiographicError.Elongation]: {
      title: '⬆️ Elongació',
      cause: 'Angulació vertical insuficient respecte a la bisectriu',
      fix: 'Augmentar l\'angulació vertical (+5° a +10°)',
      severity: 'medium',
    },
    [RadiographicError.Foreshortening]: {
      title: '⬇️ Escurçament',
      cause: 'Angulació vertical excessiva respecte a la bisectriu',
      fix: 'Disminuir l\'angulació vertical (-5° a -10°)',
      severity: 'medium',
    },
    [RadiographicError.Overlapping]: {
      title: '↔️ Superposició de contactes',
      cause: 'L\'angulació horitzontal no és tangent als espais interproximals',
      fix: 'Ajustar l\'angulació horitzontal per passar tangent als contactes',
      severity: 'medium',
    },
    [RadiographicError.ConeCut]: {
      title: '⭕ Tall de con (Cone Cut)',
      cause: 'El feix de raigs no cobreix tot el sensor',
      fix: 'Centrar el con respecte al receptor (ajustar X/Y)',
      severity: 'high',
    },
    [RadiographicError.Underexposure]: {
      title: '🌑 Subexposició',
      cause: 'kV/mA/temps insuficients per a la densitat del teixit',
      fix: 'Augmentar els paràmetres d\'exposició',
      severity: 'high',
    },
    [RadiographicError.Overexposure]: {
      title: '☀️ Sobreexposició',
      cause: 'kV/mA/temps excessius, pèrdua de contrast',
      fix: 'Disminuir els paràmetres d\'exposició',
      severity: 'medium',
    },
    [RadiographicError.Motion]: {
      title: '💨 Artefacte de moviment',
      cause: 'El pacient s\'ha mogut durant l\'exposició',
      fix: 'Assegurar la immobilitat del pacient',
      severity: 'high',
    },
  };
  
  const info = errorInfo[error];
  const severityColor = info.severity === 'high' 
    ? 'border-red-500/50 bg-red-500/5' 
    : info.severity === 'medium'
      ? 'border-yellow-500/50 bg-yellow-500/5'
      : 'border-blue-500/50 bg-blue-500/5';
  
  return (
    <div className={`border rounded-lg p-3 ${severityColor}`}>
      <h5 className="text-xs font-semibold text-white mb-1">{info.title}</h5>
      <p className="text-xs text-slate-400 mb-1">
        <span className="text-slate-500">Causa:</span> {info.cause}
      </p>
      <p className="text-xs text-clinical-blue">
        <span className="text-slate-500">Solució:</span> {info.fix}
      </p>
    </div>
  );
};

const MetadataRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex justify-between py-0.5">
    <span className="text-slate-500">{label}</span>
    <span className="text-slate-300 font-mono">{value}</span>
  </div>
);
