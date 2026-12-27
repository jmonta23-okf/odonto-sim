/**
 * DevPanel - Panell de Desenvolupador
 * 
 * Component flotant que permet navegar ràpidament per totes les fases
 * del simulador sense haver de completar prerequisits. Només visible
 * quan VITE_DEV_MODE=true al fitxer .env.
 * 
 * Per eliminar-lo al producte final:
 * 1. Posar VITE_DEV_MODE=false al .env
 * 2. O eliminar la línia {isDevMode && <DevPanel />} de App.tsx
 */
import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Wrench, Home, Stethoscope, Camera, BarChart3, GraduationCap,
  Play, RotateCcw, ChevronRight, X,
  Zap, Sparkles, Target, AlertTriangle
} from 'lucide-react';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { generateRandomScenario, SCENARIO_TEMPLATES } from '@/data/patientGenerator';
import { OPTIMAL_ANGULATIONS } from '@/modules/xray-engine/XRayEngine';

export const DevPanel: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isExpanded, setIsExpanded] = useState(false);
  
  const { 
    studentName, 
    setStudentName, 
    startSession, 
    resetSimulation,
    scenario,
    currentPhase,
    radioprotection,
    exposureSettings
  } = useSimulationStore();

  const isDevMode = import.meta.env.VITE_DEV_MODE === 'true';
  
  if (!isDevMode) return null;

  // ============================================
  // HANDLERS DE NAVEGACIÓ
  // ============================================
  const ensureStudent = () => {
    if (!studentName) {
      setStudentName('Alumne DEV');
    }
  };

  const goToDashboard = () => {
    navigate('/');
    setIsExpanded(false);
  };

  const goToPreClinical = () => {
    ensureStudent();
    if (!scenario) {
      const defaultScenario = SCENARIO_TEMPLATES[0] || generateRandomScenario('bronze');
      startSession({ ...defaultScenario, simulationMode: 'tutorial' as any });
    }
    navigate('/preclinical');
    setIsExpanded(false);
  };

  const goToPreparation = () => {
    ensureStudent();
    if (!scenario) {
      const defaultScenario = SCENARIO_TEMPLATES[0] || generateRandomScenario('bronze');
      startSession({ ...defaultScenario, simulationMode: 'tutorial' as any });
    }
    navigate('/preparation');
    setIsExpanded(false);
  };

  const goToSimulation = () => {
    ensureStudent();
    if (!scenario) {
      const defaultScenario = SCENARIO_TEMPLATES[0] || generateRandomScenario('bronze');
      startSession({ ...defaultScenario, simulationMode: 'tutorial' as any });
    }
    navigate('/simulation');
    setIsExpanded(false);
  };

  const goToDebriefing = async () => {
    ensureStudent();
    setIsExpanded(false);
    
    // Si no hi ha escenari ni imatge generada, cal crear dades mock
    // perquè el Debriefing no es quedi carregant infinitament
    let currentScenario = useSimulationStore.getState().scenario;
    let currentImage = useSimulationStore.getState().generatedImage;
    
    if (!currentScenario) {
      const defaultScenario = SCENARIO_TEMPLATES[0] || generateRandomScenario('bronze');
      startSession({ ...defaultScenario, simulationMode: 'tutorial' as any });
      // Esperar que l'state s'actualitzi
      await new Promise(resolve => setTimeout(resolve, 200));
      currentScenario = useSimulationStore.getState().scenario;
    }
    
    currentImage = useSimulationStore.getState().generatedImage;
    
    if (currentScenario && !currentImage) {
      // Simular radioprotecció completa
      useSimulationStore.getState().setRadioprotection({
        patientProtection: {
          leadApronPlaced: true,
          thyroidCollarPlaced: true,
          pregnancyChecked: true,
        },
        operatorProtection: {
          inSafeZone: true,
          doorClosed: true,
        },
      });
      
      // Configurar angulacions correctes
      const tooth = currentScenario.clinicalRequest.tooth || '1.6';
      const optimal = OPTIMAL_ANGULATIONS[tooth] || { vertical: 28, horizontal: 30 };
      useSimulationStore.getState().setVerticalAngulation(optimal.vertical);
      useSimulationStore.getState().setHorizontalAngulation(optimal.horizontal);
      useSimulationStore.getState().setCentering(0, 0);
      
      // Generar la imatge (fireExposure és asíncron i triga ~1.5s)
      try {
        await useSimulationStore.getState().fireExposure();
        // Esperar que l'estat es propagui
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (error) {
        console.warn('[DEV] Error generant imatge mock:', error);
      }
    }
    
    navigate('/debriefing');
  };

  const goToTeacher = () => {
    navigate('/teacher');
    setIsExpanded(false);
  };

  const startMission = (templateId: string) => {
    ensureStudent();
    const template = SCENARIO_TEMPLATES.find(s => s.id === templateId);
    if (template) {
      resetSimulation();
      startSession({ ...template, simulationMode: 'tutorial' as any });
      navigate('/preclinical');
      setIsExpanded(false);
    }
  };

  const handleReset = () => {
    if (confirm('Segur que vols reiniciar tot l\'estat del simulador?')) {
      resetSimulation();
      setIsExpanded(false);
    }
  };

  // ============================================
  // ROUTE INDICATOR
  // ============================================
  const currentRoute = (() => {
    const path = location.pathname;
    if (path === '/') return { label: 'Dashboard', icon: Home, color: 'blue' };
    if (path.startsWith('/preclinical')) return { label: 'Pre-Clínica', icon: Stethoscope, color: 'purple' };
    if (path.startsWith('/simulation')) return { label: 'Simulació 3D', icon: Camera, color: 'green' };
    if (path.startsWith('/debriefing')) return { label: 'Debriefing', icon: BarChart3, color: 'yellow' };
    if (path.startsWith('/teacher')) return { label: 'Taulell Docent', icon: GraduationCap, color: 'red' };
    return { label: 'Altres', icon: Zap, color: 'gray' };
  })();

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="fixed bottom-4 left-4 z-50">
      {/* Botó minimitzat */}
      {!isExpanded && (
        <button
          onClick={() => setIsExpanded(true)}
          className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white px-3 py-2 rounded-lg shadow-lg shadow-amber-600/30 transition-all border-2 border-amber-400/50"
          title="Obrir panell de desenvolupador"
        >
          <Wrench className="w-4 h-4" />
          <span className="text-xs font-bold">DEV</span>
        </button>
      )}

      {/* Panell expandit */}
      {isExpanded && (
        <div className="w-80 bg-slate-900 border-2 border-amber-500/50 rounded-xl shadow-2xl shadow-amber-500/20 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-white" />
              <span className="text-sm font-bold text-white">Mode Desenvolupador</span>
            </div>
            <button
              onClick={() => setIsExpanded(false)}
              className="text-white/80 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Contingut */}
          <div className="p-3 space-y-3 max-h-96 overflow-y-auto">
            {/* Ruta actual */}
            <div className="flex items-center gap-2 bg-slate-800 rounded-lg px-3 py-2">
              <currentRoute.icon className={`w-4 h-4 text-${currentRoute.color}-400`} />
              <span className="text-xs text-slate-300">Ruta actual:</span>
              <span className="text-xs font-medium text-white">{currentRoute.label}</span>
            </div>

            {/* Estat ràpid */}
            <div className="bg-slate-800/50 rounded-lg p-2 text-[10px] space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Alumne:</span>
                <span className="text-white">{studentName || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Missió:</span>
                <span className="text-white truncate ml-2">{scenario?.title || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Fase:</span>
                <span className="text-white">{currentPhase || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Radioprotecció:</span>
                <span className={radioprotection?.patientProtection?.leadApronPlaced ? 'text-green-400' : 'text-red-400'}>
                  {radioprotection?.patientProtection?.leadApronPlaced ? '✓' : '✗'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Exposició:</span>
                <span className={exposureSettings?.kV && exposureSettings?.mA ? 'text-green-400' : 'text-red-400'}>
                  {exposureSettings?.kV && exposureSettings?.mA ? '✓' : '✗'}
                </span>
              </div>
            </div>

            {/* Navegació ràpida */}
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Navegació Ràpida
              </h4>
              <div className="grid grid-cols-2 gap-1.5">
                <NavButton 
                  icon={Home} 
                  label="Dashboard" 
                  onClick={goToDashboard}
                  active={location.pathname === '/'}
                />
                <NavButton 
                  icon={Stethoscope} 
                  label="Pre-Clínica" 
                  onClick={goToPreClinical}
                  active={location.pathname.startsWith('/preclinical')}
                />
                <NavButton 
                  icon={Wrench} 
                  label="Preparació" 
                  onClick={goToPreparation}
                  active={location.pathname.startsWith('/preparation')}
                />
                <NavButton 
                  icon={Camera} 
                  label="Simulació 3D" 
                  onClick={goToSimulation}
                  active={location.pathname.startsWith('/simulation')}
                />
                <NavButton 
                  icon={BarChart3} 
                  label="Debriefing" 
                  onClick={goToDebriefing}
                  active={location.pathname.startsWith('/debriefing')}
                />
                <NavButton 
                  icon={GraduationCap} 
                  label="Taulell Docent" 
                  onClick={goToTeacher}
                  active={location.pathname.startsWith('/teacher')}
                  className="col-span-2"
                />
              </div>
            </div>

            {/* Accions ràpides */}
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                <Play className="w-3 h-3" />
                Iniciar Missió Directa
              </h4>
              <div className="space-y-1">
                <ActionButton
                  icon={Sparkles}
                  label="Bronze #1: Primera Periapical"
                  onClick={() => startMission('bronze-1')}
                  color="amber"
                />
                <ActionButton
                  icon={Target}
                  label="Plata #1: Aleta de Mossegada"
                  onClick={() => startMission('silver-1')}
                  color="slate"
                />
                <ActionButton
                  icon={Zap}
                  label="Or #1: Dia Complex"
                  onClick={() => startMission('gold-1')}
                  color="yellow"
                />
              </div>
            </div>

            {/* Accions de reset */}
            <div className="border-t border-slate-700 pt-2">
              <button
                onClick={handleReset}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-red-900/30 hover:bg-red-900/50 border border-red-500/30 text-red-400 hover:text-red-300 rounded-lg text-xs transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Complet
              </button>
            </div>

            {/* Advertència */}
            <div className="bg-amber-900/20 border border-amber-500/30 rounded-lg p-2 flex items-start gap-2">
              <AlertTriangle className="w-3 h-3 text-amber-400 mt-0.5 flex-shrink-0" />
              <p className="text-[10px] text-amber-300/80">
                Aquest panell només és visible en mode desenvolupador. 
                Per al producte final, posa <code className="bg-amber-900/50 px-1 rounded">VITE_DEV_MODE=false</code> al fitxer <code className="bg-amber-900/50 px-1 rounded">.env</code>.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================
// SUBCOMPONENTS
// ============================================

const NavButton: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  active?: boolean;
  className?: string;
}> = ({ icon: Icon, label, onClick, active, className = '' }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-all ${className} ${
      active 
        ? 'bg-clinical-blue text-white shadow-lg shadow-clinical-blue/30' 
        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
    }`}
  >
    <Icon className="w-3.5 h-3.5" />
    {label}
  </button>
);

const ActionButton: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  color: 'amber' | 'slate' | 'yellow';
}> = ({ icon: Icon, label, onClick, color }) => {
  const colors = {
    amber: 'bg-amber-900/20 border-amber-500/30 text-amber-300 hover:bg-amber-900/40',
    slate: 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700',
    yellow: 'bg-yellow-900/20 border-yellow-500/30 text-yellow-300 hover:bg-yellow-900/40',
  };

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-2 py-1.5 border rounded-lg text-[11px] font-medium transition-colors ${colors[color]}`}
    >
      <Icon className="w-3 h-3" />
      <span className="flex-1 text-left">{label}</span>
      <ChevronRight className="w-3 h-3 opacity-50" />
    </button>
  );
};
