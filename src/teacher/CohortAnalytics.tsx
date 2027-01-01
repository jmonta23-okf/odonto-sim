/**
 * Analítica de cohort amb gràfics (simulats amb divs, sense Recharts)
 * Mostra tendències, errors freqüents i distribució de notes
 */
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTeacherStore } from './hooks/useTeacherStore';
import { BarChart3, TrendingUp, AlertTriangle, Target, Shield, Award } from 'lucide-react';
import { ErrorTrendsChart } from './components/ErrorTrendsChart';
import { StudentStudyGuide } from './components/StudentStudyGuide';
import { buildStudentComparisons } from './utils/errorTrends';

export const CohortAnalytics: React.FC = () => {
  const { t } = useTranslation();
  const getCohortStatistics = useTeacherStore((s) => s.getCohortStatistics);
  const getFilteredSessions = useTeacherStore((s) => s.getFilteredSessions);
  const selectedCohortId = useTeacherStore((s) => s.selectedCohortId);
  const cohorts = useTeacherStore((s) => s.cohorts);
  const [selectedStudentName, setSelectedStudentName] = useState<string | null>(null);

  const stats = getCohortStatistics(selectedCohortId || undefined);
  const sessions = getFilteredSessions();
  const currentCohort = cohorts.find((c) => c.id === selectedCohortId);

  const comparisons = useMemo(() => buildStudentComparisons(sessions), [sessions]);

  const trendSessions = useMemo(() => {
    if (!selectedStudentName) return sessions;
    return sessions.filter(
      (s) => s.studentName.trim().toLowerCase() === selectedStudentName.trim().toLowerCase()
    );
  }, [sessions, selectedStudentName]);

  if (stats.totalSessions === 0) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <BarChart3 className="w-10 h-10 text-slate-400" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">
          {t('analytics.noDataTitle')}
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          {t('analytics.noDataDesc')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
          {t('analytics.title')}
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          {currentCohort?.name || t('teacher.allCohorts')} · {stats.totalSessions}{' '}
          {t('analytics.sessionsOf')} {stats.totalStudents} {t('analytics.students')}
        </p>
      </div>

      {/* Mètriques principals */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          icon={<Target className="w-6 h-6 text-emerald-600" />}
          label={t('analytics.ra5Title')}
          value={stats.averageRA5}
          subtitle={t('analytics.ra5Sub')}
        />
        <MetricCard
          icon={<Shield className="w-6 h-6 text-amber-600" />}
          label={t('analytics.ra6Title')}
          value={stats.averageRA6}
          subtitle={t('analytics.ra6Sub')}
        />
        <MetricCard
          icon={<Award className="w-6 h-6 text-blue-600" />}
          label={t('analytics.passRate')}
          value={stats.passRate}
          subtitle={`${Math.round((stats.passRate * stats.totalSessions) / 100)} / ${stats.totalSessions}`}
        />
      </div>

      {/* Evolució temporal dels errors freqüents */}
      <ErrorTrendsChart
        sessions={trendSessions}
        selectedStudentName={selectedStudentName}
      />

      {/* Guia d'estudi i comparativa per alumne */}
      <StudentStudyGuide
        comparisons={comparisons}
        selectedStudentName={selectedStudentName}
        onSelectStudent={setSelectedStudentName}
      />

      {/* Anàlisi d'errors (el més important pedagògicament) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
          <h2 className="text-xl font-bold text-slate-800">{t('analytics.pedagogicalErrors')}</h2>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Errors més freqüents que cal reforçar a classe segons les dades de la cohort.
        </p>

        <div className="space-y-4">
          {stats.mostCommonErrors.map((error, idx) => (
            <div key={idx} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold ${
                      error.percentage > 50
                        ? 'bg-red-500'
                        : error.percentage > 25
                        ? 'bg-amber-500'
                        : 'bg-blue-500'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800">{error.error}</h3>
                    <p className="text-sm text-slate-500">
                      {error.count} incidències ({error.percentage.toFixed(1)}% de les sessions)
                    </p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    error.percentage > 50
                      ? 'bg-red-100 text-red-700'
                      : error.percentage > 25
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {error.percentage > 50
                    ? 'CRÍTIC'
                    : error.percentage > 25
                    ? 'ATENCIÓ'
                    : 'ACCEPTABLE'}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 mb-3">
                <div
                  className={`h-2 rounded-full transition-all ${
                    error.percentage > 50
                      ? 'bg-red-500'
                      : error.percentage > 25
                      ? 'bg-amber-500'
                      : 'bg-blue-500'
                  }`}
                  style={{ width: `${Math.min(error.percentage, 100)}%` }}
                />
              </div>
              <div className="bg-white rounded-md p-3 border border-slate-100">
                <p className="text-sm text-slate-700">
                  <strong>{t('analytics.recommendation')}</strong>{' '}
                  {getPedagogicalRecommendation(error.error)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Distribució de notes i nivells */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribució de notes */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-800">{t('analytics.gradeDistribution')}</h2>
          </div>
          <div className="space-y-3">
            {stats.gradeDistribution.map((item) => {
              const percentage = (item.count / stats.totalSessions) * 100;
              return (
                <div key={item.grade}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{item.grade}</span>
                    <span className="text-slate-500">
                      {item.count} ({percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full ${getGradeBarColor(item.grade)}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Progressió per nivell */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-purple-600" />
            <h2 className="text-lg font-bold text-slate-800">{t('analytics.levelDistribution')}</h2>
          </div>
          <div className="space-y-3">
            {stats.levelDistribution.map((item) => {
              const percentage = (item.count / stats.totalSessions) * 100;
              return (
                <div key={item.level} className="flex items-center gap-3">
                  <div className="text-3xl">
                    {item.level === 'Bronze' && '🥉'}
                    {item.level === 'Plata' && '🥈'}
                    {item.level === 'Or' && '🥇'}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-slate-700">{item.level}</span>
                      <span className="text-slate-500">
                        {item.count} ({percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${getLevelBarColor(item.level)}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Conclusions automàtiques */}
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border border-blue-200 p-6">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          {t('analytics.conclusions')}
        </h2>
        <div className="space-y-3 text-sm text-slate-700">
          <Conclusion
            positive={stats.averageRA5 >= 70}
            text={
              stats.averageRA5 >= 70
                ? `Bona tècnica radiogràfica (RA5: ${stats.averageRA5.toFixed(1)}%). La classe domina els posicionaments.`
                : `Cal reforçar la tècnica radiogràfica (RA5: ${stats.averageRA5.toFixed(1)}%). Recomanable practicar més la bisectriu.`
            }
          />
          <Conclusion
            positive={stats.averageRA6 >= 80}
            text={
              stats.averageRA6 >= 80
                ? `Excel·lent cultura de radioprotecció (RA6: ${stats.averageRA6.toFixed(1)}%).`
                : `Atenció a la radioprotecció (RA6: ${stats.averageRA6.toFixed(1)}%). Repassar el RD 601/2019 i el RD 1085/2009.`
            }
          />
          <Conclusion
            positive={stats.passRate >= 70}
            text={
              stats.passRate >= 70
                ? `Taxa d'aprovats del ${stats.passRate.toFixed(0)}%. La metodologia funciona.`
                : `Taxa d'aprovats baixa (${stats.passRate.toFixed(0)}%). Cal revisar la dificultat de les missions o oferir tutories individuals.`
            }
          />
          {stats.mostCommonErrors[0] && (
            <Conclusion
              positive={false}
              text={`Error més freqüent: ${stats.mostCommonErrors[0].error} (${stats.mostCommonErrors[0].percentage.toFixed(0)}%). Dedicar una sessió específica.`}
            />
          )}
        </div>
      </div>
    </div>
  );
};

// === Subcomponents ===

const MetricCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: number;
  subtitle: string;
}> = ({ icon, label, value, subtitle }) => (
  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
    <div className="flex items-center gap-3 mb-3">
      {icon}
      <h3 className="text-sm font-medium text-slate-600">{label}</h3>
    </div>
    <div className="flex items-baseline gap-2">
      <span className="text-4xl font-bold text-slate-800">{value.toFixed(1)}</span>
      <span className="text-lg text-slate-500">%</span>
    </div>
    <p className="text-xs text-slate-500 mt-2">{subtitle}</p>
    <div className="mt-3 w-full bg-slate-100 rounded-full h-2">
      <div
        className={`h-2 rounded-full transition-all ${
          value >= 70 ? 'bg-emerald-500' : value >= 50 ? 'bg-amber-500' : 'bg-red-500'
        }`}
        style={{ width: `${Math.min(value, 100)}%` }}
      />
    </div>
  </div>
);

const Conclusion: React.FC<{ positive: boolean; text: string }> = ({ positive, text }) => (
  <div className="flex items-start gap-2">
    <span className="text-lg">{positive ? '✅' : '⚠️'}</span>
    <p>{text}</p>
  </div>
);

// === Helpers ===

function getGradeBarColor(grade: string): string {
  const colors: Record<string, string> = {
    'Excel·lent': 'bg-gradient-to-r from-emerald-500 to-emerald-600',
    Notable: 'bg-gradient-to-r from-blue-500 to-blue-600',
    Apte: 'bg-gradient-to-r from-amber-500 to-amber-600',
    'No Apte': 'bg-gradient-to-r from-red-500 to-red-600',
  };
  return colors[grade] || 'bg-slate-400';
}

function getLevelBarColor(level: string): string {
  const colors: Record<string, string> = {
    Bronze: 'bg-gradient-to-r from-orange-400 to-orange-600',
    Plata: 'bg-gradient-to-r from-slate-400 to-slate-600',
    Or: 'bg-gradient-to-r from-yellow-400 to-yellow-600',
  };
  return colors[level] || 'bg-slate-400';
}

function getPedagogicalRecommendation(error: string): string {
  const recommendations: Record<string, string> = {
    Elongació:
      "Practicar la tècnica de la bisectriu amb models físics abans de tornar al simulador. L'error indica angulació vertical insuficient.",
    Escurçament:
      "Reforçar el concepte d'angulació vertical òptima. Utilitzar el mode tutoria amb el feix ideal superposat.",
    Superposició:
      "Dedicar una sessió específica a l'angulació horitzontal i la tangència als contactes interproximals. Fer servir radiografies reals de referència.",
    'Tall de con':
      "Practicar el centrat del feix respecte al receptor. Utilitzar exercicis de precisió mil·limètrica amb els controls X/Y.",
    Subexposició:
      "Repassar la relació kV×mA×temps. Fer servir la calculadora d'exposició del simulador i comparar amb taules clíniques reals.",
    Sobreexposició:
      "Sensibilitzar sobre la justificació de la dosi (principi ALARA). Analitzar l'impacte de la sobreexposició en la qualitat diagnòstica.",
  };
  return recommendations[error] || "Reforçar aquest concepte a la propera sessió teòrica.";
}
