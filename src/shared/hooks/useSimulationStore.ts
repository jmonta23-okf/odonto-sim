/**
 * Store principal de la simulació (Zustand)
 * Gestiona l'estat global del simulador de radiodiagnòstic dental
 * 
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */
import { create } from 'zustand';
import {
  ClinicalScenario,
  ExposureSettings,
  LearningAnalytics,
  PatientAvatar,
  RadiographicImage,
  RadioprotectionChecklist,
  SimulationMode,
  XRayUnit,
  RadiographicError,
  ReceptorSize,
  RadiographicTechnique,
} from '@/types';
import type { PreClinicalData } from '@/modules/anamnesis/PreClinicalPhase';
import type { MissionDifficulty } from '@/types';
import { createSandboxScenario, SANDBOX_ALIAS } from '@/data/sandboxScenario';
import { generateRadiographicImage } from '@/modules/xray-engine/XRayEngine';

export interface SimulationState {
  // ============================================
  // IDENTITAT DE L'ESTUDIANT
  // ============================================
  studentName: string | null;
  setStudentName: (name: string) => void;
  
  // ============================================
  // FASE PRE-CLÍNICA (RA4, RA5.6, RA6.1, RA6.2)
  // ============================================
  preClinicalData: PreClinicalData | null;
  setPreClinicalData: (data: PreClinicalData) => void;
  
  // ============================================
  // FASE PREPARACIÓ DEL GABINET (RA1, RA2, RA3, RA7)
  // ============================================
  preparationScores: {
    equipment: { score: number; completed: boolean } | null;
    sterilization: { score: number; completed: boolean } | null;
    emotional: { score: number; completed: boolean } | null;
    ohs: { score: number; completed: boolean } | null;
  };
  setPreparationScore: (phase: 'equipment' | 'sterilization' | 'emotional' | 'ohs', score: number) => void;
  
  // ============================================
  // ESTAT DE LA SIMULACIÓ
  // ============================================
  currentSessionId: string | null;
  simulationMode: SimulationMode;
  currentPhase: 'preparation' | 'positioning' | 'exposure' | 'image' | 'debriefing';
  isRunning: boolean;
  isPaused: boolean;
  startTime: Date | null;
  
  // ============================================
  // ESCENARI CLÍNIC
  // ============================================
  scenario: ClinicalScenario | null;
  /** Alias de scenario per compatibilitat amb components existents */
  currentScenario: ClinicalScenario | null;
  patient: PatientAvatar | null;
  xrayUnit: XRayUnit | null;
  
  // ============================================
  // POSICIONAMENT
  // ============================================
  angulation: {
    vertical: number;
    horizontal: number;
  };
  centering: {
    deviationX: number;
    deviationY: number;
  };
  receptorSize: ReceptorSize;
  technique: RadiographicTechnique;
  receptorPlaced: boolean;
  patientComfort: number;
  
  // ============================================
  // EXPOSICIÓ
  // ============================================
  exposureSettings: ExposureSettings;
  isFiring: boolean;
  /** Nombre real d'exposicions (dispars) fets en aquesta sessió */
  exposureAttempts: number;
  
  // ============================================
  // RADIOPROTECCIÓ
  // ============================================
  radioprotection: RadioprotectionChecklist;
  criticalErrors: string[];
  
  // ============================================
  // IMATGE GENERADA
  // ============================================
  generatedImage: RadiographicImage | null;
  detectedErrors: RadiographicError[];
  
  // ============================================
  // AVALUACIÓ
  // ============================================
  analytics: LearningAnalytics | null;
  showIdealBeam: boolean;
  
  // ============================================
  // ACCIONS
  // ============================================
  startSession: (scenario: ClinicalScenario) => void;
  /**
   * Pràctica ràpida 3D (/sandbox): arrenca una sessió en mode 'free' amb un
   * escenari real, sense fase pre-clínica ni preparació, a la Fase A del box.
   */
  startSandboxSession: (tier?: MissionDifficulty) => void;
  endSession: () => void;
  setPhase: (phase: SimulationState['currentPhase']) => void;
  
  setVerticalAngulation: (degrees: number) => void;
  setHorizontalAngulation: (degrees: number) => void;
  setCentering: (x: number, y: number) => void;
  setReceptorSize: (size: ReceptorSize) => void;
  setTechnique: (technique: RadiographicTechnique) => void;
  placeReceptor: (placed: boolean) => void;
  updatePatientComfort: (comfort: number) => void;
  
  setExposureSettings: (settings: Partial<ExposureSettings>) => void;
  fireExposure: () => void;
  
  setRadioprotection: (checklist: Partial<RadioprotectionChecklist>) => void;
  addCriticalError: (error: string) => void;
  clearCriticalErrors: () => void;
  
