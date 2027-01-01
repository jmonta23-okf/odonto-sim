/**
 * Store principal de la simulació (Zustand)
 * Gestiona l'estat global del simulador de radiodiagnòstic dental
 * 
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-SA 4.0 (continguts)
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
import {
  FMX_SLOTS,
  getDefaultAngulationForTooth,
  isImageCorrectForSlot,
  resolveFmxSlotId,
  synthesizeFmxReferenceImage,
} from '@/modules/fmx/fmxConfig';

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
  imageHistory: RadiographicImage[];
  detectedErrors: RadiographicError[];
  
  // ============================================
  // AVALUACIÓ
  // ============================================
  analytics: LearningAnalytics | null;
  showIdealBeam: boolean;
  selfEvaluations: Record<string, { verdict: 'apt' | 'limited' | 'not_apt'; correct: boolean; reason?: string }>;
  diagnosticScores: Record<string, { hits: number; misses: number; falsePositives: number; totalZones: number; accuracy: number; normalConfirmed?: boolean }>;

  // ============================================
  // SÈRIE RADIOGRÀFICA COMPLETA (FMX · 18 PLAQUES)
  // ============================================
  fmxAssignments: Record<string, RadiographicImage>;
  fmxReferenceIds: Record<string, boolean>;
  fmxCheckResult: {
    checked: boolean;
    correctCount: number;
    wrongSlotIds: string[];
    totalFilled: number;
  } | null;
  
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
  removeCriticalError: (error: string) => void;
  clearCriticalErrors: () => void;
  
  setShowIdealBeam: (show: boolean) => void;
  setAnalytics: (analytics: LearningAnalytics) => void;
  saveSelfEvaluation: (imageId: string, verdict: 'apt' | 'limited' | 'not_apt', correct: boolean, reason?: string) => void;
  saveDiagnosticScore: (
    imageId: string,
    score: { hits: number; misses: number; falsePositives: number; totalZones: number; accuracy: number; normalConfirmed?: boolean }
  ) => void;

  // Accions FMX i Odontograma (Bloc 7)
  swapFmxSlots: (slotA: string, slotB: string) => void;
  shuffleFmxSlots: () => void;
  autoOrderFmxSlots: () => void;
  checkFmxMounting: () => void;
  fillMissingFmxSlots: () => void;
  openImageInViewer: (image: RadiographicImage) => void;
  setActiveTargetTooth: (fdi: string, technique?: RadiographicTechnique) => void;
  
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
  imageHistory: [] as RadiographicImage[],
  detectedErrors: [] as RadiographicError[],
  
  analytics: null as LearningAnalytics | null,
  showIdealBeam: false,
  selfEvaluations: {} as Record<string, { verdict: 'apt' | 'limited' | 'not_apt'; correct: boolean; reason?: string }>,
  diagnosticScores: {} as Record<string, { hits: number; misses: number; falsePositives: number; totalZones: number; accuracy: number; normalConfirmed?: boolean }>,
  fmxAssignments: {} as Record<string, RadiographicImage>,
  fmxReferenceIds: {} as Record<string, boolean>,
  fmxCheckResult: null as SimulationState['fmxCheckResult'],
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
      simulationMode: scenario.simulationMode,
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
      imageHistory: [],
      detectedErrors: [],
      selfEvaluations: {},
      diagnosticScores: {},
      fmxAssignments: {},
      fmxReferenceIds: {},
      fmxCheckResult: null,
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
      imageHistory: [],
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
      selfEvaluations: {},
      diagnosticScores: {},
      fmxAssignments: {},
      fmxReferenceIds: {},
      fmxCheckResult: null,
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
      const image = await generateRadiographicImage(state, state.patientComfort);
      const current = get();
      const nextHistory = [...current.imageHistory, image].slice(-6);
      const slotId = resolveFmxSlotId(image.metadata.tooth, image.metadata.technique);
      const nextAssignments = slotId
        ? { ...current.fmxAssignments, [slotId]: image }
        : current.fmxAssignments;
      const nextRefs = { ...current.fmxReferenceIds };
      if (slotId) {
        delete nextRefs[slotId];
      }

      set({
        generatedImage: image,
        imageHistory: nextHistory,
        detectedErrors: image.detectedErrors,
        fmxAssignments: nextAssignments,
        fmxReferenceIds: nextRefs,
        fmxCheckResult: null,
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
  setRadioprotection: (checklist) => {
    const prev = get();
    const nextChecklist: RadioprotectionChecklist = {
      ...prev.radioprotection,
      patientProtection: {
        ...prev.radioprotection.patientProtection,
        ...checklist.patientProtection,
      },
      operatorProtection: {
        ...prev.radioprotection.operatorProtection,
        ...checklist.operatorProtection,
      },
      environmentalSafety: {
        ...prev.radioprotection.environmentalSafety,
        ...checklist.environmentalSafety,
      },
    };

    let nextErrors = prev.criticalErrors;
    if (nextChecklist.operatorProtection.inSafeZone) {
      nextErrors = nextErrors.filter(
        (err) =>
          !err.toLowerCase().includes('zona segura') &&
          !err.toLowerCase().includes('zona calenta') &&
          !err.toLowerCase().includes("exposició de l'operador")
      );
    }
    if (
      nextChecklist.patientProtection.leadApronPlaced &&
      nextChecklist.patientProtection.thyroidCollarPlaced
    ) {
      nextErrors = nextErrors.filter(
        (err) => !err.toLowerCase().includes('protecció radiològica completa')
      );
    }

    set({
      radioprotection: nextChecklist,
      criticalErrors: nextErrors,
    });
  },
  
  addCriticalError: (error) => {
    const current = get().criticalErrors;
    if (current.includes(error)) return;
    set({ criticalErrors: [...current, error] });
  },

  removeCriticalError: (error) => set({
    criticalErrors: get().criticalErrors.filter((e) => e !== error),
  }),
  
  clearCriticalErrors: () => set({ criticalErrors: [] }),
  
  // ============================================
  // EVALUATION
  // ============================================
  setShowIdealBeam: (show) => set({ showIdealBeam: show }),
  
  setAnalytics: (analytics) => set({ analytics }),

  saveSelfEvaluation: (imageId, verdict, correct, reason) =>
    set({
      selfEvaluations: {
        ...get().selfEvaluations,
        [imageId]: { verdict, correct, reason },
      },
    }),

  saveDiagnosticScore: (imageId, score) =>
    set({
      diagnosticScores: {
        ...get().diagnosticScores,
        [imageId]: score,
      },
    }),

  // ============================================
  // SÈRIE FMX (18 PLAQUES) I ODONTOGRAMA
  // ============================================
  swapFmxSlots: (slotA, slotB) => {
    if (slotA === slotB) return;
    const { fmxAssignments, fmxReferenceIds } = get();
    const nextA = { ...fmxAssignments };
    const nextR = { ...fmxReferenceIds };
    const imgA = fmxAssignments[slotA];
    const imgB = fmxAssignments[slotB];
    const refA = Boolean(fmxReferenceIds[slotA]);
    const refB = Boolean(fmxReferenceIds[slotB]);

    if (imgB) {
      nextA[slotA] = imgB;
      if (refB) nextR[slotA] = true;
      else delete nextR[slotA];
    } else {
      delete nextA[slotA];
      delete nextR[slotA];
    }

    if (imgA) {
      nextA[slotB] = imgA;
      if (refA) nextR[slotB] = true;
      else delete nextR[slotB];
    } else {
      delete nextA[slotB];
      delete nextR[slotB];
    }

    set({ fmxAssignments: nextA, fmxReferenceIds: nextR, fmxCheckResult: null });
  },

  shuffleFmxSlots: () => {
    const { fmxAssignments, fmxReferenceIds } = get();
    const entries = Object.entries(fmxAssignments);
    if (entries.length < 2) return;
    const slotIds = entries.map(([id]) => id);
    const items = entries.map(([id, image]) => ({
      image,
      isRef: Boolean(fmxReferenceIds[id]),
    }));

    // Mescla determinista estil Fisher-Yates assegurant que almenys alguna placa canvia de lloc
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    if (entries.every(([id], idx) => items[idx].image.id === fmxAssignments[id]?.id)) {
      const first = items.shift();
      if (first) items.push(first);
    }

    const nextA: Record<string, RadiographicImage> = {};
    const nextR: Record<string, boolean> = {};
    slotIds.forEach((slotId, idx) => {
      nextA[slotId] = items[idx].image;
      if (items[idx].isRef) nextR[slotId] = true;
    });

    set({ fmxAssignments: nextA, fmxReferenceIds: nextR, fmxCheckResult: null });
  },

  autoOrderFmxSlots: () => {
    const { fmxAssignments, fmxReferenceIds } = get();
    const nextA: Record<string, RadiographicImage> = {};
    const nextR: Record<string, boolean> = {};
    const leftovers: Array<{ image: RadiographicImage; isRef: boolean }> = [];

    for (const [slotId, image] of Object.entries(fmxAssignments)) {
      const ideal = resolveFmxSlotId(image.metadata.tooth, image.metadata.technique);
      const isRef = Boolean(fmxReferenceIds[slotId]);
      if (ideal && !nextA[ideal]) {
        nextA[ideal] = image;
        if (isRef) nextR[ideal] = true;
      } else {
        leftovers.push({ image, isRef });
      }
    }

    for (const item of leftovers) {
      const freeSlot = FMX_SLOTS.find((s) => !nextA[s.id]);
      if (freeSlot) {
        nextA[freeSlot.id] = item.image;
        if (item.isRef) nextR[freeSlot.id] = true;
      }
    }

    set({ fmxAssignments: nextA, fmxReferenceIds: nextR, fmxCheckResult: null });
  },

  checkFmxMounting: () => {
    const { fmxAssignments } = get();
    const wrongSlotIds: string[] = [];
    let correctCount = 0;
    let totalFilled = 0;

    for (const slot of FMX_SLOTS) {
      const img = fmxAssignments[slot.id];
      if (!img) continue;
      totalFilled++;
      if (isImageCorrectForSlot(img, slot)) {
        correctCount++;
      } else {
        wrongSlotIds.push(slot.id);
      }
    }

    set({
      fmxCheckResult: {
        checked: true,
        correctCount,
        wrongSlotIds,
        totalFilled,
      },
    });
  },

  fillMissingFmxSlots: () => {
    const { patient, currentSessionId, fmxAssignments, fmxReferenceIds } = get();
    if (!patient) return;
    const nextA = { ...fmxAssignments };
    const nextR = { ...fmxReferenceIds };
    const sessId = currentSessionId || `session_${Date.now()}`;

    for (const slot of FMX_SLOTS) {
      if (!nextA[slot.id]) {
        nextA[slot.id] = synthesizeFmxReferenceImage(slot, patient, sessId);
        nextR[slot.id] = true;
      }
    }

    set({ fmxAssignments: nextA, fmxReferenceIds: nextR, fmxCheckResult: null });
  },

  openImageInViewer: (image) => {
    set({
      generatedImage: image,
      detectedErrors: image.detectedErrors,
      currentPhase: 'image',
    });
  },

  setActiveTargetTooth: (fdi, techniqueOverride) => {
    const { scenario, technique } = get();
    if (!scenario) return;
    const nextTechnique = techniqueOverride ?? technique;
    const defaults = getDefaultAngulationForTooth(fdi, nextTechnique);
    const requestType =
      nextTechnique === RadiographicTechnique.Bitewing ? 'bitewing' : 'periapical';
    const nextScenario: ClinicalScenario = {
      ...scenario,
      clinicalRequest: {
        ...scenario.clinicalRequest,
        tooth: fdi,
        type: requestType,
        region: defaults.region,
      },
      optimalSettings: {
        ...scenario.optimalSettings,
        technique: nextTechnique,
        angulation: {
          vertical: defaults.vertical,
          horizontal: defaults.horizontal,
        },
      },
    };
    set({
      scenario: nextScenario,
      currentScenario: nextScenario,
      technique: nextTechnique,
      receptorPlaced: false,
      currentPhase: 'positioning',
    });
  },
  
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
