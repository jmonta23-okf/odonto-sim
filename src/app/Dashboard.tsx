/**
 * Dashboard Principal - Pantalla d'Inici del Simulador
 * 
 * Inclou:
 * - Benvinguda amb identitat del centre (ODONTO-SIM v1.0)
 * - Selecció de missions per dificultat (Bronze/Plata/Or)
 * - Estadístiques de l'estudiant (progrés, assoliments)
 * - Selector de mode (Tutoria/Examen/Lliure)
 * - Accés al PRD i documentació
 * - Selector d'idioma
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { 
  Play, BookOpen, Trophy, Target, Settings, 
  User, Shield, Zap, Clock, Award, FileText,
  Globe, ChevronRight, Sparkles
} from 'lucide-react';
import { SimulationMode, MissionDifficulty } from '@/types';
import { generateRandomScenario, SCENARIO_TEMPLATES } from '@/data/patientGenerator';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { StudentRegistrationModal } from '@/shared/components/StudentRegistrationModal';
import { SafetyBanner } from '@/shared/components/SafetyBanner';
import { PanicRgpdButton } from '@/shared/components/PanicRgpdButton';
import { DocumentationModal } from '@/shared/components/DocumentationModal';
import type { DocSectionId } from '@/data/documentationContent';
import { loadStudentSummary, emptyStudentSummary, type StudentSummary } from '@/data/studentProgress';

const isDevMode = import.meta.env.VITE_DEV_MODE === 'true';

export const Dashboard: React.FC = () => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const { startSession, resetSimulation, studentName, setStudentName } = useSimulationStore();
  
  const [selectedMode, setSelectedMode] = useState<SimulationMode>(SimulationMode.Tutorial);
  const [selectedDifficulty, setSelectedDifficulty] = useState<MissionDifficulty>('bronze');
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [docTab, setDocTab] = useState<DocSectionId | null>(null);
  // Progrés REAL de l'alumne actiu (OdontoSimDB). Sense sessió: tot a zero.
  const [summary, setSummary] = useState<StudentSummary>(() => emptyStudentSummary(''));
  
  // Inicialitzar àudio i recuperar el codi de l'estudiant des de localStorage
  useEffect(() => {
    clinicalAudio.initialize();

    try {
      const savedName = localStorage.getItem('odontosim_student_name');
      if (savedName && !studentName) {
        setStudentName(savedName);
      } else if (!savedName && !studentName) {
        // Mostrar modal de registre a la primera visita
        setShowRegistrationModal(true);
      }
    } catch (error) {
      console.warn('No s\'ha pogut carregar el nom de l\'estudiant:', error);
    }
  }, [studentName, setStudentName]);

  // Carregar el progrés real des d'OdontoSimDB (Dexie), indexat pel codi d'alumne
  useEffect(() => {
    let cancelled = false;
    if (!studentName) {
      setSummary(emptyStudentSummary(''));
      return;
    }
    loadStudentSummary(studentName)
      .then((loaded) => {
        if (!cancelled) setSummary(loaded);
      })
      .catch((error) => {
        console.warn("No s'ha pogut carregar el progrés de l'alumne:", error);
      });
    return () => {
      cancelled = true;
    };
  }, [studentName]);
  
  // ============================================
  // HANDLERS
  // ============================================
  const handleStudentRegistration = (name: string) => {
    setStudentName(name);
    setShowRegistrationModal(false);
    clinicalAudio.play('success');
  };
  
  const handleChangeStudent = () => {
    setShowRegistrationModal(true);
  };
  
  const handleStartMission = async (templateId?: string) => {
    // Assegurar que l'estudiant està registrat
    if (!studentName) {
      setShowRegistrationModal(true);
      return;
    }
    
    const scenario = templateId 
      ? SCENARIO_TEMPLATES.find(s => s.id === templateId) || generateRandomScenario(selectedDifficulty)
      : generateRandomScenario(selectedDifficulty);
    
    resetSimulation();
    startSession({ ...scenario, simulationMode: selectedMode });
    clinicalAudio.play('success');
    
    // Navegar a la FASE PRE-CLÍNICA (RA4, RA5.6, RA6.1, RA6.2)
    navigate('/preclinical');
  };

  // ⚡ DEV: Saltar directament a la simulació 3D (saltant pre-clínica)
  const handleSkipToSimulation = () => {
    if (!studentName) {
      setShowRegistrationModal(true);
      return;
    }
    
    const scenario = generateRandomScenario(selectedDifficulty);
    resetSimulation();
    startSession({ ...scenario, simulationMode: selectedMode });
    clinicalAudio.play('success');
    navigate('/simulation');
  };
  
  const handleChangeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    clinicalAudio.play('panel-button');
  };
  
  // ============================================
  // MISSIONS PREDEFINIDES
  // ============================================
  const missions = {
    bronze: [
      {
        id: 'bronze-1',
        title: 'Primera Periapical',
        description: 'Periapical del 1.6 en pacient adult',
        icon: '🦷',
        time: '5 min',
        objectives: ['RA5-5.4', 'RA5-5.6'],
      },
      {
        id: 'bronze-2',
        title: 'Protecció Bàsica',
        description: 'Completar checklist de radioprotecció',
        icon: '🛡️',
        time: '3 min',
        objectives: ['RA6-6.4'],
      },
      {
        id: 'bronze-3',
        title: 'Angle Correcte',
        description: 'Ajustar angulació dins de ±5°',
        icon: '📐',
        time: '5 min',
        objectives: ['RA5-5.8'],
      },
    ],
    silver: [
      {
        id: 'silver-1',
        title: 'Aleta de Mossegada',
        description: 'Detectar càries interproximal oculta',
        icon: '🔍',
        time: '10 min',
        objectives: ['RA5-5.6', 'RA5-5.8'],
      },
      {
        id: 'silver-2',
        title: 'Sèrie Completa Q1',
        description: '4 periapicals del quadrant 1',
        icon: '📊',
        time: '20 min',
        objectives: ['RA5-5.4', 'RA5-5.6', 'RA5-5.8'],
      },
      {
        id: 'silver-3',
        title: 'Pacient Sensible',
        description: 'Gestionar reflex de nàusea',
        icon: '😰',
        time: '8 min',
        objectives: ['RA5-5.4', 'RA6-6.5'],
      },
    ],
    gold: [
      {
        id: 'gold-1',
        title: 'Dia Complex',
        description: '5 pacients en 30 minuts simulats',
        icon: '⚡',
        time: '30 min',
        objectives: ['RA5', 'RA6'],
      },
      {
        id: 'gold-2',
        title: 'Auditoria de Qualitat',
        description: 'Revisar 10 imatges i detectar errors',
        icon: '🔬',
        time: '25 min',
        objectives: ['RA6-6.7', 'RA6-6.8'],
      },
      {
        id: 'gold-3',
        title: 'Projecte Intermodular',
        description: 'Protocol de qualitat radiològica',
        icon: '🎓',
        time: '45 min',
        objectives: ['RA5', 'RA6', 'MP0738'],
      },
    ],
  };
  
  const currentMissions = missions[selectedDifficulty];
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-y-auto">
      {/* ============================================ */}
      {/* HEADER */}
      {/* ============================================ */}
      <header className="border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-clinical-blue to-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-clinical-blue/30">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">ODONTO-SIM v1.0</h1>
                <p className="text-xs text-slate-400">Simulador de Radiodiagnòstic Dental</p>
              </div>
            </div>
            
            {/* Controls */}
            <div className="flex items-center gap-3">
              {/* Selector d'idioma */}
              <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1">
                <Globe className="w-4 h-4 text-slate-400 ml-2" />
                {(['ca', 'es', 'en'] as const).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => handleChangeLanguage(lang)}
                    title={
                      lang === 'ca'
                        ? 'Català (idioma complet)'
                        : lang === 'es'
                        ? 'Castellà (parcial · traducció integral a la v1.1)'
                        : 'English (partial · full translation in v1.1)'
                    }
                    className={`px-2 py-1 text-xs rounded transition-colors ${
                      i18n.language === lang 
                        ? 'bg-clinical-blue text-white' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lang.toUpperCase()}
                  </button>
                ))}
              </div>
              
              {/* Perfil */}
              <button 
                onClick={handleChangeStudent}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg transition-colors"
                title="Canviar d'estudiant"
              >
                <div className="w-7 h-7 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div className="text-left">
                  <div className="text-xs text-white font-medium">
                    {studentName || 'Estudiant'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {studentName ? `Nivell ${summary.level} · Canviar` : 'Identifica\'t'}
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </header>
      
      {/* ============================================ */}
      {/* MAIN CONTENT */}
      {/* ============================================ */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* ============================================ */}
        {/* BENVINGUDA + STATS */}
        {/* ============================================ */}
        <section className="mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Benvinguda */}
            <div className="lg:col-span-2 bg-gradient-to-br from-clinical-blue/20 to-blue-900/20 border border-clinical-blue/30 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-clinical-blue/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-5 h-5 text-yellow-400" />
                  <span className="text-xs font-medium text-yellow-400 uppercase tracking-wide">
                    {studentName ? `Benvingut/da, ${studentName}` : 'Benvingut/da al simulador'}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">
                  Practica radiodiagnòstic dental de forma segura
                </h2>
                <p className="text-slate-300 mb-4">
                  Simulador 3D immersiu per al CFGS d'Higiene Bucodental. 
                  Genera imatges radiogràfiques de manera procedural amb física real de raigs X.
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-clinical-blue/30 text-clinical-blue text-xs rounded-full">
                    <Target className="w-3 h-3" />
                    RA5: Imatges de radiodiagnòstic
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-radioprotection-green/30 text-radioprotection-green text-xs rounded-full">
                    <Shield className="w-3 h-3" />
                    RA6: Radioprotecció i qualitat
                  </span>
                </div>
              </div>
            </div>
            
            {/* Stats */}
            <div className="space-y-3">
              <StatCard 
                icon={<Play className="w-5 h-5" />}
                label="Sessions completades"
                value={summary.totalSessions}
                color="blue"
              />
              <StatCard 
                icon={<Trophy className="w-5 h-5" />}
                label="Puntuació mitjana"
                value={summary.avgScore === null ? '—' : `${summary.avgScore}%`}
                color="green"
              />
              <StatCard 
                icon={<Award className="w-5 h-5" />}
                label="Insígnies"
                value={`${summary.badges.filter((b) => b.unlocked).length}/${summary.badges.length}`}
                color="yellow"
              />
              <StatCard 
                icon={<Sparkles className="w-5 h-5" />}
                label="XP Total"
                value={summary.totalXP.toLocaleString('ca-ES')}
                color="purple"
              />
            </div>
          </div>
        </section>
        
        {/* ============================================ */}
        {/* SELECTOR DE MODE */}
        {/* ============================================ */}
        <section className="mb-8">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3 flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Mode de Simulació
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ModeCard
              icon={<BookOpen className="w-6 h-6" />}
              title="Mode Tutoria"
              description="Guies visuals, tooltips i feedback immediat. Ideal per aprendre."
              selected={selectedMode === SimulationMode.Tutorial}
              onClick={() => setSelectedMode(SimulationMode.Tutorial)}
              color="blue"
            />
            <ModeCard
              icon={<Target className="w-6 h-6" />}
              title="Mode Examen"
              description="Sense ajudes. Temps limitat. Avaluació detallada."
              selected={selectedMode === SimulationMode.Exam}
              onClick={() => setSelectedMode(SimulationMode.Exam)}
              color="red"
            />
            <ModeCard
              icon={<Sparkles className="w-6 h-6" />}
              title="Mode Lliure"
              description="Sandbox complet. Practica sense restriccions."
              selected={selectedMode === SimulationMode.Free}
              onClick={() => setSelectedMode(SimulationMode.Free)}
              color="green"
            />
          </div>
        </section>
        
        {/* ============================================ */}
        {/* SELECTOR DE DIFICULTAT */}
        {/* ============================================ */}
        <section className="mb-8">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              Nivell de Dificultat
            </span>
            <span className="text-[11px] text-slate-400 normal-case">
              {summary.completedMissions.length}/9 missions completades
            </span>
          </h3>
          <div className="flex gap-2 mb-4">
            {(['bronze', 'silver', 'gold'] as MissionDifficulty[]).map((diff) => (
              <button
                key={diff}
                onClick={() => {
                  setSelectedDifficulty(diff);
                  clinicalAudio.play('panel-button');
                }}
                className={`flex-1 py-3 px-4 rounded-lg font-medium text-sm transition-all ${
                  selectedDifficulty === diff
                    ? diff === 'bronze' ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                      : diff === 'silver' ? 'bg-slate-400 text-white shadow-lg shadow-slate-400/30'
                        : 'bg-yellow-500 text-white shadow-lg shadow-yellow-500/30'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {diff === 'bronze' ? '🥉 Bronze' : diff === 'silver' ? '🥈 Plata' : '🥇 Or'}
              </button>
            ))}
          </div>
          
          {/* Missions del nivell seleccionat */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {currentMissions.map((mission) => (
              <MissionCard
                key={mission.id}
                mission={mission}
                completed={summary.completedMissions.includes(mission.id)}
                onStart={() => handleStartMission(mission.id)}
              />
            ))}
          </div>
        </section>
        
        {/* ============================================ */}
        {/* INSÍGNIES (reals, a partir de l'històric) */}
        {/* ============================================ */}
        <section className="mb-8">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3 flex items-center gap-2">
            <Award className="w-4 h-4" />
            Insígnies
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {summary.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 flex items-start gap-3 transition-all ${
                  badge.unlocked
                    ? 'bg-amber-500/10 border-amber-500/40'
                    : 'bg-slate-800/40 border-slate-700/60 opacity-80'
                }`}
              >
                <span className="text-2xl" aria-hidden="true">
                  {badge.unlocked ? badge.icon : '🔒'}
                </span>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold ${badge.unlocked ? 'text-amber-300' : 'text-slate-300'}`}>
                    {badge.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {badge.unlocked ? badge.description : `Pendent: ${badge.requirement}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ============================================ */}
        {/* MISSIÓ ALEATÒRIA */}
        {/* ============================================ */}
        <section className="mb-8">
          {/* Drecera de pràctica ràpida: només visible en mode Lliure */}
          {selectedMode === SimulationMode.Free && (
            <button
              type="button"
              onClick={() => {
                clinicalAudio.play('success');
                navigate('/sandbox');
              }}
              className="w-full mb-3 py-3 px-5 bg-emerald-600/20 hover:bg-emerald-600/30 border-2 border-emerald-500/50 text-emerald-200 rounded-xl transition-all flex items-center justify-between gap-3 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
                <Zap className="w-4 h-4" />
                Pràctica ràpida 3D
                <span className="text-[11px] font-normal text-emerald-300/80">
                  Accés directe al box 3D · sense fase pre-clínica
                </span>
              </span>
              <ChevronRight className="w-4 h-4 flex-shrink-0" />
            </button>
          )}

          <button
            onClick={() => handleStartMission()}
            className="w-full py-5 px-6 bg-gradient-to-r from-clinical-blue to-blue-600 hover:from-blue-500 hover:to-blue-500 text-white rounded-2xl font-semibold text-lg shadow-lg shadow-clinical-blue/30 transition-all flex items-center justify-center gap-3 group"
          >
            <Zap className="w-6 h-6 group-hover:animate-pulse" />
            Iniciar Missió Aleatòria
            <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          
          {/* ⚡ DEV: Botó per saltar directament a la simulació 3D */}
          {isDevMode && (
            <button
              onClick={handleSkipToSimulation}
              className="w-full mt-2 py-3 px-4 bg-amber-600/20 hover:bg-amber-600/30 border-2 border-amber-500/50 text-amber-300 hover:text-amber-200 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4" />
              ⚡ Saltar Pre-Clínica → Simulació 3D (DEV)
            </button>
          )}
        </section>
        
        {/* ============================================ */}
        {/* DOCUMENTACIÓ I AJUDA */}
        {/* ============================================ */}
        <section>
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wide mb-3 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Documentació
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <DocLink
              icon={<BookOpen className="w-5 h-5" />}
              title="PRD Complet"
              description="Especificació i estat real v1.0.0"
              onClick={() => setDocTab('prd')}
            />
            <DocLink
              icon={<Shield className="w-5 h-5" />}
              title="Manual Estudiant"
              description="Flux de la sessió i controls"
              onClick={() => setDocTab('manual')}
            />
            <DocLink
              icon={<Target className="w-5 h-5" />}
              title="Guia Docent"
              description="Rúbriques, avaluació i SAGA"
              onClick={() => setDocTab('guia')}
            />
            <DocLink
              icon={<Globe className="w-5 h-5" />}
              title="Glossari CA/ES/EN"
              description="Terminologia amb cercador"
              onClick={() => setDocTab('glossari')}
            />
          </div>
        </section>
      </main>
      
      {/* ============================================ */}
      {/* FOOTER (DISCRET) */}
      {/* ============================================ */}
      <footer className="border-t border-slate-800/50 mt-12 py-4 pb-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-2 text-[10px] text-slate-600 hover:text-slate-400 transition-colors">
            <div className="flex items-center gap-3">
              <span>© 2026 Josep Montañà Piqué</span>
              <span className="opacity-50">·</span>
              <span>GPL-3.0 / CC BY-NC-SA 4.0</span>
            </div>
            <div className="flex items-center gap-3">
              <span>CFGS Higiene Bucodental · Mòdul 0732</span>
              <span className="opacity-50">·</span>
              <span>RD 769/2014</span>
            </div>
          </div>
          <div className="mt-3 flex justify-center">
            <PanicRgpdButton theme="dark" variant="student" studentId={studentName ?? ''} />
          </div>
        </div>
      </footer>
      
      {/* ============================================ */}
      {/* BANNER DE SEGURETAT RADIOLÒGICA (Alumne) */}
      {/* ============================================ */}
      <div className="pb-8">
        <SafetyBanner />
      </div>
      
      {/* ============================================ */}
      {/* MODAL DE REGISTRE D'ALUMNE */}
      {/* ============================================ */}
      <StudentRegistrationModal
        isOpen={showRegistrationModal}
        onSubmit={handleStudentRegistration}
      />

      {/* Visor de documentació (PRD / Manual / Guia docent / Glossari) */}
      <DocumentationModal initialTab={docTab} onClose={() => setDocTab(null)} />
    </div>
  );
};

// Re-export per compatibilitat
export default Dashboard;

// ============================================
// SUBCOMPONENTS
// ============================================

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: 'blue' | 'green' | 'yellow' | 'purple';
}> = ({ icon, label, value, color }) => {
  const colors = {
    blue: 'from-blue-500/20 to-blue-600/5 border-blue-500/30 text-blue-400',
    green: 'from-green-500/20 to-green-600/5 border-green-500/30 text-green-400',
    yellow: 'from-yellow-500/20 to-yellow-600/5 border-yellow-500/30 text-yellow-400',
    purple: 'from-purple-500/20 to-purple-600/5 border-purple-500/30 text-purple-400',
  };
  
  return (
    <div className={`bg-gradient-to-br ${colors[color]} border rounded-xl p-4 flex items-center gap-3`}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-slate-800/50`}>
        {icon}
      </div>
      <div>
        <div className="text-xs text-slate-400">{label}</div>
        <div className="text-xl font-bold text-white">{value}</div>
      </div>
    </div>
  );
};

const ModeCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  selected: boolean;
  onClick: () => void;
  color: 'blue' | 'red' | 'green';
}> = ({ icon, title, description, selected, onClick, color }) => {
  const colors = {
    blue: selected ? 'border-clinical-blue bg-clinical-blue/10' : 'border-slate-700 hover:border-slate-600',
    red: selected ? 'border-red-500 bg-red-500/10' : 'border-slate-700 hover:border-slate-600',
    green: selected ? 'border-radioprotection-green bg-radioprotection-green/10' : 'border-slate-700 hover:border-slate-600',
  };
  
  const iconColors = {
    blue: selected ? 'text-clinical-blue' : 'text-slate-400',
    red: selected ? 'text-red-400' : 'text-slate-400',
    green: selected ? 'text-radioprotection-green' : 'text-slate-400',
  };
  
  return (
    <button
      onClick={onClick}
      className={`p-4 border-2 rounded-xl text-left transition-all ${colors[color]}`}
    >
      <div className={`w-10 h-10 rounded-lg bg-slate-800/50 flex items-center justify-center mb-3 ${iconColors[color]}`}>
        {icon}
      </div>
      <h4 className={`font-semibold mb-1 ${selected ? 'text-white' : 'text-slate-300'}`}>
        {title}
      </h4>
      <p className="text-xs text-slate-400">{description}</p>
    </button>
  );
};

