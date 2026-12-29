/**
 * Layout del Taulell Docent amb sidebar i topbar
 */
import React from 'react';
import { useTeacherStore } from './hooks/useTeacherStore';
import {
  LayoutDashboard,
  Upload,
  Users,
  BarChart3,
  FileDown,
  Microscope,
  Settings,
  LogOut,
  Shield,
  GraduationCap,
  ChevronLeft,
  FileSpreadsheet,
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
  const currentTeacher = useTeacherStore((s) => s.currentTeacher);
  const logout = useTeacherStore((s) => s.logout);
  const cohorts = useTeacherStore((s) => s.cohorts);
  const selectedCohortId = useTeacherStore((s) => s.selectedCohortId);
  const setSelectedCohort = useTeacherStore((s) => s.setSelectedCohort);

  const navItems: { id: TeacherView; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Escriptori', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'upload', label: 'Importar JSONs', icon: <Upload className="w-5 h-5" /> },
    { id: 'import-students', label: 'Alumnes SAGA', icon: <FileSpreadsheet className="w-5 h-5" /> },
    { id: 'students', label: 'Sessions', icon: <Users className="w-5 h-5" /> },
    { id: 'analytics', label: 'Analítica', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'export', label: 'Exportar SAGA', icon: <FileDown className="w-5 h-5" /> },
    { id: 'pathologies', label: 'Patologies', icon: <Microscope className="w-5 h-5" /> },
    { id: 'settings', label: 'Configuració', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed h-screen">
        {/* Header */}
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm">ODONTO-SIM v1.0</h1>
              <p className="text-xs text-slate-400">Taulell Docent</p>
            </div>
          </div>
        </div>

        {/* Selector de cohort */}
        <div className="px-4 py-3 border-b border-slate-800">
          <label className="text-xs text-slate-400 block mb-1">Cohort activa</label>
          <select
            value={selectedCohortId || ''}
            onChange={(e) => setSelectedCohort(e.target.value || null)}
            className="w-full bg-slate-800 text-white text-sm rounded px-2 py-1.5 border border-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="">Totes les cohorts</option>
            {cohorts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Navegació */}
        <nav className="flex-1 overflow-y-auto py-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3 px-5 py-3 text-sm transition ${
                currentView === item.id
                  ? 'bg-blue-600 text-white border-l-4 border-blue-400'
                  : 'text-slate-300 hover:bg-slate-800 border-l-4 border-transparent'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Footer: Professor i logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-full flex items-center justify-center text-sm font-bold">
              {currentTeacher?.displayName.charAt(0) || 'D'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{currentTeacher?.displayName}</p>
              <p className="text-xs text-slate-400 truncate">{currentTeacher?.center}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm py-2 rounded transition"
          >
            <LogOut className="w-4 h-4" />
            Tancar sessió
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 ml-64 overflow-y-auto">
        {/* Topbar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => (window.location.href = '/')}
                className="flex items-center gap-1 text-sm text-slate-600 hover:text-blue-600 transition"
                title="Tornar al simulador de l'alumne"
              >
                <ChevronLeft className="w-4 h-4" />
                Tornar al simulador
              </button>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-medium text-slate-700">
                  MP 0732 · Exploració de la cavitat oral
                </span>
              </div>
            </div>
            <div className="text-xs text-slate-600">
              {new Date().toLocaleDateString('ca-ES', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6 pb-24 min-h-[calc(100vh-120px)]">
          <DefaultPinWarning theme="light" className="mb-5" />
          {children}
        </main>

        {/* Banner del docent (professional, sense referència a radiació) */}
        <TeacherBanner />
      </div>
    </div>
  );
};
