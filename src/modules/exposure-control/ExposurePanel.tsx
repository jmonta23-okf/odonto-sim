/**
 * Panell de Control d'Exposició Radiogràfica
 * 
 * Simula la consola digital d'un equip de Raigs X intraoral amb:
 * - Controls de kV (tensió), mA (intensitat) i temps d'exposició
 * - Calculadora d'exposició en temps real
 * - Valors recomanats segons el tipus de pacient i dent
 * - Validació de seguretat
 * - Botó de dispar amb seqüència completa (beep + ray tracing)
 * 
 * Connecta amb el motor XRayEngine per generar la imatge procedural.
 */
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { PatientType } from '@/types';
import {
  Zap, Clock, Activity, AlertTriangle, CheckCircle2,
  Info, Calculator, Shield, Volume2, VolumeX
} from 'lucide-react';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';

// Valors recomanats segons tipus de pacient
const RECOMMENDED_VALUES: Record<PatientType, { kV: number; mA: number; timeRange: [number, number] }> = {
  [PatientType.Adult]: { kV: 70, mA: 8, timeRange: [0.16, 0.25] },
  [PatientType.Child]: { kV: 60, mA: 6, timeRange: [0.08, 0.15] },
  [PatientType.Edentulous]: { kV: 65, mA: 7, timeRange: [0.12, 0.20] },
  [PatientType.SpecialNeeds]: { kV: 70, mA: 8, timeRange: [0.10, 0.18] },
};

