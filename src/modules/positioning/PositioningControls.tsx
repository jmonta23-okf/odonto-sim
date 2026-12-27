/**
 * Controls de Posicionament del Tub de Raigs X
 * 
 * Permet a l'estudiant ajustar les angulacions vertical i horitzontal
 * del capçal, així com el centrat del feix respecte al receptor.
 * 
 * Inclou:
 * - Sliders interactius amb valors en temps real
 * - Indicador visual de l'angle òptim (mode tutoria)
 * - Selecció de receptor i posicionador XCP
 * - Feedback visual de desviacions
 * - Taula de referència d'angulacions per dent
 */
import React, { useMemo } from 'react';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { OPTIMAL_ANGULATIONS } from '@/modules/xray-engine/XRayEngine';
import { ReceptorSize, RadiographicTechnique } from '@/types';
import { 
  Crosshair, Target, AlertTriangle, CheckCircle2,
  ArrowUp, ArrowLeft, Info
} from 'lucide-react';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';

export const PositioningControls: React.FC = () => {
  const {
    angulation,
    centering,
    receptorSize,
    technique,
    scenario,
    simulationMode,
    receptorPlaced,
    patientComfort,
    setVerticalAngulation,
    setHorizontalAngulation,
    setCentering,
    setReceptorSize,
    setTechnique,
    placeReceptor,
    setPhase,
  } = useSimulationStore();
  
  // Calcular angle òptim per a la dent actual
  const optimalAngles = useMemo(() => {
    if (!scenario) return { vertical: 28, horizontal: 30 };
    const tooth = scenario.clinicalRequest.tooth || '1.6';
    return OPTIMAL_ANGULATIONS[tooth] || { vertical: 28, horizontal: 30 };
  }, [scenario]);
  
  // Errors respecte a l'òptim
  const verticalError = angulation.vertical - optimalAngles.vertical;
  const horizontalError = angulation.horizontal - optimalAngles.horizontal;
  const centeringDeviation = Math.sqrt(centering.deviationX ** 2 + centering.deviationY ** 2);
  
  const isTutorialMode = simulationMode === 'tutorial';
  
  // ============================================
  // HANDLERS
  // ============================================
  const handleVerticalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setVerticalAngulation(value);
  };
  
  const handleHorizontalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setHorizontalAngulation(value);
  };
  
  const handleCenteringX = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCentering(parseFloat(e.target.value), centering.deviationY);
  };
  
  const handleCenteringY = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCentering(centering.deviationX, parseFloat(e.target.value));
  };
  
  const handleReceptorToggle = () => {
    placeReceptor(!receptorPlaced);
    clinicalAudio.play(!receptorPlaced ? 'sensor-insert' : 'panel-button');
  };
  
  const handleReceptorSizeChange = (size: ReceptorSize) => {
    setReceptorSize(size);
    clinicalAudio.play('panel-button');
  };
  
  const handleTechniqueChange = (tech: RadiographicTechnique) => {
    setTechnique(tech);
    clinicalAudio.play('panel-button');
  };
  
  const handleProceed = () => {
    if (!receptorPlaced) {
      alert('⚠️ Has de col·locar el receptor intraoral abans de continuar.');
      clinicalAudio.play('error-warning');
      return;
    }
    setPhase('exposure');
    clinicalAudio.play('panel-button');
  };
  
  // ============================================
  // HELPERS
  // ============================================
  const getErrorColor = (error: number, tolerance: number = 5) => {
    const abs = Math.abs(error);
    if (abs <= tolerance) return 'text-green-400';
    if (abs <= tolerance * 2) return 'text-yellow-400';
    return 'text-red-400';
  };
  
  const getErrorBg = (error: number, tolerance: number = 5) => {
    const abs = Math.abs(error);
    if (abs <= tolerance) return 'bg-green-500/10 border-green-500/30';
    if (abs <= tolerance * 2) return 'bg-yellow-500/10 border-yellow-500/30';
    return 'bg-red-500/10 border-red-500/30';
  };
  
  const getAngleIndicator = (value: number, optimal: number) => {
    const diff = Math.abs(value - optimal);
    if (diff <= 3) return <CheckCircle2 className="w-4 h-4 text-green-400" />;
    if (diff <= 8) return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
    return <AlertTriangle className="w-4 h-4 text-red-400" />;
  };
  
  return (
    <div className="diegetic-panel flex flex-col h-full overflow-hidden">
      {/* ============================================ */}
      {/* CAPÇALERA */}
      {/* ============================================ */}
      <div className="px-4 py-3 border-b border-slate-700">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-clinical-blue" />
          Posicionament (RA5)
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          {scenario?.clinicalRequest.indication || 'Ajustar angulacions del tub'}
        </p>
      </div>
      
      {/* ============================================ */}
      {/* CONTINGUT AMB SCROLL */}
      {/* ============================================ */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* ---------- SELECCIÓ DE RECEPTOR ---------- */}
        <section>
          <h4 className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wide">
            📋 Receptor d'Imatge
          </h4>
          
          {/* Mida del receptor */}
          <div className="flex gap-2 mb-2">
            {[
              { size: ReceptorSize.Size0, label: '0', desc: 'Infantil' },
              { size: ReceptorSize.Size1, label: '1', desc: 'Anteriors' },
              { size: ReceptorSize.Size2, label: '2', desc: 'Posteriors' },
            ].map(({ size, label, desc }) => (
              <button
                key={size}
                onClick={() => handleReceptorSizeChange(size)}
                className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition-all ${
                  receptorSize === size
                    ? 'bg-clinical-blue text-white shadow-lg shadow-clinical-blue/20'
                    : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                }`}
              >
                <div className="text-base font-bold">{label}</div>
                <div className="text-[10px] opacity-70">{desc}</div>
              </button>
            ))}
          </div>
          
          {/* Botó de col·locació */}
          <button
            onClick={handleReceptorToggle}
            className={`w-full py-2 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 ${
              receptorPlaced
                ? 'bg-green-600/20 text-green-400 border border-green-500/30'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            {receptorPlaced ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Receptor col·locat intraoralment
              </>
            ) : (
              <>
                <Target className="w-4 h-4" />
                Col·locar receptor a la boca
              </>
            )}
          </button>
          
          {/* Indicador de confort del pacient */}
          {receptorPlaced && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-400">Confort del pacient</span>
                <span className={
                  patientComfort > 70 ? 'text-green-400' :
                  patientComfort > 40 ? 'text-yellow-400' : 'text-red-400'
                }>
                  {patientComfort}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    patientComfort > 70 ? 'bg-green-500' :
                    patientComfort > 40 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${patientComfort}%` }}
                />
              </div>
            </div>
          )}
        </section>
        
        {/* ---------- TÈCNICA RADIOGRÀFICA ---------- */}
        <section>
          <h4 className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wide">
            🔧 Tècnica
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {[
              { tech: RadiographicTechnique.BisectingAngle, label: 'Bisectriu', icon: '📐' },
              { tech: RadiographicTechnique.ParallelTechnique, label: 'Paral·lelisme', icon: '📏' },
              { tech: RadiographicTechnique.Bitewing, label: 'Aleta mossegada', icon: '🦷' },
              { tech: RadiographicTechnique.Occlusal, label: 'Oclusal', icon: '🔲' },
            ].map(({ tech, label, icon }) => (
              <button
                key={tech}
                onClick={() => handleTechniqueChange(tech)}
                className={`py-2 px-2 rounded-lg text-xs transition-all ${
                  technique === tech
                    ? 'bg-clinical-blue/20 text-clinical-blue border border-clinical-blue/30'
                    : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                }`}
              >
                <span className="mr-1">{icon}</span>
                {label}
              </button>
            ))}
          </div>
        </section>
        
        {/* ---------- ANGULACIÓ VERTICAL ---------- */}
        <section>
          <h4 className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wide flex items-center gap-1">
            <ArrowUp className="w-3 h-3" />
            Angulació Vertical
            {getAngleIndicator(angulation.vertical, optimalAngles.vertical)}
          </h4>
          
          <div className={`rounded-lg border p-3 ${getErrorBg(verticalError)}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-lg font-bold text-white">
                {angulation.vertical > 0 ? '+' : ''}{angulation.vertical}°
              </span>
              {isTutorialMode && (
                <span className="text-xs text-slate-400">
                  Òptim: <span className="text-green-400 font-semibold">{optimalAngles.vertical}°</span>
                </span>
              )}
            </div>
            
            <input
              type="range"
              min="-30"
              max="60"
              step="1"
              value={angulation.vertical}
              onChange={handleVerticalChange}
              className="w-full h-2 bg-slate-600 rounded-full appearance-none cursor-pointer accent-clinical-blue"
            />
            
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>-30°</span>
              <span className={getErrorColor(verticalError)}>
                Error: {verticalError > 0 ? '+' : ''}{verticalError.toFixed(0)}°
              </span>
              <span>+60°</span>
            </div>
            
            {/* Guia visual en mode tutoria */}
            {isTutorialMode && Math.abs(verticalError) > 5 && (
              <div className="mt-2 text-xs text-yellow-400 flex items-start gap-1">
                <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span>
                  {verticalError < 0 
                    ? "⬆️ Augmenta l'angle per evitar elongació" 
                    : "⬇️ Disminueix l'angle per evitar escurçament"}
                </span>
              </div>
            )}
          </div>
        </section>
        
        {/* ---------- ANGULACIÓ HORITZONTAL ---------- */}
        <section>
          <h4 className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wide flex items-center gap-1">
            <ArrowLeft className="w-3 h-3" />
            Angulació Horitzontal
            {getAngleIndicator(angulation.horizontal, optimalAngles.horizontal)}
          </h4>
          
          <div className={`rounded-lg border p-3 ${getErrorBg(horizontalError, 3)}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-lg font-bold text-white">
                {angulation.horizontal > 0 ? '+' : ''}{angulation.horizontal}°
              </span>
              {isTutorialMode && (
                <span className="text-xs text-slate-400">
                  Òptim: <span className="text-green-400 font-semibold">{optimalAngles.horizontal}°</span>
                </span>
              )}
            </div>
            
            <input
              type="range"
              min="-45"
              max="45"
              step="1"
              value={angulation.horizontal}
              onChange={handleHorizontalChange}
              className="w-full h-2 bg-slate-600 rounded-full appearance-none cursor-pointer accent-clinical-blue"
            />
            
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>-45°</span>
              <span className={getErrorColor(horizontalError, 3)}>
                Error: {horizontalError > 0 ? '+' : ''}{horizontalError.toFixed(0)}°
              </span>
              <span>+45°</span>
            </div>
            
            {isTutorialMode && Math.abs(horizontalError) > 3 && (
              <div className="mt-2 text-xs text-yellow-400 flex items-start gap-1">
                <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span>
                  ↔️ Ajusta per evitar superposició de contactes interproximals
                </span>
              </div>
            )}
          </div>
        </section>
        
        {/* ---------- CENTRAT DEL FEIX ---------- */}
        <section>
          <h4 className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wide flex items-center gap-1">
            <Target className="w-3 h-3" />
            Centrat del Feix
            {centeringDeviation <= 3 
              ? <CheckCircle2 className="w-4 h-4 text-green-400" />
              : <AlertTriangle className="w-4 h-4 text-yellow-400" />
            }
          </h4>
          
          <div className={`rounded-lg border p-3 ${
            centeringDeviation <= 3 
              ? 'bg-green-500/10 border-green-500/30' 
              : centeringDeviation <= 6
                ? 'bg-yellow-500/10 border-yellow-500/30'
                : 'bg-red-500/10 border-red-500/30'
          }`}>
            <div className="grid grid-cols-2 gap-3">
              {/* Eix X */}
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">
                  Desviació X (mm)
                </label>
                <input
                  type="range"
                  min="-10"
                  max="10"
                  step="0.5"
                  value={centering.deviationX}
                  onChange={handleCenteringX}
                  className="w-full h-1.5 bg-slate-600 rounded-full appearance-none cursor-pointer accent-clinical-blue"
                />
                <div className="text-xs text-white text-center mt-1 font-mono">
                  {centering.deviationX > 0 ? '+' : ''}{centering.deviationX.toFixed(1)}
                </div>
              </div>
              
              {/* Eix Y */}
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">
                  Desviació Y (mm)
                </label>
                <input
                  type="range"
                  min="-10"
                  max="10"
                  step="0.5"
                  value={centering.deviationY}
                  onChange={handleCenteringY}
                  className="w-full h-1.5 bg-slate-600 rounded-full appearance-none cursor-pointer accent-clinical-blue"
                />
                <div className="text-xs text-white text-center mt-1 font-mono">
                  {centering.deviationY > 0 ? '+' : ''}{centering.deviationY.toFixed(1)}
                </div>
              </div>
            </div>
            
            {/* Visualització del centrat */}
            <div className="mt-3 flex items-center justify-center">
              <div className="relative w-16 h-16 border border-slate-600 rounded-full flex items-center justify-center">
                {/* Receptor (rectangle) */}
                <div className="absolute inset-2 border border-dashed border-slate-500 rounded" />
                {/* Punt de centrat ideal */}
                <div className="absolute w-1.5 h-1.5 bg-green-400 rounded-full" />
                {/* Punt actual */}
                <div
                  className="absolute w-2 h-2 bg-clinical-blue rounded-full shadow-lg shadow-clinical-blue/50"
                  style={{
                    left: `${50 + (centering.deviationX / 10) * 40}%`,
                    top: `${50 - (centering.deviationY / 10) * 40}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                />
              </div>
            </div>
            
            {centeringDeviation > 5 && isTutorialMode && (
              <div className="mt-2 text-xs text-red-400 flex items-start gap-1">
                <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span>
                  ⭕ Risc de "Cone Cut" - Centra el feix sobre el receptor
                </span>
              </div>
            )}
          </div>
        </section>
        
        {/* ---------- TAULA DE REFERÈNCIA (Mode Tutoria) ---------- */}
        {isTutorialMode && scenario && (
          <section className="bg-slate-800/50 rounded-lg p-3">
            <h4 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1">
              <Info className="w-3 h-3" />
              Valors de Referència
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-700/50 p-2 rounded">
                <span className="text-slate-500 block">Dent</span>
                <span className="text-white font-bold">
                  {scenario.clinicalRequest.tooth || '1.6'}
                </span>
              </div>
              <div className="bg-slate-700/50 p-2 rounded">
                <span className="text-slate-500 block">Regió</span>
                <span className="text-white font-bold">
                  {scenario.clinicalRequest.region}
                </span>
              </div>
              <div className="bg-slate-700/50 p-2 rounded">
                <span className="text-slate-500 block">Ang. Vert. Òptima</span>
                <span className="text-green-400 font-bold">{optimalAngles.vertical}°</span>
              </div>
              <div className="bg-slate-700/50 p-2 rounded">
                <span className="text-slate-500 block">Ang. Hor. Òptima</span>
                <span className="text-green-400 font-bold">{optimalAngles.horizontal}°</span>
              </div>
            </div>
          </section>
        )}
      </div>
      
      {/* ============================================ */}
      {/* BOTÓ CONTINUAR */}
      {/* ============================================ */}
      <div className="p-4 border-t border-slate-700">
        <button
          onClick={handleProceed}
          disabled={!receptorPlaced}
          className={`w-full py-3 px-4 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2 ${
            receptorPlaced
              ? 'bg-clinical-blue hover:bg-blue-500 text-white shadow-lg shadow-clinical-blue/20'
              : 'bg-slate-700 text-slate-500 cursor-not-allowed'
          }`}
        >
          Continuar a Paràmetres d'Exposició →
        </button>
      </div>
    </div>
  );
};
