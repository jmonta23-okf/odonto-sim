/**
 * PreClinicalPhase.tsx (Component)
 * Orquestrador de la fase pre-clínica amb 6 tabs
 * 
 * Integra tots els components d'anamnesi en un flux coherent:
 * 1. Història Clínica (RA4)
 * 2. Anamnesi (RA4.3)
 * 3. Justificació (RA4 + RA6)
 * 4. Tècnica (RA5.6)
 * 5. Biologia (RA6.1)
 * 6. Normativa (RA6.2)
 * 
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */

import { useState } from 'react';
import { 
  FileText, MessageSquare, Scale, Ruler, Atom, BookOpen,
  CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft, DoorOpen
} from 'lucide-react';
import { ClinicalHistory, ClinicalHistoryData } from './ClinicalHistory';
import { AnamnesisForm } from './AnamnesisForm';
import { JustificationPanel } from './JustificationPanel';
import { TechniqueSelector } from './TechniqueSelector';
import { RadiationBiology } from './RadiationBiology';
import { LegalFramework } from './LegalFramework';

export type TabId = 'hc' | 'anamnesi' | 'justificacio' | 'tecnica' | 'biologia' | 'legal';

interface PreClinicalPhaseProps {
  patient: ClinicalHistoryData;
  clinicalIndication: string;
  xrayType: 'periapical' | 'aleta_mossegada' | 'oclusal';
  toothRegion: string;
  onProceed: (data: PreClinicalData) => void;
  onCancel: () => void;
}

export interface PreClinicalData {
  // Història clínica
  contraindications: string[];
  hasContraindication: boolean;
  // Anamnesi
  anamnesisResponses: Record<string, string | number>;
  // Justificació
  justification: {
    decision: 'apta' | 'no_apta' | 'ajornada' | 'amb_proteccio_extra';
    benefici: number;
    risc: number;
    ratio: number;
    justificationText: string;
  } | null;
  // Tècnica
  technique: 'bisectriu' | 'paralelisme' | null;
  xcpColor: string | null;
  // Teoria
  biologyCompleted: boolean;
  legalCompleted: boolean;
}

interface TabConfig {
  id: TabId;
  label: string;
  icon: any;
  ra: string;
  color: string;
}

const TABS: TabConfig[] = [
  { id: 'hc', label: 'Història Clínica', icon: FileText, ra: 'RA4', color: 'blue' },
  { id: 'anamnesi', label: 'Anamnesi', icon: MessageSquare, ra: 'RA4.3', color: 'teal' },
  { id: 'justificacio', label: 'Justificació', icon: Scale, ra: 'RA4 + RA6', color: 'amber' },
  { id: 'tecnica', label: 'Tècnica RX', icon: Ruler, ra: 'RA5.6', color: 'purple' },
  { id: 'biologia', label: 'Biologia', icon: Atom, ra: 'RA6.1', color: 'cyan' },
  { id: 'legal', label: 'Normativa', icon: BookOpen, ra: 'RA6.2', color: 'indigo' },
];