  setShowIdealBeam: (show: boolean) => void;
  setAnalytics: (analytics: LearningAnalytics) => void;
  
  resetSimulation: () => void;
}

const initialState = {
  studentName: null as string | null,
  preClinicalData: null as PreClinicalData | null,
  preparationScores: {
    equipment: null,
    sterilization: null,
    emotional: null,
    ohs: null,
  } as SimulationState['preparationScores'],
  currentSessionId: null as string | null,
  simulationMode: SimulationMode.Tutorial,
  currentPhase: 'preparation' as const,
  isRunning: false,
  isPaused: false,
  startTime: null as Date | null,
  
  scenario: null as ClinicalScenario | null,
  currentScenario: null as ClinicalScenario | null,
  patient: null as PatientAvatar | null,
  xrayUnit: null as XRayUnit | null,
  
  angulation: {
    vertical: 0,
    horizontal: 0,
  },
  centering: {
    deviationX: 0,
    deviationY: 0,
  },
  receptorSize: ReceptorSize.Size2,
  technique: RadiographicTechnique.BisectingAngle,
  receptorPlaced: false,
  patientComfort: 100,
  
  exposureSettings: {
    kV: 70,
    mA: 8,
    time: 0.2,
    calculatedDose: 0,
    exposureIndex: 0,
  },
  exposureAttempts: 0,
  isFiring: false,
  
  radioprotection: {
    patientProtection: {
      leadApronPlaced: false,
      thyroidCollarPlaced: false,
      pregnancyChecked: false,
    },
    operatorProtection: {
      inSafeZone: false,
      doorClosed: false,
    },
    environmentalSafety: {
      xrayUnitCalibrated: true,
      signageVisible: true,
    },
  },
  criticalErrors: [] as string[],
  
  generatedImage: null as RadiographicImage | null,
  detectedErrors: [] as RadiographicError[],
  
  analytics: null as LearningAnalytics | null,
  showIdealBeam: false,
};

