/**
 * Component d'importació de fitxers JSON dels alumnes
 * Suporta drag&drop i selecció múltiple
 */
import React, { useState, useCallback, useRef } from 'react';
import { useTeacherStore } from './hooks/useTeacherStore';
import { validateMultipleJSON } from './utils/jsonValidator';
import type { StudentSession } from './types';
import { DataSensitivityWarning } from './components/DataSensitivityWarning';
import {
  Upload,
  FileJson,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Trash2,
  FolderOpen,
} from 'lucide-react';

export const JSONUploader: React.FC = () => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    valid: number;
    invalid: { name: string; errors: string[] }[];
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addSessions = useTeacherStore((s) => s.addSessions);
  const cohorts = useTeacherStore((s) => s.cohorts);
  const selectedCohortId = useTeacherStore((s) => s.selectedCohortId);

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      setIsProcessing(true);
      setUploadResult(null);

      try {
        const fileContents = await Promise.all(
          Array.from(files).map(async (file) => ({
            name: file.name,
            content: await file.text(),
          }))
        );

        const { valid, invalid } = validateMultipleJSON(fileContents);

        // Assignar cohort seleccionada a les sessions vàlides
        if (valid.length > 0 && selectedCohortId) {
          valid.forEach((s) => {
            s.cohortId = selectedCohortId;
          });
        }

        if (valid.length > 0) {
          await addSessions(valid);
        }

        setUploadResult({ valid: valid.length, invalid });
      } catch (error) {
        console.error('Error processant fitxers:', error);
        setUploadResult({ valid: 0, invalid: [{ name: 'Error', errors: [(error as Error).message] }] });
      } finally {
        setIsProcessing(false);
      }
    },
    [addSessions, selectedCohortId]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files.length > 0) {
        processFiles(e.dataTransfer.files);
      }
    },
    [processFiles]
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      // Reset per permetre seleccionar el mateix fitxer de nou
      e.target.value = '';
    }
  };

  const loadSampleData = async () => {
    // Genera 5 sessions de mostra per demostrar el funcionament
    const sampleSessions = generateSampleSessions();
    await addSessions(sampleSessions);
    setUploadResult({ valid: sampleSessions.length, invalid: [] });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <DataSensitivityWarning />
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Importar JSONs d'alumnes</h1>
        <p className="text-slate-600">
          Carrega els fitxers JSON exportats pels alumnes des del simulador per analitzar les
          seves mètriques de RA5 i RA6.
        </p>
      </div>

      {/* Selector de cohort */}
      {!selectedCohortId && cohorts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-amber-800 font-medium">
              Cap cohort seleccionada
            </p>
            <p className="text-xs text-amber-700 mt-1">
              Les sessions s'assignaran a la cohort per defecte. Pots canviar-ho al sidebar.
            </p>
          </div>
        </div>
      )}

      {/* Àrea de drag&drop */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-blue-500 bg-blue-50 scale-[1.02]'
            : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        {isProcessing ? (
          <div className="space-y-3">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-slate-600">Processant fitxers...</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto">
              <Upload className="w-8 h-8 text-white" />
            </div>
            <div>
              <p className="text-lg font-medium text-slate-800">
                Arrossega aquí els fitxers JSON
              </p>
              <p className="text-sm text-slate-500 mt-1">
                o <span className="text-blue-600 font-medium">fes clic per seleccionar-los</span>
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-2">
              <FileJson className="w-4 h-4" />
              <span>Format acceptat: metrics_*.json (schema v1.0.0)</span>
            </div>
          </div>
        )}
      </div>

      {/* Resultat de la importació */}
      {uploadResult && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Resultat de la importació</h2>
            <button
              onClick={() => setUploadResult(null)}
              className="text-slate-400 hover:text-slate-600"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>

          {uploadResult.valid > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-green-800">
                  {uploadResult.valid} sessió(ns) importada(es) correctament
                </p>
                <p className="text-sm text-green-700 mt-1">
                  Les dades ja estan disponibles al taulell i a l'analítica.
                </p>
              </div>
            </div>
          )}

          {uploadResult.invalid.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-2">
              <div className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-800">
                    {uploadResult.invalid.length} fitxer(s) amb errors
                  </p>
                  <p className="text-sm text-red-700 mt-1">
                    Aquests fitxers no s'han pogut importar:
                  </p>
                </div>
              </div>
              <div className="ml-8 space-y-1 max-h-48 overflow-y-auto">
                {uploadResult.invalid.map((err, idx) => (
                  <div key={idx} className="text-sm bg-white rounded p-2 border border-red-100">
                    <div className="font-mono text-xs text-red-700 font-medium">{err.name}</div>
                    <ul className="text-xs text-red-600 mt-1 list-disc list-inside">
                      {err.errors.map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dades de mostra */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <FolderOpen className="w-6 h-6 text-blue-600 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="font-semibold text-blue-900 mb-1">
              No tens fitxers JSON dels alumnes?
            </h3>
            <p className="text-sm text-blue-700 mb-3">
              Genera dades de mostra per provar el taulell docent. Es crearan 5 sessions
              simulades d'alumnes ficticis amb diferents nivells de rendiment.
            </p>
            <button
              onClick={loadSampleData}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
            >
              Carregar 5 sessions de mostra
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// === Helpers per generar dades de mostra ===

function generateSampleSessions(): StudentSession[] {
  const names = [
    'Maria Garcia López',
    'Joan Puig Martí',
    'Laia Fernández Vila',
    'Arnau Soler Riera',
    'Clàudia Bosch Font',
  ];

  const scenarios = [
    { title: 'Periapical del 1.6 (adult)', level: 'Bronze' as const },
    { title: 'Aleta de mossegadiura premolars', level: 'Plata' as const },
    { title: 'Sèrie completa Q1', level: 'Or' as const },
    { title: 'Protecció bàsica RA6', level: 'Bronze' as const },
    { title: 'Pacient amb reflex de nàusea', level: 'Plata' as const },
  ];

  return names.map((name, idx) => {
    const scenario = scenarios[idx];
    const ra5 = 50 + Math.random() * 50;
    const ra6 = 70 + Math.random() * 30;
    const passed = ra5 >= 50 && ra6 >= 60;
    const grade = passed ? (ra5 >= 85 ? 'Excel·lent' : ra5 >= 70 ? 'Notable' : 'Apte') : 'No Apte';

    return {
      id: `sample-${Date.now()}-${idx}`,
      sessionId: `sample-session-${idx}`,
      studentName: name,
      cohortId: 'default-2026',
      scenarioTitle: scenario.title,
      scenarioLevel: scenario.level,
      mode: 'Tutoria' as const,
      exportDate: new Date().toISOString(),
      radioprotection: {
        score: ra6,
        leadApronPlaced: true,
        thyroidCollarPlaced: Math.random() > 0.2,
        operatorInSafeZone: Math.random() > 0.1,
        criticalErrors: Math.random() > 0.8 ? 1 : 0,
      },
      geometricAccuracy: {
        overallScore: ra5,
        verticalAngulationError: (Math.random() - 0.5) * 10,
        horizontalAngulationError: (Math.random() - 0.5) * 6,
        centeringError: Math.random() * 8,
      },
      imageQuality: {
        score: 40 + Math.random() * 60,
        diagnosticAdequacy: passed ? 'apt' : 'limitat',
        apexVisibility: passed,
        crownVisibility: passed,
        interproximalClarity: Math.random() > 0.3,
        contrastAdequacy: Math.random() > 0.2,
      },
      efficiency: {
        timeToComplete: 180 + Math.random() * 300,
        attemptsCount: 1 + Math.floor(Math.random() * 3),
        protocolAdherence: 60 + Math.random() * 40,
      },
      scoring: {
        overallScore: (ra5 + ra6) / 2,
        grade,
        ra5Score: ra5,
        ra6Score: ra6,
        passed,
      },
      integrity: {
        hash: `sample-hash-${idx}`,
      },
      errors: {
        elongation: Math.random() > 0.7,
        foreshortening: Math.random() > 0.85,
        overlapping: Math.random() > 0.6,
        coneCut: Math.random() > 0.75,
        underexposure: Math.random() > 0.9,
        overexposure: Math.random() > 0.9,
      },
    };
  });
}