export function PreClinicalPhase({
  patient,
  clinicalIndication,
  xrayType,
  toothRegion,
  onProceed,
  onCancel,
}: PreClinicalPhaseProps) {
  const [currentTab, setCurrentTab] = useState<TabId>('hc');
  const [data, setData] = useState<PreClinicalData>({
    contraindications: [],
    hasContraindication: false,
    anamnesisResponses: {},
    justification: null,
    technique: null,
    xcpColor: null,
    biologyCompleted: false,
    legalCompleted: false,
  });
  
  const [completedTabs, setCompletedTabs] = useState<Set<TabId>>(new Set());
  
  const markTabCompleted = (tabId: TabId) => {
    setCompletedTabs(prev => new Set([...prev, tabId]));
  };
  
  const updateData = (partial: Partial<PreClinicalData>) => {
    setData(prev => ({ ...prev, ...partial }));
  };
  
  // Determinar si es pot procedir
  const mandatoryTabs: TabId[] = ['hc', 'justificacio', 'tecnica', 'biologia', 'legal'];
  const allMandatoryCompleted = mandatoryTabs.every(tab => completedTabs.has(tab));
  
  // Determinar si el pacient ha estat aprovat
  const patientApproved = data.justification?.decision === 'apta' || 
                         data.justification?.decision === 'amb_proteccio_extra';
  
  const canProceed = allMandatoryCompleted && patientApproved;
  
  // Determinar si hi ha contraindicació crítica
  const hasCriticalIssue = data.justification?.decision === 'no_apta' ||
                          (data.hasContraindication && !patientApproved);
  
  const currentIndex = TABS.findIndex(t => t.id === currentTab);
  
  return (
    <div className="min-h-screen bg-gray-50 overflow-y-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <DoorOpen className="w-7 h-7" />
                Fase Pre-Clínica
              </h1>
              <p className="text-blue-100 text-sm mt-1">
                Avaluació i preparació prèvia a la presa radiogràfica
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-blue-100">Pacient</p>
              <p className="font-bold">{patient.nom} {patient.cognoms}</p>
              <p className="text-xs text-blue-200">NHC: {patient.nhc}</p>
            </div>
          </div>
          
          {/* Barra de progrés */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2 text-sm">
              <span>Progrés de la fase pre-clínica</span>
              <span className="font-bold">{completedTabs.size}/{TABS.length}</span>
            </div>
            <div className="bg-white/20 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-white h-full rounded-full transition-all duration-500"
                style={{ width: `${(completedTabs.size / TABS.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm overflow-x-auto">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-1 overflow-x-auto">
            {TABS.map(tab => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              const isCompleted = completedTabs.has(tab.id);
              const isMandatory = mandatoryTabs.includes(tab.id);
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setCurrentTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    isActive
                      ? `border-${tab.color}-500 text-${tab.color}-700`
                      : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span className="text-xs px-1.5 py-0.5 bg-gray-100 rounded">
                    {tab.ra}
                  </span>
                  {isCompleted && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                  {isMandatory && !isCompleted && (
                    <span className="text-red-500 text-xs font-bold">*</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      
      {/* Alerta de contraindicació */}
      {hasCriticalIssue && (
        <div className="max-w-7xl mx-auto px-6 mt-4">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0" />
              <div>
                <h3 className="font-bold text-red-900">⛔ No es pot procedir</h3>
                <p className="text-sm text-red-800 mt-1">
                  {data.justification?.decision === 'no_apta'
                    ? 'La radiografia està contraindicada per a aquest pacient. Contacta amb l\'odontòleg.'
                    : 'S\'ha detectat una contraindicació que impedeix continuar amb la presa radiogràfica.'}
                </p>
                <button
                  onClick={onCancel}
                  className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm font-medium"
                >
                  Tornar al Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Contingut del tab */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {currentTab === 'hc' && (
          <ClinicalHistory
            patient={patient}
            onComplete={() => markTabCompleted('hc')}
            onDetectContraindication={(has, type) => {
              updateData({ 
                hasContraindication: has,
                contraindications: type ? [type] : [],
              });
            }}
          />
        )}
        
        {currentTab === 'anamnesi' && (
          <AnamnesisForm
            onComplete={() => markTabCompleted('anamnesi')}
            onSave={(responses) => updateData({ anamnesisResponses: responses })}
          />
        )}
        
        {currentTab === 'justificacio' && (
          <JustificationPanel
            patientAge={patient.edat}
            patientSex={patient.sexe}
            gestationalStatus={patient.estatGestacional}
            clinicalIndication={clinicalIndication}
            contraindications={data.contraindications}
            onComplete={(decision) => {
              updateData({ justification: decision });
              markTabCompleted('justificacio');
            }}
          />
        )}
        
        {currentTab === 'tecnica' && (
          <TechniqueSelector
            xrayType={xrayType}
            toothRegion={toothRegion}
            onComplete={(technique, color) => {
              updateData({ technique, xcpColor: color });
              markTabCompleted('tecnica');
            }}
          />
        )}
        
        {currentTab === 'biologia' && (
          <RadiationBiology
            onComplete={() => {
              updateData({ biologyCompleted: true });
              markTabCompleted('biologia');
            }}
          />
        )}
        
        {currentTab === 'legal' && (
          <LegalFramework
            onComplete={() => {
              updateData({ legalCompleted: true });
              markTabCompleted('legal');
            }}
          />
        )}
        
        {/* Navegació entre tabs */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
          <button
            onClick={() => setCurrentTab(TABS[Math.max(0, currentIndex - 1)].id)}
            disabled={currentIndex === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
              currentIndex === 0
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            Anterior
          </button>
          
          <div className="flex items-center gap-4">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              Cancel·lar
            </button>
            
            {currentIndex < TABS.length - 1 ? (
              <button
                onClick={() => setCurrentTab(TABS[currentIndex + 1].id)}
                className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Següent
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => onProceed(data)}
                disabled={!canProceed}
                className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium ${
                  canProceed
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <DoorOpen className="w-4 h-4" />
                {canProceed 
                  ? 'Procedir al Gabinet' 
                  : `Completa tots els apartats (${completedTabs.size}/${mandatoryTabs.length})`}
              </button>
            )}
          </div>
        </div>
        
        {/* Llegenda */}
        <div className="mt-4 text-xs text-gray-500 flex items-center gap-4">
          <span className="flex items-center gap-1">
            <span className="text-red-500 font-bold">*</span> Apartat obligatori
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-green-600" /> Completat
          </span>
        </div>
      </div>
    </div>
  );
}
