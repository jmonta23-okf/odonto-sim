/**
 * Exportador de notes a CSV per al SAGA/Esfera (Departament d'Educació)
 * Format compatible amb la importació de notes del CFGS d'Higiene Bucodental
 * 
 * Si els alumnes han estat importats prèviament des del SAGA, utilitza els NIA reals.
 * En cas contrari, genera NIA simulats.
 */
import type { StudentSession, TeacherSettings, ImportedStudent } from '../types';
import { PASS_SCORE, gradeFor } from '@/shared/utils/scoring';

interface ExportOptions {
  sessions: StudentSession[];
  settings: TeacherSettings;
  cohortName: string;
  academicYear: string;
  moduleCode: string;
  moduleTitle: string;
  importedStudents?: ImportedStudent[];  // Alumnes importats del SAGA
}

/**
 * Genera un CSV amb les notes de cada alumne per als RA5 i RA6
 * Format SAGA: separador ; i decimal , (estàndard Catalunya)
 */
export function generateSAGACSV(options: ExportOptions): string {
  const { sessions, settings, academicYear, moduleCode, moduleTitle, importedStudents = [] } = options;
  const separator = ';';
  const decimal = ',';

  // Funció per cercar el NIA d'un alumne pel seu nom
  const findNIA = (sessionName: string): string | null => {
    const normalized = sessionName.toLowerCase().trim();
    const match = importedStudents.find((student) => {
      const studentName = student.name.toLowerCase().trim();
      const studentFirst = student.firstName.toLowerCase().trim();
      const studentLast = student.lastName.toLowerCase().trim();
      
      if (studentName === normalized) return true;
      const reversed = `${studentFirst} ${studentLast}`.toLowerCase();
      if (reversed === normalized) return true;
      if (normalized.includes(studentFirst) && 
          studentLast.split(' ').some(last => normalized.includes(last))) {
        return true;
      }
      return false;
    });
    return match?.nia || null;
  };

  // Agrupar sessions per alumne (pot haver-hi múltiples sessions per alumne)
  const studentMap = new Map<string, StudentSession[]>();
  sessions.forEach((s) => {
    const key = s.studentName.toLowerCase();
    if (!studentMap.has(key)) {
      studentMap.set(key, []);
    }
    studentMap.get(key)!.push(s);
  });

  // Capçalera del CSV (format SAGA)
  const headers = [
    'NIA', // Número d'identificació de l'alumne (simulat)
    'COGNOMS_NOM',
    'MODUL',
    'RA5_PrecisióGeomètrica', // 0-10
    'RA5_QualitatImatge', // 0-10
    'RA6_Radioprotecció', // 0-10
    'RA5_NotaFinal', // Mitjana ponderada RA5
    'RA6_NotaFinal', // Nota RA6
    'NOTA_GLOBAL_MODUL', // 0-10
    'QUALIFICACIO', // Apte/No Apte
    'SESSIONS_REALITZADES',
    'DATA_EXPORTACIO',
    'OBSERVACIONS',
  ];

  const rows: string[][] = [headers];

  // Generar una fila per cada alumne
  Array.from(studentMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([, studentSessions], index) => {
      const firstSession = studentSessions[0];
      const studentName = firstSession.studentName;

      // Calcular mitjanes de totes les sessions de l'alumne
      const avgRA5Geom =
        studentSessions.reduce((sum, s) => sum + s.geometricAccuracy.overallScore, 0) /
        studentSessions.length;
      const avgRA5Img =
        studentSessions.reduce((sum, s) => sum + s.imageQuality.score, 0) /
        studentSessions.length;
      const avgRA6 =
        studentSessions.reduce((sum, s) => sum + s.radioprotection.score, 0) /
        studentSessions.length;

      // Convertir de 0-100 a 0-10
      const ra5Geom10 = avgRA5Geom / 10;
      const ra5Img10 = avgRA5Img / 10;
      const ra6_10 = avgRA6 / 10;

      // Nota final RA5 (mitjana ponderada: 60% geomètrica + 40% imatge)
      const ra5Final = ra5Geom10 * 0.6 + ra5Img10 * 0.4;

      // Nota global del mòdul (aplicant pesos de la configuració)
      const w = settings.gradingWeights;
      const notaGlobal =
        (avgRA5Geom / 10) * (w.geometricAccuracy + w.imageQuality / 2) +
        (avgRA5Img / 10) * (w.imageQuality / 2) +
        (avgRA6 / 10) * w.radioprotection +
        (studentSessions.reduce((sum, s) => sum + s.efficiency.protocolAdherence, 0) /
          studentSessions.length /
          10) *
          w.efficiency;

      // Qualificació final
      const qualificacio = notaGlobal >= settings.passingScore / 10 ? 'APTE' : 'NO APTE';

      // NIA: utilitza el real del SAGA si existeix, o genera un de simulat
      const realNIA = findNIA(studentName);
      const nia = realNIA || `${academicYear.replace('-', '')}${String(index + 1).padStart(4, '0')}`;

      // Observacions
      const observacions = generateObservations(studentSessions);

      rows.push([
        nia,
        studentName,
        `${moduleCode} - ${moduleTitle}`,
        formatNumber(ra5Geom10, decimal),
        formatNumber(ra5Img10, decimal),
        formatNumber(ra6_10, decimal),
        formatNumber(ra5Final, decimal),
        formatNumber(ra6_10, decimal),
        formatNumber(notaGlobal, decimal),
        qualificacio,
        String(studentSessions.length),
        new Date().toISOString().split('T')[0],
        observacions,
      ]);
    });

  // Convertir a CSV
  return rows.map((row) => row.map((cell) => escapeCSV(cell, separator)).join(separator)).join('\n');
}

