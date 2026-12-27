/**
 * Fase de Preparació del Gabinet i Atenció al Pacient
 * Integra els RA1, RA2, RA3 i RA7 del MP 0732
 * © 2026 Josep Montañà Piqué - CC BY-NC-SA 4.0
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wrench,
  Sparkles,
  Heart,
  Shield,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { EquipmentVerification } from './EquipmentVerification';
import { InstrumentSterilization } from './InstrumentSterilization';
import { PatientEmotionalState } from './PatientEmotionalState';
import { OHSAndEnvironment } from './OHSAndEnvironment';
import { useSimulationStore } from '../../shared/hooks/useSimulationStore';

type PhaseTab = 'equipment' | 'sterilization' | 'emotional' | 'ohs';

interface PhaseScore {
  score: number;
  data: any;
  completed: boolean;
}

interface PreparationPhaseProps {
  onProceedToSimulation: () => void;
}

export function PreparationPhase({ onProceedToSimulation }: PreparationPhaseProps) {
  const navigate = useNavigate();
  const { studentName, setPreparationScore } = useSimulationStore();
  const [activeTab, setActiveTab] = useState<PhaseTab>('equipment');

  const [scores, setScores] = useState<Record<PhaseTab, PhaseScore>>({
    equipment: { score: 0, data: null, completed: false },
    sterilization: { score: 0, data: null, completed: false },
    emotional: { score: 0, data: null, completed: false },
    ohs: { score: 0, data: null, completed: false },
  });

  const handleComplete = (tab: PhaseTab) => (score: number, data: any) => {
    setScores(prev => ({
      ...prev,
      [tab]: { score, data, completed: true },
    }));
    // Guardar la puntuació a l'store global
    setPreparationScore(tab, score);
  };

  const tabs: { id: PhaseTab; label: string; icon: React.ReactNode; ra: string; color: string }[] = [
    {
      id: 'equipment',
      label: 'Equip Dental',
      icon: <Wrench className="w-4 h-4" />,
      ra: 'RA1',
      color: 'blue',
    },
    {
      id: 'sterilization',
      label: 'Esterilització',
      icon: <Sparkles className="w-4 h-4" />,
      ra: 'RA2',
      color: 'emerald',
    },
    {
      id: 'emotional',
      label: 'Estat Emocional',
      icon: <Heart className="w-4 h-4" />,
      ra: 'RA3',
      color: 'pink',
    },
    {
      id: 'ohs',
      label: 'PRL i Ambient',
      icon: <Shield className="w-4 h-4" />,
      ra: 'RA7',
      color: 'amber',
    },
  ];

  const completedPhases = Object.values(scores).filter(s => s.completed).length;
  const allCompleted = completedPhases === 4;
  const averageScore = allCompleted
    ? Math.round(Object.values(scores).reduce((acc, s) => acc + s.score, 0) / 4)
    : 0;

  const handleBackToDashboard = () => {
    navigate('/');
  };

  const handleProceed = () => {
    // Guardar les mètriques al store
    onProceedToSimulation();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBackToDashboard}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Tornar al dashboard"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div>
              <h1 className="font-bold text-slate-900">🔧 Fase de Preparació</h1>
              <p className="text-xs text-slate-500">
                Benvingut/da{studentName ? `, ${studentName}` : ''} · MP 0732
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600">
              Fases: <strong>{completedPhases}/4</strong>
            </span>
            {allCompleted && (
              <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded">
                ✓ Preparat
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Barra de progrés general */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 mb-6">
          <div className="grid grid-cols-4 gap-3">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center p-3 rounded-lg border-2 transition-all ${
                  activeTab === tab.id
                    ? `border-${tab.color}-500 bg-${tab.color}-50`
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${
                  scores[tab.id].completed
                    ? 'bg-emerald-500 text-white'
                    : activeTab === tab.id
                    ? `bg-${tab.color}-100 text-${tab.color}-700`
                    : 'bg-slate-100 text-slate-500'
                }`}>
                  {scores[tab.id].completed ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    tab.icon
                  )}
                </div>
                <span className="text-xs font-medium text-slate-900 text-center">{tab.label}</span>
                <span className="text-[10px] text-slate-500 mt-0.5">{tab.ra}</span>
                {scores[tab.id].completed && (
                  <span className="text-xs font-bold text-emerald-600 mt-1">
                    {scores[tab.id].score}%
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Contingut del tab actiu */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          {activeTab === 'equipment' && (
            <EquipmentVerification
              onComplete={handleComplete('equipment')}
              isCompleted={scores.equipment.completed}
            />
          )}
          {activeTab === 'sterilization' && (
            <InstrumentSterilization
              onComplete={handleComplete('sterilization')}
              isCompleted={scores.sterilization.completed}
            />
          )}
          {activeTab === 'emotional' && (
            <PatientEmotionalState
              onComplete={handleComplete('emotional')}
              isCompleted={scores.emotional.completed}
            />
          )}
          {activeTab === 'ohs' && (
            <OHSAndEnvironment
              onComplete={handleComplete('ohs')}
              isCompleted={scores.ohs.completed}
            />
          )}
        </div>

        {/* Navegació entre tabs */}
        <div className="flex justify-between mt-4">
          <button
            onClick={() => {
              const idx = tabs.findIndex(t => t.id === activeTab);
              if (idx > 0) setActiveTab(tabs[idx - 1].id);
            }}
            disabled={tabs.findIndex(t => t.id === activeTab) === 0}
            className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-4 h-4 inline mr-1" />
            Anterior
          </button>

          {!allCompleted ? (
            <button
              onClick={() => {
                const idx = tabs.findIndex(t => t.id === activeTab);
                if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1].id);
              }}
              disabled={tabs.findIndex(t => t.id === activeTab) === tabs.length - 1}
              className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Següent
              <ArrowRight className="w-4 h-4 inline ml-1" />
            </button>
          ) : (
            <button
              onClick={handleProceed}
              className="px-6 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg text-sm font-medium hover:from-emerald-700 hover:to-teal-700"
            >
              Continuar al Gabinet 3D
              <ChevronRight className="w-4 h-4 inline ml-1" />
            </button>
          )}
        </div>

        {/* Resum final */}
        {allCompleted && (
          <div className="mt-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 rounded-lg p-6">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="font-bold text-emerald-900 text-lg mb-2">
                  🎉 Preparació completa!
                </h3>
                <p className="text-sm text-emerald-800 mb-4">
                  Has completat les 4 fases de preparació amb una nota mitjana de <strong>{averageScore}%</strong>.
                  Pots accedir al gabinet 3D per realitzar l'exploració.
                </p>

                <div className="grid grid-cols-4 gap-3 mb-4">
                  {tabs.map((tab) => (
                    <div key={tab.id} className="bg-white rounded-lg p-3 text-center">
                      <div className="text-xs text-slate-500 mb-1">{tab.ra}</div>
                      <div className={`text-2xl font-bold ${
                        scores[tab.id].score >= 75 ? 'text-emerald-600' : 'text-amber-600'
                      }`}>
                        {scores[tab.id].score}%
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{tab.label}</div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleProceed}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3 px-6 rounded-lg font-medium hover:from-emerald-700 hover:to-teal-700 flex items-center justify-center gap-2"
                >
                  <Wrench className="w-5 h-5" />
                  Accedir al Gabinet Dental 3D
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
