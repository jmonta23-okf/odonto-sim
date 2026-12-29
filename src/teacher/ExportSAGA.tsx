/**
 * Pàgina d'exportació de notes a SAGA/Esfera
 * Genera CSV compatible amb el Departament d'Educació
 */
import React, { useState } from 'react';
import { useTeacherStore } from './hooks/useTeacherStore';
import { generateSAGACSV, generateSummaryCSV, downloadCSV } from './utils/csvExporter';
import { FileDown, FileSpreadsheet, FileText, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { DataSensitivityWarning } from './components/DataSensitivityWarning';

export const ExportSAGA: React.FC = () => {
  const sessions = useTeacherStore((s) => s.sessions);
  const cohorts = useTeacherStore((s) => s.cohorts);
  const settings = useTeacherStore((s) => s.settings);
  const selectedCohortId = useTeacherStore((s) => s.selectedCohortId);
  const importedStudents = useTeacherStore((s) => s.students);

  const [previewMode, setPreviewMode] = useState<'saga' | 'summary'>('saga');
  const [exportSuccess, setExportSuccess] = useState(false);

  const currentCohort = cohorts.find((c) => c.id === selectedCohortId);
  const cohortName = currentCohort?.name || 'Sense cohort';
  const academicYear = currentCohort?.academicYear || '2025-2026';
  const moduleCode = '0732';
  const moduleTitle = 'Exploració de la cavitat oral';

  const filteredSessions = selectedCohortId
    ? sessions.filter((s) => s.cohortId === selectedCohortId)
    : sessions;

  const exportOptions = {
    sessions: filteredSessions,
    settings,
    cohortName,
    academicYear,
    moduleCode,
    moduleTitle,
    importedStudents,
  };

  const sagaCSV = generateSAGACSV(exportOptions);
  const summaryCSV = generateSummaryCSV(exportOptions);

  const handleDownloadSAGA = () => {
    const filename = `notes_${moduleCode}_${academicYear.replace('-', '')}_${new Date().toISOString().split('T')[0]}.csv`;
    downloadCSV(sagaCSV, filename);
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 3000);
  };

  const handleDownloadSummary = () => {
    const filename = `resum_${moduleCode}_${academicYear.replace('-', '')}_${new Date().toISOString().split('T')[0]}.csv`;
    downloadCSV(summaryCSV, filename);
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      <DataSensitivityWarning />
      <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-amber-900 leading-relaxed">
          <strong>El NIA és una dada personal identificativa.</strong> La columna <code className="rounded bg-amber-100 px-1">NIA</code>{' '}
          (Número d&apos;Identificació de l&apos;Alumne), juntament amb els cognoms i el nom, identifiquen l&apos;alumnat:
          aquest CSV s&apos;ha de quedar als canals del centre i <strong>no s&apos;ha de pujar a cap IA externa</strong> ni
          compartir fora del centre (RGPD). Els JSON de l&apos;alumnat sí que surten pseudonimitzats
          (codi o àlies, mai el nom).
        </p>
      </div>
      <div>
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Exportar notes a SAGA/Esfera</h1>
        <p className="text-slate-600">
          Genera els fitxers CSV per importar les qualificacions al sistema oficial del
          Departament d'Educació.
        </p>
      </div>

      {/* Info del mòdul i cohort */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-blue-700 font-medium">Mòdul</div>
              <div className="text-slate-800 font-semibold">{moduleCode}</div>
            </div>
            <div>
              <div className="text-blue-700 font-medium">Títol</div>
              <div className="text-slate-800 font-semibold">{moduleTitle}</div>
            </div>
            <div>
              <div className="text-blue-700 font-medium">Cohort</div>
              <div className="text-slate-800 font-semibold">{cohortName}</div>
            </div>
            <div>
              <div className="text-blue-700 font-medium">Curs acadèmic</div>
              <div className="text-slate-800 font-semibold">{academicYear}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Estadístiques prèvies */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatBox label="Alumnes" value={new Set(filteredSessions.map((s) => s.studentName.toLowerCase())).size} />
        <StatBox label="Sessions" value={filteredSessions.length} />
        <StatBox
          label="Mitjana global"
          value={
            filteredSessions.length > 0
              ? (filteredSessions.reduce((s, x) => s + x.scoring.overallScore, 0) / filteredSessions.length).toFixed(1)
              : '0'
          }
          suffix="%"
        />
        <StatBox
          label="Taxa aprovats"
          value={
            filteredSessions.length > 0
              ? ((filteredSessions.filter((s) => s.scoring.passed).length / filteredSessions.length) * 100).toFixed(0)
              : '0'
          }
          suffix="%"
        />
      </div>

      {filteredSessions.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-amber-800">No hi ha sessions per exportar</p>
            <p className="text-sm text-amber-700 mt-1">
              Importa alguns JSONs abans de generar els CSV per al SAGA.
            </p>
          </div>
        </div>
      )}

      {filteredSessions.length > 0 && (
        <>
          {/* Selector de vista */}
          <div className="flex gap-2 border-b border-slate-200">
            <button
              onClick={() => setPreviewMode('saga')}
              className={`px-4 py-2 text-sm font-medium transition border-b-2 ${
                previewMode === 'saga'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 inline mr-2" />
              CSV per al SAGA
            </button>
            <button
              onClick={() => setPreviewMode('summary')}
              className={`px-4 py-2 text-sm font-medium transition border-b-2 ${
                previewMode === 'summary'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <FileText className="w-4 h-4 inline mr-2" />
              Resum pedagògic
            </button>
          </div>

          {/* Preview del CSV */}
          <div className="bg-slate-900 rounded-xl overflow-hidden">
            <div className="bg-slate-800 px-4 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300 text-xs">
                <FileDown className="w-4 h-4" />
                <span className="font-mono">
                  {previewMode === 'saga' ? 'notes_0732_*.csv' : 'resum_0732_*.csv'}
                </span>
              </div>
              <span className="text-xs text-slate-400">
                Format: UTF-8 · Separador: ; · Decimal: ,
              </span>
            </div>
            <pre className="p-4 text-xs text-slate-100 font-mono overflow-x-auto max-h-96 overflow-y-auto">
              {(previewMode === 'saga' ? sagaCSV : summaryCSV).slice(0, 2000)}
              {(previewMode === 'saga' ? sagaCSV : summaryCSV).length > 2000 && (
                <span className="text-slate-500">
                  {'\n'}... ({(previewMode === 'saga' ? sagaCSV : summaryCSV).split('\n').length - 1}{' '}
                  línies totals)
                </span>
              )}
            </pre>
          </div>

          {/* Botons de descàrrega */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={handleDownloadSAGA}
              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl p-5 text-left transition shadow-lg hover:shadow-xl"
            >
              <FileSpreadsheet className="w-8 h-8 mb-3" />
              <h3 className="text-lg font-bold mb-1">Descarregar CSV per al SAGA</h3>
              <p className="text-sm text-blue-100">
                Fitxer amb les notes de cada alumne per importar al sistema oficial.
              </p>
            </button>

            <button
              onClick={handleDownloadSummary}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl p-5 text-left transition shadow-lg hover:shadow-xl"
            >
              <FileText className="w-8 h-8 mb-3" />
              <h3 className="text-lg font-bold mb-1">Descarregar Resum Pedagògic</h3>
              <p className="text-sm text-emerald-100">
                Informe amb estadístiques i errors freqüents per a la memòria docent.
              </p>
            </button>
          </div>

          {exportSuccess && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-green-800">
                  Fitxer descarregat correctament
                </p>
                <p className="text-sm text-green-700 mt-1">
                  Revisa la carpeta de descàrregues del teu navegador.
                </p>
              </div>
            </div>
          )}

          {/* Guia d'importació al SAGA */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
              📖 Com importar al SAGA/Esfera
            </h3>
            <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
              <li>Obre el SAGA/Esfera i accedeix al mòdul 0732 del curs actual.</li>
              <li>Ves a la secció d'importació de notes (CSV).</li>
              <li>
                Puja el fitxer <code className="bg-slate-200 px-1.5 py-0.5 rounded text-xs">notes_0732_*.csv</code>.
              </li>
              <li>
                El sistema detectarà automàticament el separador <code className="bg-slate-200 px-1.5 py-0.5 rounded text-xs">;</code> i el
                decimal <code className="bg-slate-200 px-1.5 py-0.5 rounded text-xs">,</code>.
              </li>
              <li>Revisa la vista prèvia i confirma la importació.</li>
              <li>Verifica que les notes RA5 i RA6 s'han assignat correctament.</li>
            </ol>
          </div>
        </>
      )}
    </div>
  );
};

const StatBox: React.FC<{ label: string; value: number | string; suffix?: string }> = ({
  label,
  value,
  suffix,
}) => (
  <div className="bg-white rounded-xl border border-slate-200 p-4">
    <div className="text-xs text-slate-600 mb-1">{label}</div>
    <div className="text-2xl font-bold text-slate-800">
      {value}
      {suffix && <span className="text-sm text-slate-600 ml-1">{suffix}</span>}
    </div>
  </div>
);
