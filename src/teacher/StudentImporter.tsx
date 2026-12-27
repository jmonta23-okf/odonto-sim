/**
 * StudentImporter - Importador d'alumnes des del SAGA
 * 
 * Component per importar llistats d'alumnes exportats des del SAGA
 * (Sistema d'Administració i Gestió Acadèmica) del Departament d'Educació.
 * 
 * Característiques:
 * - Drag & drop de fitxers CSV
 * - Preview de dades abans d'importar
 * - Validació de format i duplicats
 * - Integració amb IndexedDB (Dexie)
 * - Export de plantilla de mostra
 * 
 * @module StudentImporter
 * @author Josep Montañà Piqué
 * @license GPL-3.0
 */

import { useState, useCallback, useRef } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle, Download, X, Users, Info } from 'lucide-react';
import {
  importSAGACSV,
  generateSampleSAGACSV,
  SAGAImportResult,
} from './utils/sagaImporter';
import { useTeacherStore } from './hooks/useTeacherStore';
import { DataSensitivityWarning } from './components/DataSensitivityWarning';

interface StudentImporterProps {
  onImportComplete?: (count: number) => void;
}

export function StudentImporter({ onImportComplete }: StudentImporterProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [importResult, setImportResult] = useState<SAGAImportResult | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const addStudents = useTeacherStore(state => state.addStudents);
  const students = useTeacherStore(state => state.students);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt')) {
      alert('Si us plau, selecciona un fitxer CSV del SAGA');
      return;
    }

    try {
      // Llegir el fitxer amb codificació UTF-8
      const content = await file.text();
      const result = importSAGACSV(content);
      
      setImportResult(result);
      
      if (result.stats.validStudents > 0) {
        setShowPreview(true);
      }
    } catch (error) {
      console.error('Error processant el fitxer:', error);
      alert('Error llegint el fitxer. Assegura\'t que és un CSV vàlid.');
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFile(files[0]);
    }
  }, [processFile]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  }, [processFile]);

  const handleConfirmImport = useCallback(async () => {
    if (!importResult) return;
    
    setIsImporting(true);
    
    try {
      // Convertir SAGAStudent al format del store
      const studentsToAdd = importResult.students.map(s => ({
        nia: s.nia,
        name: s.name,
        firstName: s.firstName,
        lastName: s.lastName,
        documentId: s.documentId,
        importedAt: new Date().toISOString(),
        source: 'SAGA' as const
      }));
      
      // Afegir al store (IndexedDB)
      await addStudents(studentsToAdd);
      
      // Callback
      onImportComplete?.(importResult.stats.validStudents);
      
      // Reset
      setImportResult(null);
      setShowPreview(false);
      
      // Feedback
      alert(`✅ ${importResult.stats.validStudents} alumnes importats correctament!`);
    } catch (error) {
      console.error('Error important alumnes:', error);
      alert('Error important els alumnes. Revisa la consola per a més detalls.');
    } finally {
      setIsImporting(false);
    }
  }, [importResult, addStudents, onImportComplete]);

  const handleDownloadSample = useCallback(() => {
    const sample = generateSampleSAGACSV();
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'saga_alumnes_mostra.csv';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleCancel = useCallback(() => {
    setImportResult(null);
    setShowPreview(false);
  }, []);

  return (
    <div className="space-y-6">
      <DataSensitivityWarning />
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-6 h-6" />
            Importació d'alumnes del SAGA
          </h2>
          <p className="text-slate-600 mt-1">
            Importa llistats d'alumnes exportats des del SAGA (Departament d'Educació)
          </p>
        </div>
        <button
          onClick={handleDownloadSample}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
        >
          <Download className="w-4 h-4" />
          Descarregar plantilla de mostra
        </button>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex gap-3">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Com exportar des del SAGA:</p>
            <ol className="list-decimal list-inside space-y-1 text-blue-700">
              <li>Accedeix al SAGA → Alumnes → Llistats</li>
              <li>Selecciona "Llistat d'alumnes del grup"</li>
              <li>Exporta en format CSV (separador punt i coma)</li>
              <li>Arrossega el fitxer a la zona inferior</li>
            </ol>
            <p className="mt-2 text-xs text-blue-600">
              Format esperat: <code className="bg-blue-100 px-1 rounded">#;"ALUMNE";"DOCUMENT IDENTITAT"</code>
            </p>
          </div>
        </div>
      </div>

      {/* Estadístiques actuals */}
      <div className="bg-white rounded-lg border border-slate-200 p-4">
        <h3 className="font-medium text-slate-700 mb-2">Alumnes actuals al sistema</h3>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-500" />
            <span className="text-2xl font-bold text-slate-800">{students.length}</span>
            <span className="text-slate-500">alumnes registrats</span>
          </div>
          {students.length > 0 && (
            <span className="text-xs text-slate-400">
              (Última importació: {students[students.length - 1]?.importedAt ? new Date(students[students.length - 1].importedAt!).toLocaleDateString('ca') : 'N/A'})
            </span>
          )}
        </div>
      </div>

      {/* Drop Zone */}
      {!showPreview && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-xl p-12 text-center cursor-pointer
            transition-all duration-200
            ${isDragging 
              ? 'border-blue-500 bg-blue-50' 
              : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
            }
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            onChange={handleFileSelect}
            className="hidden"
          />
          
          <div className="flex flex-col items-center gap-4">
            <div className={`
              w-16 h-16 rounded-full flex items-center justify-center
              ${isDragging ? 'bg-blue-100' : 'bg-slate-100'}
            `}>
              <Upload className={`w-8 h-8 ${isDragging ? 'text-blue-600' : 'text-slate-400'}`} />
            </div>
            
            <div>
              <p className="text-lg font-medium text-slate-700">
                {isDragging ? 'Deixa anar el fitxer aquí' : 'Arrossega un fitxer CSV del SAGA'}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                o clica per seleccionar-lo manualment
              </p>
            </div>
            
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <FileText className="w-4 h-4" />
              <span>Formats acceptats: .csv, .txt (codificació UTF-8)</span>
            </div>
          </div>
        </div>
      )}

      {/* Import Result Summary */}
      {importResult && (
        <div className={`rounded-lg p-4 ${importResult.success ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'}`}>
          <div className="flex items-start gap-3">
            {importResult.success ? (
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <h3 className={`font-medium ${importResult.success ? 'text-green-800' : 'text-amber-800'}`}>
                {importResult.success ? 'Fitxer processat correctament' : 'S\'han detectat problemes'}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3">
                <div className="text-center">
                  <p className="text-2xl font-bold text-slate-800">{importResult.stats.validStudents}</p>
                  <p className="text-xs text-slate-500">Alumnes vàlids</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-slate-800">{importResult.stats.totalLines}</p>
                  <p className="text-xs text-slate-500">Línies llegides</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-amber-600">{importResult.stats.duplicates}</p>
                  <p className="text-xs text-slate-500">Duplicats</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-600">{importResult.errors.length}</p>
                  <p className="text-xs text-slate-500">Errors</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Errors Detail */}
      {importResult && importResult.errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="font-medium text-red-800 mb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            Errors detectats ({importResult.errors.length})
          </h3>
          <div className="max-h-40 overflow-y-auto space-y-1">
            {importResult.errors.slice(0, 10).map((error, i) => (
              <div key={i} className="text-sm text-red-700 flex gap-2">
                <span className="text-red-400">Línia {error.line}:</span>
                <span>{error.message}</span>
              </div>
            ))}
            {importResult.errors.length > 10 && (
              <p className="text-xs text-red-500 italic">
                ...i {importResult.errors.length - 10} errors més
              </p>
            )}
          </div>
        </div>
      )}

      {/* Warnings Detail */}
      {importResult && importResult.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <h3 className="font-medium text-amber-800 mb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            Advertències ({importResult.warnings.length})
          </h3>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {importResult.warnings.slice(0, 5).map((warning, i) => (
              <div key={i} className="text-sm text-amber-700 flex gap-2">
                <span className="text-amber-400">Línia {warning.line}:</span>
                <span>{warning.message}</span>
              </div>
            ))}
            {importResult.warnings.length > 5 && (
              <p className="text-xs text-amber-500 italic">
                ...i {importResult.warnings.length - 5} advertències més
              </p>
            )}
          </div>
        </div>
      )}

      {/* Preview Table */}
      {showPreview && importResult && importResult.students.length > 0 && (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-medium text-slate-700">
              Preview dels alumnes a importar ({importResult.students.length})
            </h3>
            <button
              onClick={() => setShowPreview(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-slate-600">NIA</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-600">Nom</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-600">Cognoms</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-600">Document</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {importResult.students.slice(0, 20).map((student, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono text-xs">{student.nia}</td>
                    <td className="px-4 py-2">{student.firstName}</td>
                    <td className="px-4 py-2 text-slate-600">{student.lastName}</td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-500">
                      {student.documentId || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {importResult.students.length > 20 && (
              <div className="px-4 py-2 bg-slate-50 text-center text-sm text-slate-500">
                ...i {importResult.students.length - 20} alumnes més
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {showPreview && importResult && (
        <div className="flex gap-3 justify-end">
          <button
            onClick={handleCancel}
            disabled={isImporting}
            className="px-6 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel·lar
          </button>
          <button
            onClick={handleConfirmImport}
            disabled={isImporting || importResult.stats.validStudents === 0}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isImporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Important...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                Importar {importResult.stats.validStudents} alumnes
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