export const useSimulationStore = create<SimulationState>((set, get) => ({
  ...initialState,
  
  // ============================================
  // STUDENT IDENTITY
  // ============================================
  setStudentName: (name) => {
    set({ studentName: name });
    try {
      localStorage.setItem('odontosim_student_name', name);
    } catch (error) {
      console.warn('No s\'ha pogut guardar el nom de l\'estudiant:', error);
    }
  },
  
  // ============================================
  // PRE-CLINICAL DATA
  // ============================================
  setPreClinicalData: (data) => set({ preClinicalData: data }),
  
  setPreparationScore: (phase, score) => set({
    preparationScores: {
      ...get().preparationScores,
      [phase]: { score, completed: true },
    }
  }),
  
  // ============================================
  // SESSION MANAGEMENT
  // ============================================
  startSession: (scenario) => {
    console.log('[ODONTO-SIM] Iniciant sessió amb escenari:', scenario.id, scenario.title);
    set({
      currentSessionId: `session_${Date.now()}`,
      scenario,
      currentScenario: scenario,
      patient: scenario.patient,
      xrayUnit: scenario.xrayUnit,
      isRunning: true,
      startTime: new Date(),
      currentPhase: 'preparation',
      angulation: {
        vertical: 0,
        horizontal: 0,
      },
      centering: {
        deviationX: 0,
        deviationY: 0,
      },
      receptorSize: scenario.optimalSettings.receptorSize,
      technique: scenario.optimalSettings.technique,
      exposureSettings: { ...scenario.optimalSettings.exposure, calculatedDose: 0, exposureIndex: 0 },
      exposureAttempts: 0,
      radioprotection: { ...initialState.radioprotection },
      criticalErrors: [],
      generatedImage: null,
      detectedErrors: [],
      preClinicalData: null,
    });
  },

  // ============================================
  // PRÀCTICA RÀPIDA 3D (/sandbox)
  // ============================================
  startSandboxSession: (tier = 'bronze') => {
    const scenario = createSandboxScenario(tier);

    // Si no hi ha àlies, se n'assigna un de genèric perquè no aparegui el modal
    if (!get().studentName) {
      get().setStudentName(SANDBOX_ALIAS);
    }

    set({
      currentSessionId: `session_sandbox_${Date.now()}`,
      scenario,
      currentScenario: scenario,
      patient: scenario.patient,
      xrayUnit: scenario.xrayUnit,
      simulationMode: SimulationMode.Free,
      currentPhase: 'preparation', // Fase A del box: Radioprotecció
      isRunning: true,
      isPaused: false,
      startTime: new Date(),
      angulation: { vertical: 0, horizontal: 0 },
      centering: { deviationX: 0, deviationY: 0 },
      receptorSize: scenario.optimalSettings.receptorSize,
      technique: scenario.optimalSettings.technique,
      receptorPlaced: false,
      patientComfort: 100,
      exposureSettings: { ...scenario.optimalSettings.exposure, calculatedDose: 0, exposureIndex: 0 },
      isFiring: false,
      exposureAttempts: 0,
      radioprotection: { ...initialState.radioprotection },
      criticalErrors: [],
      generatedImage: null,
      detectedErrors: [],
      // Fase pre-clínica omesa: no hi ha dades pre-clíniques (simulationOnly)
      preClinicalData: null,
      preparationScores: {
        equipment: null,
        sterilization: null,
        emotional: null,
        ohs: null,
      },
      analytics: null,
      showIdealBeam: false,
    });
  },
  
  endSession: () => {
    const state = get();
    if (state.currentSessionId) {
      set({
        isRunning: false,
        currentPhase: 'debriefing',
      });
    }
  },
  
  setPhase: (phase) => set({ currentPhase: phase }),
  
  // ============================================
  // POSITIONING
  // ============================================
  setVerticalAngulation: (degrees) => {
    const clamped = Math.max(-30, Math.min(60, degrees));
    set({ angulation: { ...get().angulation, vertical: clamped } });
  },
  
  setHorizontalAngulation: (degrees) => {
    const clamped = Math.max(-45, Math.min(45, degrees));
    set({ angulation: { ...get().angulation, horizontal: clamped } });
  },
  
  setCentering: (x, y) => set({
    centering: { deviationX: x, deviationY: y }
  }),
  
  setReceptorSize: (size) => set({ receptorSize: size }),
  
  setTechnique: (technique) => set({ technique }),
  
  placeReceptor: (placed) => set({ receptorPlaced: placed }),
  
  updatePatientComfort: (comfort) => set({
    patientComfort: Math.max(0, Math.min(100, comfort))
  }),
  
  // ============================================
  // EXPOSURE
  // ============================================
  setExposureSettings: (settings) => {
    const current = get().exposureSettings;
    const updated = { ...current, ...settings };
    updated.calculatedDose = (updated.kV * updated.mA * updated.time) / 1000;
    updated.exposureIndex = Math.round(updated.calculatedDose * 100);
    set({ exposureSettings: updated });
  },
  
  fireExposure: async () => {
    const state = get();
    
    if (!state.radioprotection.operatorProtection.inSafeZone) {
      set({
        criticalErrors: [
          ...state.criticalErrors,
          'ERROR CRÍTIC: Exposició de l\'operador a radiació ionitzant (RA6-6.4)'
        ]
      });
      return;
    }
    
    if (!state.radioprotection.patientProtection.leadApronPlaced ||
        !state.radioprotection.patientProtection.thyroidCollarPlaced) {
      set({
        criticalErrors: [
          ...state.criticalErrors,
          'ADVERTÈNCIA: Pacient sense protecció radiològica completa'
        ]
      });
    }
    
    set({
      isFiring: true,
      currentPhase: 'image',
      exposureAttempts: state.exposureAttempts + 1,
    });

    await new Promise(resolve => setTimeout(resolve, 1500));

    try {
      const image = await generateRadiographicImage(state);

      set({
        generatedImage: image,
        detectedErrors: image.detectedErrors,
        isFiring: false,
      });
    } catch (error) {
      console.error('[ODONTO-SIM] Error generant imatge radiogràfica:', error);
      set({ isFiring: false });
    }
  },
  
  // ============================================
  // RADIOPROTECTION
  // ============================================
  setRadioprotection: (checklist) => set({
    radioprotection: {
      ...get().radioprotection,
      patientProtection: {
        ...get().radioprotection.patientProtection,
        ...checklist.patientProtection,
      },
      operatorProtection: {
        ...get().radioprotection.operatorProtection,
        ...checklist.operatorProtection,
      },
      environmentalSafety: {
        ...get().radioprotection.environmentalSafety,
        ...checklist.environmentalSafety,
      },
    }
  }),
  
  addCriticalError: (error) => set({
    criticalErrors: [...get().criticalErrors, error]
  }),
  
  clearCriticalErrors: () => set({ criticalErrors: [] }),
  
  // ============================================
  // EVALUATION
  // ============================================
  setShowIdealBeam: (show) => set({ showIdealBeam: show }),
  
  setAnalytics: (analytics) => set({ analytics }),
  
  // ============================================
  // RESET (Preserva la identitat de l'estudiant)
  // ============================================
  resetSimulation: () => {
    const currentStudentName = get().studentName;
    set({
      ...initialState,
      studentName: currentStudentName, // Preservar nom de l'estudiant!
    });
  },
}));
