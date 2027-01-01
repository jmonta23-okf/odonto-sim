import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stats } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSimulation } from '@/shared/hooks/SimulationProvider';
import { useTheme } from '@/shared/hooks/themeContext';
import { LanguageSwitcher } from '@/shared/components/LanguageSwitcher';
import { DentalOffice } from '@/modules/environment/DentalOffice';
import { LeadGearRack3D } from '@/modules/environment/LeadGearRack3D';
import { OperatorAvatar3D } from '@/modules/environment/OperatorAvatar3D';
import { ScatterRadiationMap } from '@/modules/environment/ScatterRadiationMap';
import { PatientAvatar3D } from '@/modules/patient-avatar/PatientAvatar3D';
import { resolvePatientAppearance } from '@/modules/patient-avatar/patientAppearance';
import { XRayUnit3D } from '@/modules/xray-engine/XRayUnit3D';
import { PositioningControls } from '@/modules/positioning/PositioningControls';
import { ExposurePanel } from '@/modules/exposure-control/ExposurePanel';
import { RadioprotectionPanel } from '@/modules/radioprotection/RadioprotectionPanel';
import { ImageViewer } from '@/modules/evaluation/ImageViewer';
import { PhaseIndicator } from '@/shared/components/PhaseIndicator';
import { SimulationMode } from '@/types';
import { ErrorOverlay } from '@/shared/components/ErrorOverlay';
import {
  AlertTriangle,
  ArrowLeft,
  Maximize2,
  Minimize2,
  Activity,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Lightbulb,
  RotateCcw,
  Crosshair,
  Radio,
  LayoutGrid,
  ScanLine,
} from 'lucide-react';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
// Odontograma i muntatge FMX (18 plaques) són eines de consulta opcionals:
// es carreguen sota demanda (chunk propi) per alleugerir el bundle inicial.
const OdontogramModal = lazy(() =>
  import('@/modules/fmx/OdontogramModal').then((m) => ({ default: m.OdontogramModal }))
);
const FMXMountModal = lazy(() =>
  import('@/modules/fmx/FMXMountModal').then((m) => ({ default: m.FMXMountModal }))
);

type CameraPresetId = 'overview' | 'face' | 'mouth' | 'safezone';

const CAMERA_PRESETS: Array<{
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}> = [
  { id: 'overview', label: 'Vista ¾', position: [2.4, 1.72, 3.2], target: [0, 1.05, 0] },
  { id: 'face', label: 'Rostre', position: [0.55, 1.38, 1.15], target: [0, 1.28, 0.05] },
  { id: 'mouth', label: 'Boca i con', position: [0.95, 1.26, 0.85], target: [0, 1.24, 0.08] },
  { id: 'safezone', label: 'Zona segura', position: [6.4, 2.0, 2.4], target: [2.2, 1.1, 0] },
];

/** Genera un mapa d'entorn d'estudi PBR (zero dependències externes) */
const StudioEnvironment: React.FC = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    room.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene]);
  return null;
};

/** Controlador de presets de càmera amb interpolació suau */
const CameraRig: React.FC<{
  preset: { position: [number, number, number]; target: [number, number, number] } | null;
  onSettled: () => void;
  disabled?: boolean;
}> = ({ preset, onSettled, disabled = false }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const activeRef = useRef(false);

  useEffect(() => {
    if (!preset) {
      activeRef.current = false;
      return;
    }
    desiredPos.current.set(...preset.position);
    desiredTarget.current.set(...preset.target);
    activeRef.current = true;
  }, [preset]);

  useFrame((_, delta) => {
    if (!activeRef.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 5.5);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.015 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.015
    ) {
      activeRef.current = false;
      onSettled();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!disabled}
      enablePan
      enableZoom
      enableRotate
      minDistance={0.65}
      maxDistance={9}
      maxPolarAngle={Math.PI / 2.04}
      minPolarAngle={0.14}
      target={[0, 1.05, 0]}
      enableDamping
      dampingFactor={0.06}
      onStart={() => {
        if (activeRef.current) {
          activeRef.current = false;
          onSettled();
        }
      }}
    />
  );
};

