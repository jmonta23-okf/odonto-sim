import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useTeacherStore } from './hooks/useTeacherStore';
import { useTheme } from '@/shared/hooks/themeContext';
import { LanguageSwitcher } from '@/shared/components/LanguageSwitcher';
import {
  LayoutDashboard,
  Upload,
  Users,
  BarChart3,
  FileDown,
  Microscope,
  Settings,
  LogOut,
  ChevronLeft,
  FileSpreadsheet,
  Sun,
  Moon,
} from 'lucide-react';
import { TeacherBanner } from './components/TeacherBanner';
import { DefaultPinWarning } from './components/DefaultPinWarning';

export type TeacherView =
  | 'dashboard'
  | 'upload'
  | 'students'
  | 'import-students'
  | 'analytics'
  | 'export'
  | 'pathologies'
  | 'settings';

interface TeacherLayoutProps {
  currentView: TeacherView;
  onViewChange: (view: TeacherView) => void;
  children: React.ReactNode;
}

export const TeacherLayout: React.FC<TeacherLayoutProps> = ({
  currentView,
  onViewChange,
  children,
}) => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const currentTeacher = useTeacherStore((s) => s.currentTeacher);
  const logout = useTeacherStore((s) => s.logout);
  const cohorts = useTeacherStore((s) => s.cohorts);
  const selectedCohortId = useTeacherStore((s) => s.selectedCohortId);
  const setSelectedCohort = useTeacherStore((s) => s.setSelectedCohort);

  const navItems: { id: TeacherView; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: t('teacher.nav.dashboard'), icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    { id: 'upload', label: t('teacher.nav.upload'), icon: <Upload className="w-4 h-4 shrink-0" /> },
    { id: 'import-students', label: t('teacher.nav.importStudents'), icon: <FileSpreadsheet className="w-4 h-4 shrink-0" /> },
    { id: 'students', label: t('teacher.nav.students'), icon: <Users className="w-4 h-4 shrink-0" /> },
    { id: 'analytics', label: t('teacher.nav.analytics'), icon: <BarChart3 className="w-4 h-4 shrink-0" /> },
    { id: 'export', label: t('teacher.nav.export'), icon: <FileDown className="w-4 h-4 shrink-0" /> },
    { id: 'pathologies', label: t('teacher.nav.pathologies'), icon: <Microscope className="w-4 h-4 shrink-0" /> },
    { id: 'settings', label: t('teacher.nav.settings'), icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-[#0D1526] border-r border-slate-200 dark:border-slate-800 flex flex-col fixed inset-y-0 left-0 z-20">
        <div className="px-5 h-16 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h1 className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-white">
              ODONTO-SIM
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('teacher.panelTitle')}</p>
          </div>
        </div>

        {/* Selector de cohort */}
        <div className="px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800/80">
          <label
            htmlFor="teacher-cohort-select"
            className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1.5"
          >
            {t('teacher.activeCohort')}
          </label>
          <select
            id="teacher-cohort-select"
            value={selectedCohortId || ''}
            onChange={(e) => setSelectedCohort(e.target.value || null)}
            className="w-full bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium rounded-lg px-2.5 py-2 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-[#2E5F7A]/25 focus:border-[#2E5F7A] focus:outline-none"
          >
            <option value="">{t('teacher.allCohorts')}</option>
            {cohorts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Navegació */}
        <nav aria-label="Navegació docent" className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-0.5">
          {navItems.map((item) => {
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onViewChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#2E5F7A] text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer: Docent i tancar sessió */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2E5F7A]/15 text-[#2E5F7A] dark:bg-sky-500/20 dark:text-sky-300 flex items-center justify-center text-xs font-bold shrink-0">
              {currentTeacher?.displayName.charAt(0) || 'D'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {currentTeacher?.displayName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {currentTeacher?.center}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium py-2 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('teacher.logout')}</span>
          </button>
        </div>
      </aside>

      {/* Contingut principal */}
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        <header className="bg-white/95 dark:bg-[#0D1526]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 h-16 sticky top-0 z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t('teacher.backToSim')}</span>
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
              {t('dashboard.subtitle')}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <LanguageSwitcher compact />
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {new Date().toLocaleDateString(
                i18n.language === 'en' ? 'en-GB' : i18n.language === 'es' ? 'es-ES' : 'ca-ES',
                {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                }
              )}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Canviar tema"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 pb-24">
          <DefaultPinWarning theme={theme === 'dark' ? 'dark' : 'light'} className="mb-5" />
          {children}
        </main>

        <TeacherBanner />
      </div>
    </div>
  );
};
