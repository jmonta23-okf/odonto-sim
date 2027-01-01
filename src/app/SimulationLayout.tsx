/**
 * Layout principal de la simulació 3D
 * 
 * Integra el Canvas de React Three Fiber amb la UI diegètica superposada.
 * Gestiona les transicions entre fases de la simulació:
 *   preparation → positioning → exposure → image → debriefing
 * 
 * v3.1: Scroll funcional a totes les pantalles
 *       - Layout de 3 columnes amb alçada fixa (h-screen)
 *       - Top bar i bottom bar fixes
 *       - Panells laterals amb scroll intern
 *       - Canvas 3D ocupa tot l'espai central
 */
import React, { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stats } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import { useSimulation } from '@/shared/hooks/SimulationProvider';
import { DentalOffice } from '@/modules/environment/DentalOffice';
import { PatientAvatar3D } from '@/modules/patient-avatar/PatientAvatar3D';
import { XRayUnit3D } from '@/modules/xray-engine/XRayUnit3D';
import { PositioningControls } from '@/modules/positioning/PositioningControls';
import { ExposurePanel } from '@/modules/exposure-control/ExposurePanel';
import { RadioprotectionPanel } from '@/modules/radioprotection/RadioprotectionPanel';
import { ImageViewer } from '@/modules/evaluation/ImageViewer';
import { PhaseIndicator } from '@/shared/components/PhaseIndicator';
import { SimulationMode } from '@/types';
import { ErrorOverlay } from '@/shared/components/ErrorOverlay';
import { OdontogramModal } from '@/modules/fmx/OdontogramModal';
import { FMXMountModal } from '@/modules/fmx/FMXMountModal';
import { AlertTriangle, ArrowLeft, Maximize2, Minimize2, HelpCircle, Eye, EyeOff, ScanLine, LayoutGrid } from 'lucide-react';
import { useState } from 'react';

