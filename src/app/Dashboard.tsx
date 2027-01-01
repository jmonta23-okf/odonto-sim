import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { useTheme } from '@/shared/hooks/themeContext';
import { LanguageSwitcher } from '@/shared/components/LanguageSwitcher';
import {
  Play,
  BookOpen,
  Trophy,
  Target,
  User,
  Shield,
  Clock,
  Award,
  FileText,
  Globe,
  ChevronRight,
  Crosshair,
  Scan,
  Search,
  Layers,
  HeartPulse,
  ClipboardCheck,
  GraduationCap,
  CheckCircle2,
  Lock,
  Sun,
  Moon,
  ArrowUpRight,
  Activity,
} from 'lucide-react';
import { SimulationMode, MissionDifficulty } from '@/types';
import { generateRandomScenario, SCENARIO_TEMPLATES } from '@/data/patientGenerator';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { StudentRegistrationModal } from '@/shared/components/StudentRegistrationModal';
// Fotografies il·lustratives de la portada (generades amb IA i optimitzades a
// WebP local). Import estàtic de Vite: surten hash-ejades a dist/assets/ i
// entren al precache del service worker (100 % offline, cap petició externa).
import heroImage from '@/assets/images/hero-dental-suite.webp';
import collimatorImage from '@/assets/images/dental-xray-head.webp';
import radioprotectionImage from '@/assets/images/radioprotection-gear.webp';
import { SafetyBanner } from '@/shared/components/SafetyBanner';
import { PanicRgpdButton } from '@/shared/components/PanicRgpdButton';
import { DocumentationModal } from '@/shared/components/DocumentationModal';
import type { DocSectionId } from '@/data/documentationContent';
import {
  loadStudentSummary,
  emptyStudentSummary,
  type StudentSummary,
} from '@/data/studentProgress';


const isDevMode = import.meta.env.VITE_DEV_MODE === 'true';

interface MissionItem {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  time: string;
  objectives: string[];
}

const MISSIONS: Record<MissionDifficulty, MissionItem[]> = {
  bronze: [
    {
      id: 'bronze-1',
      title: 'Primera Periapical',
      description: 'Periapical de la peça 1.6 en pacient adult amb tècnica estàndard.',
      icon: Crosshair,
      time: '5 min',
      objectives: ['RA5-5.4', 'RA5-5.6'],
    },
    {
      id: 'bronze-2',
      title: 'Protecció Bàsica',
      description: 'Verificació completa de la llista de radioprotecció ALARA.',
      icon: Shield,
      time: '3 min',
      objectives: ['RA6-6.4'],
    },
    {
      id: 'bronze-3',
      title: 'Angle Correcte',
      description: 'Ajusta l’angulació vertical i horitzontal dins d’un marge de ±5°.',
      icon: Target,
      time: '5 min',
      objectives: ['RA5-5.8'],
    },
  ],
  silver: [
    {
      id: 'silver-1',
      title: 'Aleta de Mossegada',
      description: 'Detecció de càries interproximal oculta amb receptor paral·lel.',
      icon: Search,
      time: '10 min',
      objectives: ['RA5-5.6', 'RA5-5.8'],
    },
    {
      id: 'silver-2',
      title: 'Sèrie Completa Q1',
      description: 'Planificació i captura de 4 periapicals del quadrant superior dret.',
      icon: Layers,
      time: '20 min',
      objectives: ['RA5-5.4', 'RA5-5.6', 'RA5-5.8'],
    },
    {
      id: 'silver-3',
      title: 'Pacient Sensible',
      description: 'Adaptació de la tècnica i confort per gestionar el reflex de nàusea.',
      icon: HeartPulse,
      time: '8 min',
      objectives: ['RA5-5.4', 'RA6-6.5'],
    },
  ],
  gold: [
    {
      id: 'gold-1',
      title: 'Jornada Complexa',
      description: 'Atenció seqüencial de 5 pacients en 30 minuts simulats.',
      icon: Activity,
      time: '30 min',
      objectives: ['RA5', 'RA6'],
    },
    {
      id: 'gold-2',
      title: 'Auditoria de Qualitat',
      description: 'Avaluació crítica de 10 radiografies per detectar errors tècnics.',
      icon: ClipboardCheck,
      time: '25 min',
      objectives: ['RA6-6.7', 'RA6-6.8'],
    },
    {
      id: 'gold-3',
      title: 'Projecte Intermodular',
      description: 'Protocol integral de garantia de qualitat radiològica al gabinet.',
      icon: GraduationCap,
      time: '45 min',
      objectives: ['RA5', 'RA6', 'MP0738'],
    },
  ],
};