export const ExposurePanel: React.FC = () => {
  const { t } = useTranslation();
  const {
    exposureSettings,
    patient,
    radioprotection,
    setExposureSettings,
    fireExposure,
    setPhase,
    simulationMode,
  } = useSimulationStore();
  
  const [showCalculator, setShowCalculator] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [dialogState, setDialogState] = useState<'none' | 'critical' | 'incomplete'>('none');
  
  const isTutorialMode = simulationMode === 'tutorial';
  
  // Valors recomanats per al pacient actual
  const recommended = useMemo(() => {
    if (!patient) return RECOMMENDED_VALUES[PatientType.Adult];
    return RECOMMENDED_VALUES[patient.type] || RECOMMENDED_VALUES[PatientType.Adult];
  }, [patient]);
  
  // Càlculs en temps real
  const calculatedValues = useMemo(() => {
    const mAs = exposureSettings.mA * exposureSettings.time;
    const exposureProduct = exposureSettings.kV * exposureSettings.mA * exposureSettings.time;
    const optimalProduct = recommended.kV * recommended.mA * ((recommended.timeRange[0] + recommended.timeRange[1]) / 2);
    const ratio = exposureProduct / optimalProduct;
    
    return {
      mAs: mAs.toFixed(2),
      exposureProduct: exposureProduct.toFixed(1),
      ratio,
      isUnderexposed: ratio < 0.5,
      isOverexposed: ratio > 2.0,
      isOptimal: ratio >= 0.7 && ratio <= 1.3,
    };
  }, [exposureSettings, recommended]);
  
  // Validació de radioprotecció
  const safetyCheck = useMemo(() => {
    const checks = {
      apron: radioprotection.patientProtection.leadApronPlaced,
      thyroid: radioprotection.patientProtection.thyroidCollarPlaced,
      safeZone: radioprotection.operatorProtection.inSafeZone,
    };
    
    const allPassed = checks.apron && checks.thyroid && checks.safeZone;
    const criticalFail = !checks.safeZone;
    
    return { checks, allPassed, criticalFail };
  }, [radioprotection]);
  
  // ============================================
  // HANDLERS
  // ============================================
  const handleKVChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setExposureSettings({ kV: parseInt(e.target.value) });
    clinicalAudio.play('panel-dial');
  };
  
  const handleMAChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setExposureSettings({ mA: parseInt(e.target.value) });
    clinicalAudio.play('panel-dial');
  };
  
  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setExposureSettings({ time: parseFloat(e.target.value) });
    clinicalAudio.play('panel-dial');
  };
  
  const handleAutoOptimize = () => {
    setExposureSettings({
      kV: recommended.kV,
      mA: recommended.mA,
      time: (recommended.timeRange[0] + recommended.timeRange[1]) / 2,
    });
    clinicalAudio.play('success');
  };
  
  const handleToggleAudio = () => {
    const newMuted = !isAudioMuted;
    setIsAudioMuted(newMuted);
    clinicalAudio.setMuted(newMuted);
  };
  
  const executeExposure = async () => {
    clinicalAudio.startXRayBeep();
    await fireExposure();
    clinicalAudio.stopXRayBeep();
  };

  const handleFire = async () => {
    // Validació crítica de radioprotecció
    if (safetyCheck.criticalFail) {
      clinicalAudio.playRadioprotectionAlarm();
      setDialogState('critical');
      return;
    }
    
    if (!safetyCheck.checks.apron || !safetyCheck.checks.thyroid) {
      setDialogState('incomplete');
      return;
    }
    
    // Iniciar seqüència d'exposició
    await executeExposure();
  };
  
  const handleBack = () => {
    setPhase('positioning');
    clinicalAudio.play('panel-button');
  };
  
  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="diegetic-panel flex flex-col h-full overflow-hidden">
      {/* ============================================ */}
      {/* CAPÇALERA */}
      {/* ============================================ */}
      <div className="px-4 py-3 border-b border-slate-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-clinical-blue" />
              {t('exposure.title')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {patient ? `Pacient ${patient.type} - ${patient.age} anys` : 'Consola de control'}
            </p>
          </div>
          <button
            onClick={handleToggleAudio}
            className="p-1.5 hover:bg-slate-700 rounded transition-colors"
            title={isAudioMuted ? 'Activar so' : 'Silenciar'}
          >
            {isAudioMuted 
              ? <VolumeX className="w-4 h-4 text-slate-400" />
              : <Volume2 className="w-4 h-4 text-clinical-blue" />
            }
          </button>
        </div>
      </div>
      
      {/* ============================================ */}
      {/* CONTINGUT */}
      {/* ============================================ */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* ---------- CHECKLIST DE SEGURETAT ---------- */}
        <section className="bg-slate-800/50 rounded-lg p-3">
          <h4 className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wide flex items-center gap-1">
            <Shield className="w-3 h-3" />
            Checklist de Seguretat (RA6)
          </h4>
          <div className="space-y-1.5">
            <SafetyCheckItem 
              label="Armilla de plom (pacient)" 
              passed={safetyCheck.checks.apron} 
            />
            <SafetyCheckItem 
              label="Collar tiroidal (pacient)" 
              passed={safetyCheck.checks.thyroid} 
            />
            <SafetyCheckItem 
              label="Operador a zona segura" 
              passed={safetyCheck.checks.safeZone}
              critical
            />
          </div>
          
          {safetyCheck.criticalFail && (
            <div className="mt-2 p-2 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400 flex items-start gap-1">
              <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
              <span>
                <strong>Error Crític:</strong> Has de sortir a la zona segura abans de disparar.
              </span>
            </div>
          )}
        </section>
        
        {/* ---------- kV (TENSIÓ) ---------- */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-1">
              <Zap className="w-3 h-3" />
              Tensió (kV)
            </h4>
            {isTutorialMode && (
              <span className="text-[10px] text-green-400">
                Rec: {recommended.kV} kV
              </span>
            )}
          </div>
          
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-bold text-white font-mono">
                {exposureSettings.kV}
              </span>
              <span className="text-xs text-slate-400">kV</span>
            </div>
            
            <input
              type="range"
              min="60"
              max="90"
              step="1"
              value={exposureSettings.kV}
              onChange={handleKVChange}
              aria-label="Tensió del tub en quilovolts (kV)"
              className="w-full h-2 bg-slate-600 rounded-full appearance-none cursor-pointer accent-[#2E5F7A]"
            />
            
            <div className="flex justify-between text-[10px] text-slate-500 mt-1 tabular-nums">
              <span>60</span>
              <span>70</span>
              <span>80</span>
              <span>90</span>
            </div>
            
            {isTutorialMode && (
              <p className="text-[11px] text-slate-400 mt-2">
                kV controla el contrast: valors alts = menys contrast, més penetració.
              </p>
            )}
          </div>
        </section>
        
        {/* ---------- mA (INTENSITAT) ---------- */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-1">
              <Activity className="w-3 h-3" />
              Intensitat (mA)
            </h4>
            {isTutorialMode && (
              <span className="text-[10px] text-green-400">
                Rec: {recommended.mA} mA
              </span>
            )}
          </div>
          
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-bold text-white font-mono">
                {exposureSettings.mA}
              </span>
              <span className="text-xs text-slate-400">mA</span>
            </div>
            
            <input
              type="range"
              min="4"
              max="10"
              step="1"
              value={exposureSettings.mA}
              onChange={handleMAChange}
              aria-label="Intensitat del tub en mil·liamperes (mA)"
              className="w-full h-2 bg-slate-600 rounded-full appearance-none cursor-pointer accent-[#2E5F7A]"
            />
            
            <div className="flex justify-between text-[10px] text-slate-500 mt-1 tabular-nums">
              <span>4</span>
              <span>6</span>
              <span>8</span>
              <span>10</span>
            </div>
            
            {isTutorialMode && (
              <p className="text-[11px] text-slate-400 mt-2">
                mA controla la quantitat de raigs X (densitat de la imatge).
              </p>
            )}
          </div>
        </section>
        
        {/* ---------- TEMPS D'EXPOSICIÓ ---------- */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Temps d'Exposició
            </h4>
            {isTutorialMode && (
              <span className="text-[10px] text-green-400">
                Rec: {recommended.timeRange[0]}-{recommended.timeRange[1]}s
              </span>
            )}
          </div>
          
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-bold text-white font-mono">
                {exposureSettings.time.toFixed(2)}
              </span>
              <span className="text-xs text-slate-400">segons</span>
            </div>
            
            <input
              type="range"
              min="0.08"
              max="2.0"
              step="0.02"
              value={exposureSettings.time}
              onChange={handleTimeChange}
              aria-label="Temps d'exposició en segons"
              className="w-full h-2 bg-slate-600 rounded-full appearance-none cursor-pointer accent-[#2E5F7A]"
            />
            
            <div className="flex justify-between text-[10px] text-slate-500 mt-1 tabular-nums">
              <span>0.08s</span>
              <span>0.5s</span>
              <span>1.0s</span>
              <span>2.0s</span>
            </div>
            
            {isTutorialMode && (
              <p className="text-[11px] text-slate-400 mt-2">
                Temps × mA = mAs (quantitat total de radiació).
              </p>
            )}
          </div>
        </section>
        
        {/* ---------- CALCULADORA D'EXPOSICIÓ ---------- */}
        <section className="bg-slate-800/50 rounded-lg p-3">
          <button
            onClick={() => setShowCalculator(!showCalculator)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-300"
          >
            <span className="flex items-center gap-1">
              <Calculator className="w-3 h-3" />
              Calculadora d'Exposició
            </span>
            <span className="text-slate-500">{showCalculator ? '▲' : '▼'}</span>
          </button>
          
          {showCalculator && (
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">mAs (mA × temps)</span>
                <span className="text-white font-mono">{calculatedValues.mAs}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Producte d'exposició</span>
                <span className="text-white font-mono">{calculatedValues.exposureProduct}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ràtio vs. òptim</span>
                <span className={`font-mono font-bold ${
                  calculatedValues.isOptimal ? 'text-green-400' :
                  calculatedValues.isUnderexposed ? 'text-blue-400' :
                  calculatedValues.isOverexposed ? 'text-red-400' :
                  'text-yellow-400'
                }`}>
                  {(calculatedValues.ratio * 100).toFixed(0)}%
                </span>
              </div>
              
              {/* Advertències */}
              {calculatedValues.isUnderexposed && (
                <div className="p-2 bg-blue-500/10 border border-blue-500/30 rounded text-blue-300 flex items-start gap-1.5">
                  <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Risc de subexposició: la imatge pot sortir massa fosca.</span>
                </div>
              )}
              {calculatedValues.isOverexposed && (
                <div className="p-2 bg-red-500/10 border border-red-500/30 rounded text-red-300 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Risc de sobreexposició: pèrdua de contrast diagnòstic.</span>
                </div>
              )}
              
              {isTutorialMode && (
                <button
                  type="button"
                  onClick={handleAutoOptimize}
                  className="w-full py-1.5 px-2 bg-[#2E5F7A]/25 hover:bg-[#2E5F7A]/40 text-sky-300 text-xs font-medium rounded border border-[#2E5F7A]/50 transition-colors cursor-pointer"
                >
                  Aplicar valors recomanats
                </button>
              )}
            </div>
          )}
        </section>
        
        {/* ---------- DOSI ESTIMADA ---------- */}
        <section className="bg-slate-800/50 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 block">Dosi estimada</span>
              <span className="text-lg font-bold text-white font-mono">
                {exposureSettings.calculatedDose.toFixed(3)}
              </span>
              <span className="text-xs text-slate-400 ml-1">mGy</span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block">Índex d'exposició</span>
              <span className={`text-lg font-bold font-mono ${
                calculatedValues.isOptimal ? 'text-green-400' :
                calculatedValues.isUnderexposed ? 'text-blue-400' : 'text-red-400'
              }`}>
                {exposureSettings.exposureIndex}
              </span>
            </div>
          </div>
        </section>
      </div>
      
      {/* ============================================ */}
      {/* BOTONS D'ACCIÓ */}
      {/* ============================================ */}
      <div className="p-4 border-t border-slate-700 space-y-2">
        <button
          onClick={handleBack}
          className="w-full py-2 px-3 bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs font-medium rounded-lg transition-colors"
        >
          ← Tornar a Posicionament
        </button>
        
        <button
          type="button"
          onClick={handleFire}
          aria-disabled={safetyCheck.criticalFail}
          className={`w-full py-4 px-4 rounded-lg font-bold text-base transition-all flex items-center justify-center gap-3 cursor-pointer ${
            safetyCheck.criticalFail
              ? 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white active:scale-[0.99]'
          }`}
        >
          <Zap className="w-5 h-5" aria-hidden="true" />
          {safetyCheck.criticalFail ? 'BLOQUEJAT — Zona Segura' : 'DISPARAR RAIGS X'}
        </button>
      </div>

      <ConfirmDialog
        open={dialogState === 'critical'}
        title="Error crític de radioprotecció"
        message="L'operador NO està a la zona segura. No es pot realitzar l'exposició."
        detail="RA6 - Criteri 6.4 / 6.5: Cal situar-se darrere la mampara plomada abans d'emetre radiació."
        tone="danger"
        hideCancel
        confirmLabel="Entès"
        onConfirm={() => setDialogState('none')}
        onCancel={() => setDialogState('none')}
      />

      <ConfirmDialog
        open={dialogState === 'incomplete'}
        title="Advertència de radioprotecció"
        message="El pacient no té la protecció radiològica completa (armilla de plom o collar tiroidal). Vols continuar amb l'exposició igualment?"
        detail="Si continues, la manca de protecció quedarà registrada com a incidència a l'avaluació final."
        tone="warning"
        confirmLabel="Continuar i disparar"
        cancelLabel="Cancel·lar"
        onConfirm={() => {
          setDialogState('none');
          void executeExposure();
        }}
        onCancel={() => setDialogState('none')}
      />
    </div>
  );
};

// ============================================
// SUBCOMPONENTS
// ============================================

const SafetyCheckItem: React.FC<{ 
  label: string; 
  passed: boolean;
  critical?: boolean;
}> = ({ label, passed, critical }) => (
  <div className={`flex items-center justify-between py-1 px-2 rounded ${
    passed 
      ? 'bg-green-500/10' 
      : critical 
        ? 'bg-red-500/10' 
        : 'bg-yellow-500/10'
  }`}>
    <span className={`text-xs ${passed ? 'text-green-400' : critical ? 'text-red-400' : 'text-yellow-400'}`}>
      {label}
    </span>
    {passed ? (
      <CheckCircle2 className="w-4 h-4 text-green-400" />
    ) : (
      <AlertTriangle className={`w-4 h-4 ${critical ? 'text-red-400' : 'text-yellow-400'}`} />
    )}
  </div>
);