export const SimulationLayout: React.FC = () => {
  const navigate = useNavigate();
  const simulation = useSimulation() as any;
  const { t } = useTranslation();
  const [showStats, setShowStats] = useState(false);
  const [showOdontogram, setShowOdontogram] = useState(false);
  const [showFmxMount, setShowFmxMount] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Vista anatòmica: pell translúcida per veure arrels dentals i el feix
  const [anatomicalView, setAnatomicalView] = useState(false);
  
  const {
    currentPhase,
    isFiring,
    criticalErrors,
    showIdealBeam,
    scenario,
    patient,
  } = simulation;
  
  // Sèrie radiogràfica completa: plaques ja col·locades a les 18 caselles FMX
  const fmxAssignments = (simulation.fmxAssignments ?? {}) as Record<string, unknown>;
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
  
  const handleExit = () => {
    if (confirm('Vols sortir de la simulació? Es perdrà el progrés actual.')) {
      simulation.resetSimulation();
      navigate('/');
    }
  };
  
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };
  
  const handleToggleStats = () => {
    setShowStats(!showStats);
  };
  
  if (!scenario || !patient) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-slate-900">
        <div className="animate-spin w-12 h-12 border-4 border-clinical-blue border-t-transparent rounded-full" />
      </div>
    );
  }

  // Pràctica ràpida 3D (/sandbox): mode free sense fase pre-clínica
  const isQuickPractice =
    scenario.simulationMode === SimulationMode.Free && !simulation.preClinicalData;
  const panelStickyClass = isQuickPractice
    ? 'lg:top-[100px] lg:h-[calc(100vh-100px)]'
    : 'lg:top-[68px] lg:h-[calc(100vh-68px)]';
  
  return (
    <div className="min-h-screen flex flex-col bg-slate-900">
      {/* ============================================ */}
      {/* TOP BAR - STICKY */}
      {/* ============================================ */}
      <div className="sticky top-0 z-50 p-3 bg-slate-900/95 backdrop-blur-md border-b border-slate-700/50">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={handleExit}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg transition-colors border border-slate-700/50 flex-shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="text-xs hidden sm:inline">Sortir</span>
            </button>
            
            <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700/50 min-w-0">
              <div className="text-[10px] text-slate-400">Pacient</div>
              <div className="text-xs font-semibold text-white truncate">
                {patient.name} · {patient.age}a · {patient.type}
              </div>
            </div>
          </div>
          
          <div className="flex-shrink-0">
            <PhaseIndicator currentPhase={currentPhase} />
          </div>
          
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {criticalErrors.length > 0 && (
              <div className="bg-critical-red/90 text-white px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 animate-pulse border border-red-400/30">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="text-xs font-medium">
                  {criticalErrors.length} error(s)
                </span>
              </div>
            )}
            
            <button
              type="button"
              onClick={() => setShowOdontogram(true)}
              title="Obrir odontograma FDI interactiu"
              aria-label={t('sim.odontogram')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg transition-colors border border-slate-700/50"
            >
              <ScanLine className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
              <span className="text-xs hidden md:inline">{t('sim.odontogram')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFmxMount(true)}
              title="Obrir sèrie radiogràfica completa FMX (18 plaques)"
              aria-label={`${t('sim.fmx')} (${fmxCount}/18)`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg transition-colors border border-slate-700/50"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
              <span className="text-xs hidden md:inline">{t('sim.fmx')}</span>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {fmxCount}/18
              </span>
            </button>

            <button
              onClick={handleToggleStats}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors border border-slate-700/50"
              title="Mostrar estadístiques de rendiment"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
            
            <button
              onClick={handleToggleFullscreen}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors border border-slate-700/50"
              title={isFullscreen ? 'Sortir de pantalla completa' : 'Pantalla completa'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
      
      {/* Cinta de pràctica ràpida 3D (en flux, no tapa els controls) */}
      {isQuickPractice && (
        <div className="flex-shrink-0 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-200">
          <span>
            ⚡ Mode pràctica ràpida 3D · Fase pre-clínica omesa (no avalua RA4/RA6.1/RA6.2)
          </span>
          <button
            type="button"
            onClick={() => {
              simulation.resetSimulation();
              navigate('/');
            }}
            className="cursor-pointer underline decoration-dotted underline-offset-2 hover:text-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            Tornar a l&apos;inici
          </button>
        </div>
      )}

      {/* ============================================ */}
      {/* MAIN CONTENT: ESQUERRA + CENTRE + DRETA */}
      {/* Permet scroll natiu en pantalles petites */}
      {/* ============================================ */}
      <div className="flex-1 flex flex-col lg:flex-row">
        
        {/* ============================================ */}
        {/* LEFT PANEL - COMANDAMENTS */}
        {/* Scroll intern sempre actiu per garantir accessibilitat */}
        {/* ============================================ */}
        <div className={`w-full lg:w-96 lg:sticky ${panelStickyClass} overflow-y-auto border-r border-slate-700/50 bg-slate-900/95 order-2 lg:order-1`}>
          <div className="p-3">
            {currentPhase === 'preparation' && <RadioprotectionPanel />}
            {currentPhase === 'positioning' && <PositioningControls />}
            {currentPhase === 'exposure' && <ExposurePanel />}
            {currentPhase === 'image' && <ImageViewer />}
          </div>
        </div>
        
        {/* ============================================ */}
        {/* CENTER - 3D CANVAS */}
        {/* Alçada mínima garantida per evitar que es col·lapsi */}
        {/* ============================================ */}
        <div className="flex-1 relative bg-[#dbe4ee] min-h-[500px] lg:min-h-[calc(100vh-68px)] order-1 lg:order-2">
          <Canvas
            shadows
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: 'high-performance',
            }}
            className="w-full h-full"
            dpr={[1, 2]}
          >
            {/* Càmera inicial ¾: pacient + butaca + braç RX dins del quadre */}
            <PerspectiveCamera
              makeDefault
              position={[2.6, 1.75, 3.5]}
              fov={42}
              near={0.1}
              far={60}
            />
            <OrbitControls
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={1.4}
              maxDistance={9}
              maxPolarAngle={Math.PI / 2.05}
              minPolarAngle={0.15}
              target={[0, 1.05, 0]}
              enableDamping
              dampingFactor={0.06}
            />

            <color attach="background" args={['#dbe4ee']} />

            {/* Il·luminació clínica equilibrada (100 % local, sense HDRI remot) */}
            <hemisphereLight args={['#eaf1f8', '#b7c2cf', 0.85]} />
            <directionalLight
              position={[3.5, 5.5, 3]}
              intensity={1.55}
              castShadow
              shadow-mapSize={[1024, 1024]}
              shadow-bias={-0.0005}
              shadow-camera-near={0.5}
              shadow-camera-far={22}
              shadow-camera-left={-6}
              shadow-camera-right={6}
              shadow-camera-top={6}
              shadow-camera-bottom={-6}
            />
            {/* Llum de farciment càlid suau */}
            <pointLight position={[-3, 2.6, 2.5]} intensity={7} color="#fff3e0" distance={9} decay={2} />
            {/* Llum de separació freda de fons */}
            <pointLight position={[2, 2.2, -3.5]} intensity={5} color="#dbeafe" distance={9} decay={2} />

            <Suspense
              fallback={
                <mesh>
                  <boxGeometry args={[1, 1, 1]} />
                  <meshStandardMaterial color="#4A90E2" wireframe />
                </mesh>
              }
            >
              <DentalOffice />
              <PatientAvatar3D translucent={anatomicalView} />
              <XRayUnit3D showIdealBeam={showIdealBeam} />
            </Suspense>

            {showStats && <Stats />}
          </Canvas>

          {/* Botó de vista anatòmica (pell translúcida + arrels) */}
          <button
            type="button"
            onClick={() => setAnatomicalView((v) => !v)}
            aria-pressed={anatomicalView}
            title="Alterna entre la vista normal i la vista anatòmica translúcida"
            className={`absolute top-16 right-3 z-30 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              anatomicalView
                ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                : 'border-slate-600/60 bg-slate-900/70 text-slate-200 hover:bg-slate-800/80'
            }`}
          >
            {anatomicalView ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {anatomicalView ? 'Vista normal' : 'Vista anatòmica'}
          </button>

          {/* EXPOSURE ANIMATION OVERLAY */}
          {isFiring && (
            <div className="absolute inset-0 pointer-events-none z-40">
              <div className="absolute inset-0 bg-red-500/10 animate-exposure-beep" />
              
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-critical-red/95 backdrop-blur-md text-white px-6 py-4 rounded-2xl text-lg font-bold shadow-2xl shadow-red-500/50 flex items-center gap-3 animate-pulse">
                  <div className="w-2.5 h-2.5 bg-white rounded-full animate-ping" />
                  ⚠️ EXPOSICIÓ EN CURS
                  <div className="w-2.5 h-2.5 bg-white rounded-full animate-ping" />
                </div>
              </div>
              
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-48">
                <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-critical-red animate-[cone-beam_1.5s_ease-in-out]" />
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* ============================================ */}
        {/* RIGHT PANEL - INFORMACIÓ CLÍNICA */}
        {/* Scroll intern sempre actiu per garantir accessibilitat */}
        {/* ============================================ */}
        <div className={`w-full lg:w-72 lg:sticky ${panelStickyClass} overflow-y-auto border-l border-slate-700/50 bg-slate-900/80 order-3`}>
          <div className="p-3">
            <div className="diegetic-panel p-3">
              <h3 className="text-xs font-semibold text-white mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-clinical-blue animate-pulse" />
                Informació Clínica
              </h3>
              
              <div className="space-y-2 text-xs">
                <div className="bg-slate-700/30 p-2 rounded-lg">
                  <span className="text-slate-500 block mb-0.5 text-[10px]">📋 Petició</span>
                  <p className="text-white font-medium text-[11px]">{scenario.clinicalRequest.indication}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="bg-slate-700/30 p-2 rounded-lg">
                    <span className="text-slate-500 block text-[10px]">Tipus</span>
                    <p className="text-white font-medium capitalize text-[11px]">{scenario.clinicalRequest.type}</p>
                  </div>
                  <div className="bg-slate-700/30 p-2 rounded-lg">
                    <span className="text-slate-500 block text-[10px]">Regió</span>
                    <p className="text-white font-medium text-[11px]">{scenario.clinicalRequest.region}</p>
                  </div>
                </div>
                
                {scenario.clinicalRequest.tooth && (
                  <div className="bg-slate-700/30 p-2 rounded-lg">
                    <span className="text-slate-500 block text-[10px]">🦷 Dent objectiu</span>
                    <p className="text-white font-bold text-base">{scenario.clinicalRequest.tooth}</p>
                  </div>
                )}
                
                <div className="bg-slate-700/30 p-2 rounded-lg">
                  <span className="text-slate-500 block text-[10px]">🎯 Dificultat</span>
                  <p className="text-white font-medium capitalize text-[11px]">
                    {scenario.difficulty === 'bronze' ? '🥉 Bronze' :
                     scenario.difficulty === 'silver' ? '🥈 Plata' : '🥇 Or'}
                  </p>
                </div>
              </div>
            </div>
            
            {simulation.simulationMode === 'tutorial' && (
              <div className="diegetic-panel p-2.5 mt-2 bg-clinical-blue/5 border-clinical-blue/30">
                <h4 className="text-[10px] font-semibold text-clinical-blue mb-1.5 flex items-center gap-1">
                  💡 Consell
                </h4>
                <p className="text-[10px] text-slate-300 leading-relaxed">
                  {currentPhase === 'preparation' && 
                    "Assegura't de col·locar l'armilla de plom i el collar tiroidal al pacient. Després, surt a la zona segura."}
                  {currentPhase === 'positioning' && 
                    "Utilitza la tècnica de la bisectriu: l'angle del tub ha de ser la meitat de l'angle entre la dent i el receptor."}
                  {currentPhase === 'exposure' && 
                    "Revisa els paràmetres kV, mA i temps. Valors massa alts provoquen sobreexposició; massa baixos, subexposició."}
                  {currentPhase === 'image' && 
                    "Analitza la imatge generada. Activa el mode 'Feix Ideal' per comparar el teu posicionament amb l'òptim."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* ============================================ */}
      {/* BANNER INFERIOR (SEGURETAT) - STICKY BOTTOM */}
      {/* ============================================ */}
      <div className="sticky bottom-0 bg-slate-950 border-t border-slate-800 px-3 py-1.5 z-40">
        <div className="flex items-center justify-between text-[9px] text-slate-500">
          <span>⚠️ ENTORN SIMULAT - SENSE RADIACIÓ REAL · CFGS Higiene Bucodental · MP 0732</span>
          <span>ODONTO-SIM v1.0 · © 2026 Josep Montañà Piqué</span>
        </div>
      </div>
      
      {/* ERROR OVERLAY */}
      {criticalErrors.length > 0 && !isFiring && (
        <ErrorOverlay errors={criticalErrors} />
      )}

      {/* ODONTOGRAMA FDI I SÈRIE FMX (18 PLAQUES) — Bloc 7 */}
      <OdontogramModal open={showOdontogram} onClose={() => setShowOdontogram(false)} />
      <FMXMountModal open={showFmxMount} onClose={() => setShowFmxMount(false)} />
    </div>
  );
};