export const SimulationLayout: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const simulation = useSimulation() as any;
  const { theme, toggleTheme } = useTheme();
  const [showStats, setShowStats] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [anatomicalView, setAnatomicalView] = useState(false);
  const [showScatterMap, setShowScatterMap] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [sexOverride, setSexOverride] = useState<'M' | 'F' | null>(null);
  const [activePresetId, setActivePresetId] = useState<CameraPresetId>('overview');
  const [pendingPreset, setPendingPreset] = useState<{
    position: [number, number, number];
    target: [number, number, number];
  } | null>(null);

  const [showOdontogram, setShowOdontogram] = useState(false);
  const [showFmxMount, setShowFmxMount] = useState(false);
  const [hoverHint, setHoverHint] = useState<string | null>(null);
  const [isDraggingHead, setIsDraggingHead] = useState(false);

  const {
    currentPhase,
    isFiring,
    criticalErrors,
    showIdealBeam,
    scenario,
    patient,
    fmxAssignments,
  } = simulation;
  const fmxCount = Object.keys(fmxAssignments).length;

  useEffect(() => {
    if (currentPhase === 'debriefing') {
      navigate('/debriefing');
    }
  }, [currentPhase, navigate]);

  useEffect(() => {
    if (!scenario) {
      navigate('/');
    }
  }, [scenario, navigate]);

  // Reiniciar sobreescriptura quan canvia el pacient
  useEffect(() => {
    setSexOverride(null);
  }, [patient?.id]);

  const confirmExit = () => {
    setShowExitConfirm(false);
    simulation.resetSimulation();
    navigate('/');
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleSelectPreset = (id: CameraPresetId) => {
    const found = CAMERA_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setActivePresetId(id);
    setPendingPreset({ position: found.position, target: found.target });
  };

  // Dreceres de teclat del gabinet 3D: 1-4 càmeres, A vista anatòmica, G feix ideal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (showOdontogram || showFmxMount) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === '1' || event.key === '2' || event.key === '3' || event.key === '4') {
        const idx = Number(event.key) - 1;
        const preset = CAMERA_PRESETS[idx];
        if (preset) {
          event.preventDefault();
          handleSelectPreset(preset.id);
        }
        return;
      }

      const lower = event.key.toLowerCase();
      if (lower === 'a') {
        event.preventDefault();
        setAnatomicalView((v) => !v);
      } else if (lower === 'g' && simulation.simulationMode !== SimulationMode.Exam) {
        event.preventDefault();
        simulation.setShowIdealBeam?.(!showIdealBeam);
      } else if (lower === 's' && simulation.simulationMode !== SimulationMode.Exam) {
        event.preventDefault();
        setShowScatterMap((v) => !v);
      } else if (event.key === 'Escape' && criticalErrors.length > 0) {
        simulation.clearCriticalErrors?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIdealBeam, criticalErrors.length, simulation, showOdontogram, showFmxMount]);

  if (!scenario || !patient) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#F4F6F9] dark:bg-[#0B1220] gap-3">
        <div className="animate-spin w-10 h-10 border-2 border-[#2E5F7A] border-t-transparent rounded-full" />
        <p className="text-sm text-slate-600 dark:text-slate-400">{t('sim.preparing3d')}</p>
      </div>
    );
  }

  const resolvedAppearance = resolvePatientAppearance(patient, sexOverride);
  const isQuickPractice =
    scenario.simulationMode === SimulationMode.Free && !simulation.preClinicalData;
  const panelStickyClass = isQuickPractice
    ? 'lg:top-[96px] lg:h-[calc(100vh-96px)]'
    : 'lg:top-[64px] lg:h-[calc(100vh-64px)]';

  const bgHex = theme === 'dark' ? '#162133' : '#DCE4ED';

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 h-16 px-4 bg-white dark:bg-[#0B1220] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('sim.exit')}</span>
          </button>

          <div className="min-w-0 hidden sm:block">
            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              {patient.name}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
              {patient.age} anys · {resolvedAppearance.isFemale ? 'Dona' : 'Home'} · {patient.type}
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <PhaseIndicator currentPhase={currentPhase} />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {criticalErrors.length > 0 && (
            <div className="bg-[#DC2626] text-white px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{criticalErrors.length} error(s)</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowOdontogram(true)}
            title="Obrir odontograma FDI interactiu"
            aria-label="Obrir odontograma FDI"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5 text-[#2E5F7A] dark:text-sky-300" aria-hidden="true" />
            <span className="hidden md:inline">{t('sim.odontogram')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFmxMount(true)}
            title="Obrir sèrie radiogràfica completa FMX (18 plaques)"
            aria-label={`Obrir muntatge FMX (${fmxCount} de 18 plaques)`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#0F766E] dark:text-teal-300" aria-hidden="true" />
            <span className="hidden md:inline">{t('sim.fmx')}</span>
            <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
              {fmxCount}/18
            </span>
          </button>

          <LanguageSwitcher compact />

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Mode clínic clar' : 'Mode radiològic fosc'}
            aria-label="Canviar tema"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setShowStats((s) => !s)}
            title="Estadístiques de rendiment 3D"
            aria-label="Mostrar rendiment"
            aria-pressed={showStats}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              showStats
                ? 'border-[#2E5F7A] bg-[#2E5F7A]/10 text-[#2E5F7A] dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Sortir de pantalla completa' : 'Pantalla completa'}
            aria-label="Pantalla completa"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </header>

      {isQuickPractice && (
        <div className="shrink-0 h-8 flex items-center justify-center gap-3 border-b border-teal-200 dark:border-teal-900/60 bg-teal-50 dark:bg-teal-950/40 px-4 text-xs text-teal-900 dark:text-teal-200">
          <span>{t('sim.quickBanner')}</span>
          <button
            type="button"
            onClick={confirmExit}
            className="font-semibold underline underline-offset-2 hover:text-teal-700 dark:hover:text-teal-100 cursor-pointer whitespace-nowrap"
          >
            {t('sim.backHome')}
          </button>
        </div>
      )}

      {/* Main Three-Zone Clinical Workstation */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Control Deck */}
        <aside
          className={`w-full lg:w-[380px] lg:sticky ${panelStickyClass} overflow-y-auto scrollbar-thin border-r border-slate-200 dark:border-slate-800 bg-[#0F172A] text-slate-100 order-2 lg:order-1`}
        >
          <div className="p-3.5">
            {currentPhase === 'preparation' && <RadioprotectionPanel />}
            {currentPhase === 'positioning' && <PositioningControls />}
            {currentPhase === 'exposure' && <ExposurePanel />}
            {currentPhase === 'image' && <ImageViewer />}
          </div>
        </aside>

        {/* Central 3D Operatory Stage */}
        <section
          aria-label="Escena 3D del gabinet dental"
          className="flex-1 relative bg-[#DCE4ED] dark:bg-[#162133] min-h-[520px] lg:min-h-[calc(100vh-64px)] order-1 lg:order-2 overflow-hidden"
        >
          {contextLost ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
              <AlertTriangle className="w-10 h-10 text-amber-600 mb-3" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                El context gràfic 3D s&apos;ha interromput
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-sm">
                Pots recarregar l&apos;escena per continuar posicionant el braç de raigs X.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#2E5F7A] text-white cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Recarregar vista 3D
              </button>
            </div>
          ) : (
            <Canvas
              shadows
              gl={{
                antialias: true,
                alpha: false,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.06,
              }}
              onCreated={({ gl }) => {
                gl.outputColorSpace = THREE.SRGBColorSpace;
                const canvas = gl.domElement;
                canvas.addEventListener('webglcontextlost', (e) => {
                  e.preventDefault();
                  setContextLost(true);
                });
                canvas.addEventListener('webglcontextrestored', () => {
                  setContextLost(false);
                });
              }}
              className="w-full h-full"
              dpr={[1, 2]}
            >
              <PerspectiveCamera
                makeDefault
                position={[2.4, 1.72, 3.2]}
                fov={40}
                near={0.08}
                far={55}
              />

              <StudioEnvironment />
              <CameraRig
                preset={pendingPreset}
                onSettled={() => setPendingPreset(null)}
                disabled={isDraggingHead}
              />

              <color attach="background" args={[bgHex]} />
              <fog attach="fog" args={[bgHex, 9, 22]} />

              {/* Il·luminació d'estudi clínica (warm key / cool fill / rim) */}
              <hemisphereLight args={['#EEF5FC', '#A9B6C4', 0.72]} />
              <directionalLight
                position={[3.2, 5.2, 3.4]}
                intensity={1.55}
                color="#FFF8F0"
                castShadow
                shadow-mapSize={[1024, 1024]}
                shadow-bias={-0.0005}
                shadow-normalBias={0.02}
                shadow-camera-near={0.5}
                shadow-camera-far={20}
                shadow-camera-left={-5.5}
                shadow-camera-right={5.5}
                shadow-camera-top={5.5}
                shadow-camera-bottom={-5.5}
              />
              {/* Farciment lateral suau */}
              <pointLight
                position={[-2.8, 2.5, 2.4]}
                intensity={5.5}
                color="#FFF4E4"
                distance={9}
                decay={2}
              />
              {/* Contral·lum freda per separar el perfil del pacient */}
              <pointLight
                position={[1.8, 2.3, -3.2]}
                intensity={6.0}
                color="#DCEBFF"
                distance={9}
                decay={2}
              />

              <Suspense fallback={null}>
                <DentalOffice onHoverHint={setHoverHint} />
                <LeadGearRack3D onHoverHint={setHoverHint} />
                <ScatterRadiationMap visible={showScatterMap} />
                <OperatorAvatar3D />
                <PatientAvatar3D
                  translucent={anatomicalView}
                  sexOverride={sexOverride}
                  onHoverHint={setHoverHint}
                />
                <XRayUnit3D
                  showIdealBeam={showIdealBeam}
                  onHoverHint={setHoverHint}
                  onDragChange={setIsDraggingHead}
                />
              </Suspense>

              {showStats && <Stats />}
            </Canvas>
          )}

          {/* Contextual 3D Interaction Tooltip (solid surface, no backdrop-filter over WebGL) */}
          {hoverHint && !isFiring && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute bottom-[4.25rem] left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-lg bg-slate-950/92 border border-white/15 text-xs font-medium text-sky-200 shadow-lg whitespace-nowrap"
            >
              {hoverHint}
            </div>
          )}

          {/* Unified Compact Bottom Dock (camera views + anatomical toggle, no backdrop-filter) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 p-1 rounded-xl bg-slate-950/88 border border-white/15 shadow-xl max-w-[94vw] overflow-x-auto">
            {CAMERA_PRESETS.map((preset, index) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={`${preset.label} (tecla ${index + 1})`}
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#2E5F7A] text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {preset.id === 'overview'
                    ? t('sim.viewOverview')
                    : preset.id === 'face'
                    ? t('sim.viewFace')
                    : preset.id === 'mouth'
                    ? t('sim.viewMouth')
                    : t('sim.viewSafeZone')}
                </button>
              );
            })}
            <span aria-hidden="true" className="w-px h-5 bg-white/15 mx-0.5 shrink-0" />
            <button
              type="button"
              title="Commutar vista anatòmica translúcida (tecla A)"
              onClick={() => setAnatomicalView((v) => !v)}
              aria-pressed={anatomicalView}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                anatomicalView
                  ? 'bg-[#0F766E] text-white'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {anatomicalView ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{anatomicalView ? t('sim.normalView') : t('sim.anatomicalView')}</span>
            </button>
            {simulation.simulationMode !== SimulationMode.Exam && (
              <>
                <button
                  type="button"
                  title="Mostrar o amagar el feix ideal guia (tecla G)"
                  onClick={() => simulation.setShowIdealBeam?.(!showIdealBeam)}
                  aria-pressed={Boolean(showIdealBeam)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showIdealBeam
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('sim.idealBeam')}</span>
                </button>
                <button
                  type="button"
                  title="Mostrar o amagar el mapa de radiació dispersa a terra (tecla S)"
                  onClick={() => setShowScatterMap((v) => !v)}
                  aria-pressed={showScatterMap}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showScatterMap
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('sim.scatterMap')}</span>
                </button>
              </>
            )}
          </div>

          {criticalErrors.length > 0 && !isFiring && (
            <ErrorOverlay
              errors={criticalErrors}
              onDismiss={() => simulation.clearCriticalErrors?.()}
            />
          )}

          {/* Active Exposure Overlay */}
          {isFiring && (
            <div className="absolute inset-0 pointer-events-none z-40">
              <div className="absolute inset-0 border-4 border-[#DC2626]/70 bg-[#DC2626]/10" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-[#DC2626] text-white px-6 py-3.5 rounded-xl text-sm font-semibold shadow-2xl flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('sim.exposureActive')}</span>
                </div>
              </div>
              <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-56">
                <div className="h-1.5 bg-slate-900/70 rounded-full overflow-hidden">
                  <div className="h-full bg-[#DC2626] animate-[cone-beam_1.5s_ease-in-out]" />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right Clinical Request Inspector */}
        <aside
          className={`w-full lg:w-[292px] lg:sticky ${panelStickyClass} overflow-y-auto scrollbar-thin border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] order-3`}
        >
          <div className="p-4 space-y-5">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3">
                {t('sim.clinicalRequest')}
              </h2>

              <div className="space-y-3">
                <div className="rounded-lg bg-slate-50 dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 p-3">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                    {t('sim.indication')}
                  </span>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    {scenario.clinicalRequest.indication}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg bg-slate-50 dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 p-3">
                    <dt className="text-[11px] text-slate-500 dark:text-slate-400">{t('sim.type')}</dt>
                    <dd className="text-xs font-semibold text-slate-900 dark:text-white capitalize mt-0.5">
                      {scenario.clinicalRequest.type}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 p-3">
                    <dt className="text-[11px] text-slate-500 dark:text-slate-400">{t('sim.region')}</dt>
                    <dd className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5">
                      {scenario.clinicalRequest.region}
                    </dd>
                  </div>
                </dl>

                {scenario.clinicalRequest.tooth && (
                  <div className="rounded-lg bg-slate-50 dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 p-3 flex items-center justify-between">
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      {t('sim.targetTooth')}
                    </span>
                    <span className="font-mono text-lg font-bold text-[#2E5F7A] dark:text-sky-400 tabular-nums">
                      {scenario.clinicalRequest.tooth}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">{t('sim.difficulty')}</span>
                  <span className="font-medium text-slate-900 dark:text-white capitalize">
                    {scenario.difficulty === 'bronze'
                      ? t('gamification.bronze')
                      : scenario.difficulty === 'silver'
                      ? t('gamification.silver')
                      : t('gamification.gold')}
                  </span>
                </div>
              </div>
            </div>

            {/* Control ràpid d'aspecte del fantoma */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('sim.patientAppearance')}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {resolvedAppearance.isFemale ? 'Dona' : 'Home'}
                </span>
              </div>
              <div
                role="group"
                aria-label={t('sim.patientAppearance')}
                className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80"
              >
                {([
                  { id: null, label: 'Auto' },
                  { id: 'F', label: 'Dona' },
                  { id: 'M', label: 'Home' },
                ] as const).map((opt) => {
                  const active = sexOverride === opt.id;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSexOverride(opt.id)}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#111A2B] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {simulation.simulationMode === 'tutorial' && (
              <div className="rounded-lg bg-sky-50/80 dark:bg-[#2E5F7A]/15 border border-sky-200/80 dark:border-[#2E5F7A]/40 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F4459] dark:text-sky-300 mb-1.5">
                  <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('sim.phaseGuide')}</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {currentPhase === 'preparation' &&
                    "Col·loca l'armilla de plom i el collar tiroidal al pacient. Després, desplaça't a la zona segura rere la mampara."}
                  {currentPhase === 'positioning' &&
                    "Aplica la tècnica indicada: l'angle del tub ha de ser perpendicular a la bisectriu o al receptor segons el cas."}
                  {currentPhase === 'exposure' &&
                    "Revisa els paràmetres kV, mA i temps d'exposició per evitar sobreexposició o subexposició."}
                  {currentPhase === 'image' &&
                    "Avalua la nitidesa, el contrast i la superposició. Activa el feix ideal per comparar l'angulació."}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={showExitConfirm}
        title="Vols sortir de la simulació?"
        message="Es perdrà el progrés actual d'aquesta sessió que encara no s'hagi finalitzat."
        tone="danger"
        theme={theme === 'dark' ? 'dark' : 'light'}
        confirmLabel="Sortir"
        cancelLabel="Continuar"
        onConfirm={confirmExit}
        onCancel={() => setShowExitConfirm(false)}
      />

      {showOdontogram && (
        <Suspense fallback={null}>
          <OdontogramModal open={showOdontogram} onClose={() => setShowOdontogram(false)} />
        </Suspense>
      )}
      {showFmxMount && (
        <Suspense fallback={null}>
          <FMXMountModal open={showFmxMount} onClose={() => setShowFmxMount(false)} />
        </Suspense>
      )}
    </div>
  );
};