const MODE_OPTIONS: Array<{
  id: SimulationMode;
  label: string;
  description: string;
}> = [
  {
    id: SimulationMode.Tutorial,
    label: 'Tutoria',
    description: 'Guies visuals, feix ideal i retroacció immediata.',
  },
  {
    id: SimulationMode.Exam,
    label: 'Examen',
    description: 'Sense ajudes visuals i amb avaluació estricta.',
  },
  {
    id: SimulationMode.Free,
    label: 'Lliure',
    description: 'Pràctica oberta al box 3D sense restriccions.',
  },
];

const DIFFICULTY_OPTIONS: Array<{ id: MissionDifficulty; label: string }> = [
  { id: 'bronze', label: 'Bronze' },
  { id: 'silver', label: 'Plata' },
  { id: 'gold', label: 'Or' },
];

export const Dashboard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { startSession, resetSimulation, studentName, setStudentName } = useSimulationStore();
  const { theme, toggleTheme } = useTheme();

  const [selectedMode, setSelectedMode] = useState<SimulationMode>(SimulationMode.Tutorial);
  const [selectedDifficulty, setSelectedDifficulty] = useState<MissionDifficulty>('bronze');
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [docTab, setDocTab] = useState<DocSectionId | null>(null);
  const [summary, setSummary] = useState<StudentSummary>(() => emptyStudentSummary(''));

  useEffect(() => {
    clinicalAudio.initialize();
    try {
      const savedName = localStorage.getItem('odontosim_student_name');
      if (savedName && !studentName) {
        setStudentName(savedName);
      }
    } catch (error) {
      console.warn("No s'ha pogut carregar el codi de l'estudiant:", error);
    }
  }, [studentName, setStudentName]);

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

  const handleStudentRegistration = (name: string) => {
    setStudentName(name);
    setShowRegistrationModal(false);
    clinicalAudio.play('success');
    if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      action();
    }
  };

  const launchScenario = (templateId?: string, skipToSim = false) => {
    const scenario = templateId
      ? SCENARIO_TEMPLATES.find((s) => s.id === templateId) ||
        generateRandomScenario(selectedDifficulty)
      : generateRandomScenario(selectedDifficulty);

    resetSimulation();
    startSession({ ...scenario, simulationMode: selectedMode });
    clinicalAudio.play('success');
    navigate(skipToSim ? '/simulation' : '/preclinical');
  };

  const handleStartMission = (templateId?: string) => {
    if (!studentName) {
      setPendingAction(() => () => launchScenario(templateId, false));
      setShowRegistrationModal(true);
      return;
    }
    launchScenario(templateId, false);
  };

  const handleQuickPractice = (tier?: MissionDifficulty) => {
    clinicalAudio.play('success');
    navigate(tier ? `/sandbox/${tier}` : '/sandbox');
  };

  const currentMissions = MISSIONS[selectedDifficulty];
  const unlockedBadges = summary.badges.filter((b) => b.unlocked).length;
  const activeModeInfo = MODE_OPTIONS.find((m) => m.id === selectedMode) ?? MODE_OPTIONS[0];

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar — 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-50 border-b border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#inici"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            ODONTO-SIM
          </a>

          <nav
            aria-label="Navegació principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <a
              href="#missions"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t('nav.missions')}
            </a>
            <a
              href="#insignies"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t('nav.badges')}
            </a>
            <a
              href="#documentacio"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t('nav.docs')}
            </a>
            <button
              type="button"
              onClick={() => navigate('/teacher')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('nav.teacherBoard')}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleQuickPractice(selectedDifficulty)}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#2E5F7A] hover:bg-[#234A60] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('nav.quickPractice')}
            </button>
          </div>
        </div>
      </header>

      <main id="inici" className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 lg:py-10 pb-20">
        {/* Workspace Utility Strip (below header to keep Top Bar contract clean) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>CFGS Higiene Bucodental</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span>Mòdul 0732</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span>RA5 i RA6</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented language switch */}
            <LanguageSwitcher />

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('dashboard.themeLight') : t('dashboard.themeDark')}
              title={theme === 'dark' ? t('dashboard.themeLight') : t('dashboard.themeDark')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('dashboard.themeLight')}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('dashboard.themeDark')}</span>
                </>
              )}
            </button>

            {/* Student profile control */}
            <button
              type="button"
              onClick={() => {
                setPendingAction(null);
                setShowRegistrationModal(true);
              }}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2B] text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#2E5F7A] dark:text-sky-400" aria-hidden="true" />
              <span>
                {studentName
                  ? `${studentName} · ${t('dashboard.levelShort')} ${summary.level}`
                  : t('dashboard.identify')}
              </span>
            </button>
          </div>
        </div>

        {/* Hero Split Section (2-column, items-stretch) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-8">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <h1 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.08] font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {t('dashboard.welcome')}
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
                {t('dashboard.heroDesc')}
              </p>

              {/* Interactive Simulation Mode Selector */}
              <div className="mt-7">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('dashboard.modeLabel')}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t(`mode.${activeModeInfo.id}.desc`)}
                  </span>
                </div>
                <div
                  role="tablist"
                  aria-label={t('dashboard.modeLabel')}
                  className="inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-lg bg-slate-200/75 dark:bg-slate-800/80"
                >
                  {MODE_OPTIONS.map((mode) => {
                    const active = selectedMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => {
                          setSelectedMode(mode.id);
                          clinicalAudio.play('panel-button');
                        }}
                        className={`flex-1 sm:flex-initial px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-[#111A2B] text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {t(`mode.${mode.id}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleStartMission()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#2E5F7A] hover:bg-[#234A60] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                {t('dashboard.startSimulation')}
              </button>
              <button
                type="button"
                onClick={() => handleQuickPractice(selectedDifficulty)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white dark:bg-[#111A2B] border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Scan className="w-4 h-4 text-[#0F766E] dark:text-teal-400" aria-hidden="true" />
                {t('dashboard.directBox')}
              </button>

              {isDevMode && (
                <button
                  type="button"
                  onClick={() => launchScenario(undefined, true)}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Saltar pre-clínica (DEV)
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-80 lg:h-full min-h-[300px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
              <img
                src={heroImage}
                alt="Gabinet de radiodiagnòstic dental amb braç de raigs X articulat, butaca ergonòmica i monitor d'imatge"
                width={1200}
                height={670}
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5">
                <p className="text-xs font-medium text-white/95">
                  {t('dashboard.heroCaption')}
                </p>
                <p className="mt-1 text-[10px] leading-tight text-white/65">
                  Imatge il·lustrativa generada amb IA
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column Progress Metrics Strip */}
        <section
          aria-label="Progrés de l'estudiant"
          className="clinical-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 mb-14 overflow-hidden"
        >
          <MetricCell
            label={t('dashboard.sessionsCompleted')}
            value={summary.totalSessions}
            subtext={t('dashboard.localHistory')}
          />
          <MetricCell
            label={t('dashboard.avgScore')}
            value={summary.avgScore === null ? '—' : `${summary.avgScore}%`}
            subtext={t('dashboard.weightedAvg')}
          />
          <MetricCell
            label={t('dashboard.missionsCompleted')}
            value={`${summary.completedMissions.length}/9`}
            subtext={t('dashboard.tiersSummary')}
          />
          <MetricCell
            label={t('dashboard.badgesEarned')}
            value={`${unlockedBadges}/${summary.badges.length}`}
            subtext={`${summary.totalXP.toLocaleString(i18n.language === 'en' ? 'en-GB' : i18n.language === 'es' ? 'es-ES' : 'ca-ES')} ${t('dashboard.xpAccumulated')}`}
          />
        </section>

        {/* Missions Catalog */}
        <section id="missions" className="scroll-mt-24 mb-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t('dashboard.catalogTitle')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {t('dashboard.catalogSubtitle')}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Nivell de dificultat"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/75 dark:bg-slate-800/80 self-start sm:self-auto"
            >
              {DIFFICULTY_OPTIONS.map((diff) => {
                const active = selectedDifficulty === diff.id;
                return (
                  <button
                    key={diff.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedDifficulty(diff.id);
                      clinicalAudio.play('panel-button');
                    }}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#111A2B] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {diff.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {currentMissions.map((mission) => {
              const Icon = mission.icon;
              const completed = summary.completedMissions.includes(mission.id);
              return (
                <article
                  key={mission.id}
                  className="clinical-card p-6 flex flex-col justify-between transition-colors hover:border-slate-300 dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#2E5F7A] dark:text-sky-400 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{mission.time}</span>
                      </div>
                    </div>

                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {mission.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {mission.description}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums truncate">
                        {mission.objectives.join(' · ')}
                      </span>
                      {completed && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#0F766E] dark:text-teal-400 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Completada
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartMission(mission.id)}
                    className="mt-5 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white hover:bg-[#2E5F7A] hover:border-[#2E5F7A] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{completed ? 'Repetir missió' : 'Iniciar missió'}</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* Clinical Precision Spotlight Pair */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <div className="clinical-card overflow-hidden grid grid-cols-1 sm:grid-cols-5">
            <figure className="sm:col-span-2 h-48 sm:h-full bg-slate-100 dark:bg-slate-800 m-0">
              <img
                src={collimatorImage}
                alt="Radiografia dental del cap i el coll com a referència de la geometria del feix"
                width={1200}
                height={896}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </figure>
            <div className="sm:col-span-3 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Entrenament de geometria
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
                  Control mil·limètric del con
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Visualitza el feix guia, activa la vista anatòmica translúcida i corregeix l&apos;elongació o l&apos;escorçament en temps real.
                </p>
                <p className="text-[10px] leading-tight text-slate-400 dark:text-slate-500 mt-2">
                  Imatge il·lustrativa generada amb IA
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleQuickPractice('bronze')}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E5F7A] dark:text-sky-400 hover:underline underline-offset-4 self-start cursor-pointer"
              >
                <span>Obrir pràctica ràpida</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="clinical-card overflow-hidden grid grid-cols-1 sm:grid-cols-5">
            <figure className="sm:col-span-2 h-48 sm:h-full bg-slate-100 dark:bg-slate-800 m-0">
              <img
                src={radioprotectionImage}
                alt="Armilla plomada i collar tiroidal de protecció radiològica dental"
                width={1200}
                height={896}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </figure>
            <div className="sm:col-span-3 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Criteri ALARA · RD 769/2014
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
                  Protocol de radioprotecció
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Verifica armilla plomada, collar tiroidal i zona segura rere la mampara abans d&apos;autoritzar cada exposició.
                </p>
                <p className="text-[10px] leading-tight text-slate-400 dark:text-slate-500 mt-2">
                  Imatge il·lustrativa generada amb IA
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDocTab('manual')}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E5F7A] dark:text-sky-400 hover:underline underline-offset-4 self-start cursor-pointer"
              >
                <span>Consultar el manual</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Badges / Achievements */}
        <section id="insignies" className="scroll-mt-24 mb-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Insígnies de competència
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Es desbloquegen automàticament a partir de les teves sessions registrades localment.
              </p>
            </div>
            {studentName && (
              <div className="sm:w-64 shrink-0">
                <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Nivell {summary.level}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {summary.totalXP % 500}/500 XP
                  </span>
                </div>
                <div
                  className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={summary.totalXP % 500}
                  aria-valuemin={0}
                  aria-valuemax={500}
                  aria-label="Progrés d'experiència cap al següent nivell"
                >
                  <div
                    className="h-full bg-[#2E5F7A] dark:bg-sky-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, ((summary.totalXP % 500) / 500) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {summary.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl border p-5 flex items-start gap-3.5 transition-colors ${
                  badge.unlocked
                    ? 'bg-white dark:bg-[#111A2B] border-[#0F766E]/40 dark:border-teal-500/40'
                    : 'bg-slate-50/70 dark:bg-[#111A2B]/60 border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    badge.unlocked
                      ? 'bg-[#0F766E]/10 text-[#0F766E] dark:bg-teal-500/20 dark:text-teal-300'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {badge.unlocked ? (
                    <Award className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {badge.name}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {badge.unlocked ? badge.description : `Pendent: ${badge.requirement}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Persisted Sessions */}
        {summary.sessions.length > 0 && (
          <section id="historial" className="scroll-mt-24 mb-16">
            <div className="mb-5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Historial recent
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
                Últimes sessions completades en aquest navegador ({summary.totalSessions} en total).
              </p>
            </div>

            <div className="clinical-card overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Data</th>
                    <th className="py-3 px-4">Escenari</th>
                    <th className="py-3 px-4 text-right">RA5</th>
                    <th className="py-3 px-4 text-right">RA6</th>
                    <th className="py-3 px-4 text-right">Global</th>
                    <th className="py-3 px-4 text-right">XP</th>
                    <th className="py-3 px-4 text-right">Estat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                  {[...summary.sessions]
                    .reverse()
                    .slice(0, 6)
                    .map((session) => (
                      <tr
                        key={session.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                          {new Date(session.timestamp).toLocaleDateString('ca-ES', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-white min-w-[180px]">
                          <div className="truncate max-w-[300px]">{session.scenarioTitle}</div>
                          <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                            {session.missionTier === 'bronze'
                              ? 'Bronze'
                              : session.missionTier === 'silver'
                                ? 'Plata'
                                : 'Or'}
                            {!session.preClinicalCompleted && ' · Només simulació'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          {session.ra5Score}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          {session.ra6Score}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                          {session.overallScore}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-[#2E5F7A] dark:text-sky-400 tabular-nums whitespace-nowrap">
                          +{session.xp}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${
                              session.passed
                                ? 'text-[#0F766E] dark:text-teal-400'
                                : 'text-[#DC2626] dark:text-red-400'
                            }`}
                          >
                            {session.passed ? 'Apte' : 'No apte'}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Documentation & Help */}
        <section id="documentacio" className="scroll-mt-24">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Documentació i recursos
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Material de referència integrat per a l&apos;alumnat i el professorat.
            </p>
          </div>

          <div className="clinical-card divide-y divide-slate-200 dark:divide-slate-800 md:divide-y-0 md:grid md:grid-cols-4 md:divide-x overflow-hidden">
            <DocRow
              icon={<FileText className="w-4 h-4" />}
              title="PRD complet"
              description="Especificació i abast del simulador"
              onClick={() => setDocTab('prd')}
            />
            <DocRow
              icon={<BookOpen className="w-4 h-4" />}
              title="Manual estudiant"
              description="Flux de sessió i controls 3D"
              onClick={() => setDocTab('manual')}
            />
            <DocRow
              icon={<Trophy className="w-4 h-4" />}
              title="Guia docent"
              description="Rúbriques, avaluació i SAGA"
              onClick={() => setDocTab('guia')}
            />
            <DocRow
              icon={<Globe className="w-4 h-4" />}
              title="Glossari CA/ES/EN"
              description="Terminologia radiològica"
              onClick={() => setDocTab('glossari')}
            />
          </div>
        </section>
      </main>

      {/* Quiet Clinical Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] pb-12">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span>© 2026 Josep Montañà Piqué</span>
            <span aria-hidden="true">·</span>
            <span>GPL-3.0 / CC BY-SA 4.0</span>
            <span aria-hidden="true">·</span>
            <span>RD 769/2014</span>
          </div>
          <PanicRgpdButton
            theme={theme === 'dark' ? 'dark' : 'light'}
            variant="student"
            studentId={studentName ?? ''}
          />
        </div>
      </footer>

      <SafetyBanner />

      {/* Modal de registre de v1.0.4 intacte (només isOpen/onSubmit): el codi
          d'alumne es valida dins el modal amb studentCode.ts */}
      <StudentRegistrationModal
        isOpen={showRegistrationModal}
        onSubmit={handleStudentRegistration}
      />

      <DocumentationModal initialTab={docTab} onClose={() => setDocTab(null)} />
    </div>
  );
};

export default Dashboard;

const MetricCell: React.FC<{
  label: string;
  value: string | number;
  subtext: string;
}> = ({ label, value, subtext }) => (
  <div className="p-5 lg:p-6">
    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
    <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums mt-1.5">
      {value}
    </p>
    <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">{subtext}</p>
  </div>
);

const DocRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}> = ({ icon, title, description, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex flex-col justify-between gap-3 cursor-pointer group"
  >
    <div className="flex items-center justify-between">
      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#2E5F7A] dark:text-sky-400 flex items-center justify-center">
        {icon}
      </div>
      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#2E5F7A] dark:group-hover:text-sky-400 transition-colors" aria-hidden="true" />
    </div>
    <div>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
    </div>
  </button>
);