const MissionCard: React.FC<{
  mission: {
    id: string;
    title: string;
    description: string;
    icon: string;
    time: string;
    objectives: string[];
  };
  completed?: boolean;
  onStart: () => void;
}> = ({ mission, completed = false, onStart }) => (
  <div className={`bg-slate-800/50 border rounded-xl p-4 hover:border-slate-600 transition-all group ${
    completed ? 'border-green-500/50' : 'border-slate-700'
  }`}>
    <div className="flex items-start justify-between mb-3">
      <span className="text-3xl">{mission.icon}</span>
      <span className="flex flex-col items-end gap-1">
        <span className="flex items-center gap-1 text-xs text-slate-400">
          <Clock className="w-3 h-3" />
          {mission.time}
        </span>
        {completed && (
          <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-[10px] font-semibold rounded">
            ✓ Completada
          </span>
        )}
      </span>
    </div>
    <h4 className="font-semibold text-white mb-1">{mission.title}</h4>
    <p className="text-xs text-slate-400 mb-3">{mission.description}</p>
    <div className="flex flex-wrap gap-1 mb-3">
      {mission.objectives.map((obj) => (
        <span key={obj} className="px-2 py-0.5 bg-slate-700 text-[10px] text-slate-300 rounded">
          {obj}
        </span>
      ))}
    </div>
    <button
      onClick={onStart}
      className="w-full py-2 px-3 bg-clinical-blue/20 hover:bg-clinical-blue text-clinical-blue hover:text-white text-xs font-medium rounded-lg transition-all flex items-center justify-center gap-1 group-hover:shadow-lg group-hover:shadow-clinical-blue/20"
    >
      Iniciar missió
      <ChevronRight className="w-3 h-3" />
    </button>
  </div>
);

const DocLink: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}> = ({ icon, title, description, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/50 p-3 text-left transition-all hover:-translate-y-0.5 hover:border-clinical-blue/60 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinical-blue group"
  >
    <div className="w-8 h-8 rounded-lg bg-slate-700/50 flex items-center justify-center mb-2 text-slate-400 group-hover:text-clinical-blue transition-colors">
      {icon}
    </div>
    <h4 className="text-xs font-semibold text-white mb-0.5">{title}</h4>
    <p className="text-[10px] text-slate-500">{description}</p>
  </button>
);
