/**
 * Indicador de fase de la simulació (Fases A, B, C, D)
 */
import React from 'react';
import { Shield, Crosshair, Settings, Image } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface PhaseIndicatorProps {
  currentPhase: 'preparation' | 'positioning' | 'exposure' | 'image' | 'debriefing';
}

const PHASES = [
  { id: 'preparation', icon: Shield, labelKey: 'phase.preparation', color: 'bg-radioprotection-green' },
  { id: 'positioning', icon: Crosshair, labelKey: 'phase.positioning', color: 'bg-clinical-blue' },
  { id: 'exposure', icon: Settings, labelKey: 'phase.exposure', color: 'bg-alert-orange' },
  { id: 'image', icon: Image, labelKey: 'phase.image', color: 'bg-purple-600' },
] as const;

export const PhaseIndicator: React.FC<PhaseIndicatorProps> = ({ currentPhase }) => {
  const { t } = useTranslation();
  
  const currentIndex = PHASES.findIndex(p => p.id === currentPhase);
  
  return (
    <div className="diegetic-panel px-6 py-3">
      <div className="flex items-center gap-2">
        {PHASES.map((phase, index) => {
          const Icon = phase.icon;
          const isActive = phase.id === currentPhase;
          const isCompleted = index < currentIndex;
          
          return (
            <React.Fragment key={phase.id}>
              <div
                className={`flex items-center gap-2 px-3 py-1 rounded-md transition-all ${
                  isActive
                    ? `${phase.color} text-white scale-110`
                    : isCompleted
                    ? 'bg-slate-600 text-slate-300'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-xs font-medium hidden md:inline">
                  {t(phase.labelKey)}
                </span>
                {isCompleted && <span className="text-xs">✓</span>}
              </div>
              {index < PHASES.length - 1 && (
                <div
                  className={`w-8 h-0.5 ${
                    isCompleted || isActive ? 'bg-slate-400' : 'bg-slate-700'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