/**
 * Genera un informe resum en format CSV per al professor
 */
export function generateSummaryCSV(options: ExportOptions): string {
  const { sessions, cohortName, academicYear, moduleCode, moduleTitle } = options;
  const separator = ';';

  const headers = [
    'CONCEPTE',
    'VALOR',
  ];

  const rows: string[][] = [headers];

  // Estadístiques generals
  const totalSessions = sessions.length;
  const uniqueStudents = new Set(sessions.map((s) => s.studentName.toLowerCase())).size;
  const passedCount = sessions.filter((s) => s.scoring.passed).length;
  const passRate = totalSessions > 0 ? (passedCount / totalSessions) * 100 : 0;
  const avgRA5 =
    sessions.length > 0
      ? sessions.reduce((sum, s) => sum + s.scoring.ra5Score, 0) / sessions.length
      : 0;
  const avgRA6 =
    sessions.length > 0
      ? sessions.reduce((sum, s) => sum + s.scoring.ra6Score, 0) / sessions.length
      : 0;

  // Errors més freqüents
  const errorCounts = {
    elongation: 0,
    foreshortening: 0,
    overlapping: 0,
    coneCut: 0,
    underexposure: 0,
    overexposure: 0,
  };
  sessions.forEach((s) => {
    if (s.errors.elongation) errorCounts.elongation++;
    if (s.errors.foreshortening) errorCounts.foreshortening++;
    if (s.errors.overlapping) errorCounts.overlapping++;
    if (s.errors.coneCut) errorCounts.coneCut++;
    if (s.errors.underexposure) errorCounts.underexposure++;
    if (s.errors.overexposure) errorCounts.overexposure++;
  });

  rows.push(
    ['Cohort', cohortName],
    ['Curs acadèmic', academicYear],
    ['Mòdul', `${moduleCode} - ${moduleTitle}`],
    ['Data exportació', new Date().toLocaleDateString('ca-ES')],
    ['---', '---'],
    ['Total alumnes', String(uniqueStudents)],
    ['Total sessions', String(totalSessions)],
    ['Mitjana RA5', `${avgRA5.toFixed(1)}%`],
    ['Mitjana RA6', `${avgRA6.toFixed(1)}%`],
    ['Taxa aprovats', `${passRate.toFixed(1)}%`],
    ['---', '---'],
    ['Errors: Elongació', String(errorCounts.elongation)],
    ['Errors: Escurçament', String(errorCounts.foreshortening)],
    ['Errors: Superposició', String(errorCounts.overlapping)],
    ['Errors: Tall de con', String(errorCounts.coneCut)],
    ['Errors: Subexposició', String(errorCounts.underexposure)],
    ['Errors: Sobreexposició', String(errorCounts.overexposure)]
  );

  return rows.map((row) => row.map((cell) => escapeCSV(cell, separator)).join(separator)).join('\n');
}

/**
 * Dispara la descàrega d'un fitxer CSV al navegador
 */
export function downloadCSV(csvContent: string, filename: string): void {
  const BOM = '\uFEFF'; // BOM UTF-8 per a Excel
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// === Helpers ===

function formatNumber(num: number, decimal: string): string {
  return num.toFixed(2).replace('.', decimal);
}

function escapeCSV(cell: string, separator: string): string {
  if (cell.includes(separator) || cell.includes('"') || cell.includes('\n')) {
    return `"${cell.replace(/"/g, '""')}"`;
  }
  return cell;
}

function generateObservations(sessions: StudentSession[]): string {
  const criticalErrors = sessions.filter((s) => s.radioprotection.criticalErrors > 0).length;
  if (criticalErrors > 0) {
    return `${criticalErrors} sessió(ns) amb errors crítics de radioprotecció`;
  }
  const avgScore =
    sessions.reduce((sum, s) => sum + s.scoring.overallScore, 0) / sessions.length;
  // Mateixos llindars que scoring.ts (90 / 75 / 50)
  switch (gradeFor(avgScore)) {
    case 'Excel·lent':
      return 'Excel·lent domini de la tècnica radiològica';
    case 'Notable':
      return 'Bon nivell. Practicar angulacions horitzontals';
    case 'Apte':
      return 'Apte. Recomanable reforçar tècnica de la bisectriu';
    case 'No Apte':
      return 'Cal reforç significatiu en tècniques radiogràfiques';
  }
}

/** Llindar oficial d'aprovat (50/100) compartit amb scoring.ts */
export const PASSING_THRESHOLD = PASS_SCORE;
