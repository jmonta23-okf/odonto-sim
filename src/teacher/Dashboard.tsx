/**
 * Dashboard principal del docent
 * Mostra KPIs globals de la cohort i accions ràpides
 */
import React from 'react';
import { useTeacherStore } from './hooks/useTeacherStore';
import {
  Users,
  FileCheck,
  TrendingUp,
  Award,
  AlertTriangle,
  Upload,
  FileDown,
  BarChart3,
  Shield,
  Target,
  Clock,
  FileSpreadsheet,
} from 'lucide-react';
import type { TeacherView } from './TeacherLayout';

interface DashboardProps {
  onNavigate: (view: TeacherView) => void;
}

export const TeacherDashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const getCohortStatistics = useTeacherStore((s) => s.getCohortStatistics);
  const cohorts = useTeacherStore((s) => s.cohorts);
  const selectedCohortId = useTeacherStore((s) => s.selectedCohortId);
  const currentTeacher = useTeacherStore((s) => s.currentTeacher);
  const importedStudents = useTeacherStore((s) => s.students);

  const stats = getCohortStatistics(selectedCohortId || undefined);
  const currentCohort = cohorts.find((c) => c.id === selectedCohortId);

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              Bon dia, {currentTeacher?.displayName} 👋
            </h1>
            <p className="text-blue-100 text-lg">
              Taulell de comandament del mòdul 0732 · Exploració de la cavitat oral
            </p>
            {currentCohort && (
              <div className="mt-3 inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-sm">
                <Users className="w-4 h-4" />
                {currentCohort.name}
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="text-xs text-blue-100 mb-1">Curs acadèmic</div>
            <div className="text-2xl font-bold">{currentCohort?.academicYear || '2026-2027'}</div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          icon={<Users className="w-6 h-6" />}
          label="Alumnes actius"
          value={stats.totalStudents.toString()}
          subtitle={`${stats.totalSessions} sessions totals`}
          color="blue"
        />
        <KPICard
          icon={<Target className="w-6 h-6" />}
          label="Mitjana RA5"
          value={`${stats.averageRA5.toFixed(1)}%`}
          subtitle="Precisió geomètrica + Qualitat imatge"
          color="emerald"
          progress={stats.averageRA5}
        />
        <KPICard
          icon={<Shield className="w-6 h-6" />}
          label="Mitjana RA6"
          value={`${stats.averageRA6.toFixed(1)}%`}
          subtitle="Radioprotecció"
          color="amber"
          progress={stats.averageRA6}
        />
        <KPICard
          icon={<Award className="w-6 h-6" />}
          label="Taxa d'aprovats"
          value={`${stats.passRate.toFixed(0)}%`}
          subtitle={`${stats.totalSessions - Math.round((stats.passRate * stats.totalSessions) / 100)} sessions a reforçar`}
          color={stats.passRate >= 70 ? 'green' : 'red'}
          progress={stats.passRate}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <QuickAction
          icon={<FileSpreadsheet className="w-6 h-6" />}
          title="Alumnes SAGA"
          description={`Importa llistats del SAGA (${importedStudents.length} actuals)`}
          onClick={() => onNavigate('import-students')}
          color="blue"
        />
        <QuickAction
          icon={<Upload className="w-6 h-6" />}
          title="Importar JSONs"
          description="Carrega les mètriques exportades pels teus alumnes"
          onClick={() => onNavigate('upload')}
          color="emerald"
        />
        <QuickAction
          icon={<BarChart3 className="w-6 h-6" />}
          title="Veure Analítica"
          description="Gràfics detallats de la cohort i errors freqüents"
          onClick={() => onNavigate('analytics')}
          color="amber"
        />
        <QuickAction
          icon={<FileDown className="w-6 h-6" />}
          title="Exportar SAGA"
          description="Genera el CSV per al Departament d'Educació"
          onClick={() => onNavigate('export')}
          color="blue"
        />
      </div>

      {/* Two-column: Errors freqüents + Distribució de notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Errors més comuns */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-semibold text-slate-800">Errors més freqüents</h2>
          </div>

          {stats.mostCommonErrors.length > 0 ? (
            <div className="space-y-3">
              {stats.mostCommonErrors.map((error, idx) => (
                <div key={idx}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{error.error}</span>
                    <span className="text-slate-500">
                      {error.count} ({error.percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${getErrorColor(error.error)}`}
                      style={{ width: `${Math.min(error.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              <FileCheck className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Encara no hi ha dades per mostrar</p>
              <p className="text-xs mt-1">Importa JSONs per veure els errors de la cohort</p>
            </div>
          )}
        </div>

        {/* Distribució de notes */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-800">Distribució de qualificacions</h2>
          </div>

          {stats.totalSessions > 0 ? (
            <div className="space-y-3">
              {stats.gradeDistribution.map((item) => {
                const percentage = (item.count / stats.totalSessions) * 100;
                return (
                  <div key={item.grade}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-slate-700 flex items-center gap-2">
                        <span
                          className={`w-3 h-3 rounded-full ${getGradeColor(item.grade)}`}
                        />
                        {item.grade}
                      </span>
                      <span className="text-slate-500">
                        {item.count} ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${getGradeBarColor(item.grade)}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              <FileCheck className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Encara no hi ha sessions registrades</p>
            </div>
          )}

          {/* Temps mitjà de completació */}
          {stats.totalSessions > 0 && (
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-600">
                <Clock className="w-4 h-4" />
                <span className="text-sm">Temps mitjà per sessió</span>
              </div>
              <span className="text-lg font-bold text-slate-800">
                {formatTime(stats.averageTimeToComplete)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Nivells de missions */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">
          Progressió per nivell de missió
        </h2>
        <div className="grid grid-cols-3 gap-4">
          {stats.levelDistribution.map((level) => {
            const percentage =
              stats.totalSessions > 0 ? (level.count / stats.totalSessions) * 100 : 0;
            return (
              <div
                key={level.level}
                className="text-center p-4 bg-slate-50 rounded-lg border border-slate-200"
              >
                <div className="text-3xl mb-2">
                  {level.level === 'Bronze' && '🥉'}
                  {level.level === 'Plata' && '🥈'}
                  {level.level === 'Or' && '🥇'}
                </div>
                <div className="text-2xl font-bold text-slate-800">{level.count}</div>
                <div className="text-xs text-slate-500 mt-1">
                  {level.level} · {percentage.toFixed(0)}%
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// === Subcomponents ===

interface KPICardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtitle: string;
  color: 'blue' | 'emerald' | 'amber' | 'green' | 'red';
  progress?: number;
}

const KPICard: React.FC<KPICardProps> = ({ icon, label, value, subtitle, color, progress }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600 text-blue-600',
    emerald: 'from-emerald-500 to-emerald-600 text-emerald-600',
    amber: 'from-amber-500 to-amber-600 text-amber-600',
    green: 'from-green-500 to-green-600 text-green-600',
    red: 'from-red-500 to-red-600 text-red-600',
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition">
      <div className="flex items-start justify-between mb-3">
        <div
          className={`w-11 h-11 rounded-lg bg-gradient-to-br ${colorClasses[color].split(' ').slice(0, 2).join(' ')} flex items-center justify-center text-white`}
        >
          {icon}
        </div>
        {progress !== undefined && (
          <span className="text-xs font-medium text-slate-500">
            {progress >= 70 ? '✓' : progress >= 50 ? '⚠' : '✗'}
          </span>
        )}
      </div>
      <div className={`text-3xl font-bold ${colorClasses[color].split(' ')[2]} mb-1`}>{value}</div>
      <div className="text-sm font-medium text-slate-700 mb-1">{label}</div>
      <div className="text-xs text-slate-500">{subtitle}</div>
      {progress !== undefined && (
        <div className="mt-3 w-full bg-slate-100 rounded-full h-1.5">
          <div
            className={`h-1.5 rounded-full bg-gradient-to-r ${colorClasses[color].split(' ').slice(0, 2).join(' ')} transition-all`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      )}
    </div>
  );
};

interface QuickActionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  color: 'blue' | 'emerald' | 'amber';
}

const QuickAction: React.FC<QuickActionProps> = ({ icon, title, description, onClick, color }) => {
  const colors = {
    blue: 'from-blue-50 to-cyan-50 border-blue-200 hover:border-blue-400 text-blue-700',
    emerald: 'from-emerald-50 to-teal-50 border-emerald-200 hover:border-emerald-400 text-emerald-700',
    amber: 'from-amber-50 to-orange-50 border-amber-200 hover:border-amber-400 text-amber-700',
  };

  return (
    <button
      onClick={onClick}
      className={`bg-gradient-to-br ${colors[color]} border-2 rounded-xl p-5 text-left transition hover:shadow-md`}
    >
      <div className="mb-3">{icon}</div>
      <h3 className="font-bold text-lg mb-1">{title}</h3>
      <p className="text-sm opacity-80">{description}</p>
    </button>
  );
};

// === Helpers ===

function getErrorColor(error: string): string {
  const colors: Record<string, string> = {
    Elongació: 'bg-red-500',
    Escurçament: 'bg-red-400',
    Superposició: 'bg-orange-500',
    'Tall de con': 'bg-amber-500',
    Subexposició: 'bg-yellow-500',
    Sobreexposició: 'bg-yellow-400',
  };
  return colors[error] || 'bg-slate-400';
}

function getGradeColor(grade: string): string {
  const colors: Record<string, string> = {
    'Excel·lent': 'bg-emerald-500',
    Notable: 'bg-blue-500',
    Apte: 'bg-amber-500',
    'No Apte': 'bg-red-500',
  };
  return colors[grade] || 'bg-slate-400';
}

function getGradeBarColor(grade: string): string {
  const colors: Record<string, string> = {
    'Excel·lent': 'bg-gradient-to-r from-emerald-500 to-emerald-600',
    Notable: 'bg-gradient-to-r from-blue-500 to-blue-600',
    Apte: 'bg-gradient-to-r from-amber-500 to-amber-600',
    'No Apte': 'bg-gradient-to-r from-red-500 to-red-600',
  };
  return colors[grade] || 'bg-slate-400';
}

function formatTime(seconds: number): string {
  if (seconds === 0) return '-';
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
