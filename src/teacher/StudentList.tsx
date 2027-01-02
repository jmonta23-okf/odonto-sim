/**
 * Llista d'alumnes amb les seves sessions i mètriques
 * Permet filtrar, cercar i veure el detall de cada alumne
 */
import React, { useState, useMemo } from 'react';
import { useTeacherStore } from './hooks/useTeacherStore';
import {
  Search,
  Filter,
  Award,
  AlertTriangle,
  Clock,
  Shield,
  Target,
  ChevronDown,
  ChevronUp,
  Trash2,
} from 'lucide-react';

export const StudentList: React.FC = () => {
  const getFilteredSessions = useTeacherStore((s) => s.getFilteredSessions);
  const deleteSession = useTeacherStore((s) => s.deleteSession);
  const students = useTeacherStore((s) => s.students);
  const matchSessionToStudent = useTeacherStore((s) => s.matchSessionToStudent);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGrade, setFilterGrade] = useState<string>('all');
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'ra5' | 'ra6' | 'date'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sessions = getFilteredSessions();

  // Agrupar sessions per alumne
  const studentMap = useMemo(() => {
    const map = new Map<string, typeof sessions>();
    sessions.forEach((s) => {
      const key = s.studentName.toLowerCase();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    });
    return map;
  }, [sessions]);

  // Estadístiques per alumne
  const studentsWithStats = useMemo(() => {
    const result = Array.from(studentMap.entries()).map(([key, studentSessions]) => {
      const first = studentSessions[0];
      const avgRA5 =
        studentSessions.reduce((sum, s) => sum + s.scoring.ra5Score, 0) / studentSessions.length;
      const avgRA6 =
        studentSessions.reduce((sum, s) => sum + s.scoring.ra6Score, 0) / studentSessions.length;
      const passedSessions = studentSessions.filter((s) => s.scoring.passed).length;
      const bestGrade = getBestGrade(studentSessions);
      const lastDate = studentSessions.sort(
        (a, b) => new Date(b.exportDate).getTime() - new Date(a.exportDate).getTime()
      )[0].exportDate;

      // Intentar vincular amb alumne del SAGA
      const matchedStudent = matchSessionToStudent(first);

      return {
        key,
        name: first.studentName,
        sessionCount: studentSessions.length,
        avgRA5,
        avgRA6,
        passedSessions,
        passRate: (passedSessions / studentSessions.length) * 100,
        bestGrade,
        lastDate,
        sessions: studentSessions,
        // Dades del SAGA (si s'ha trobat match)
        sagaNIA: matchedStudent?.nia || null,
        sagaDocument: matchedStudent?.documentId || null,
        sagaLinked: !!matchedStudent,
      };
    });

    // Filtrar
    let filtered = result;
    if (searchTerm) {
      filtered = filtered.filter((s) =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (filterGrade !== 'all') {
      filtered = filtered.filter((s) => s.bestGrade === filterGrade);
    }

    // Ordenar
    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortBy === 'ra5') cmp = a.avgRA5 - b.avgRA5;
      else if (sortBy === 'ra6') cmp = a.avgRA6 - b.avgRA6;
      else if (sortBy === 'date') cmp = new Date(a.lastDate).getTime() - new Date(b.lastDate).getTime();
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return filtered;
  }, [studentMap, searchTerm, filterGrade, sortBy, sortDir, matchSessionToStudent]);

  const toggleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ field }: { field: typeof sortBy }) => {
    if (sortBy !== field) return null;
    return sortDir === 'asc' ? (
      <ChevronUp className="w-3 h-3 inline ml-1" />
    ) : (
      <ChevronDown className="w-3 h-3 inline ml-1" />
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Sessions d'alumnes</h1>
        <p className="text-slate-600">
          Historial de sessions amb les mètriques RA5/RA6. Els alumnes importats del SAGA es vinculen automàticament per nom.
        </p>
        {students.length > 0 && (
          <p className="text-sm text-slate-500 mt-1">
            📋 {students.length} alumnes del SAGA registrats al sistema
          </p>
        )}
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            placeholder="Cercar alumne..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          />
        </div>
        <div className="relative">
          <Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
          <select
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value)}
            className="pl-10 pr-8 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm appearance-none bg-white"
          >
            <option value="all">Totes les notes</option>
            <option value="Excel·lent">Excel·lent</option>
            <option value="Notable">Notable</option>
            <option value="Apte">Apte</option>
            <option value="No Apte">No Apte</option>
          </select>
        </div>
        <div className="text-sm text-slate-600 flex items-center">
          <strong>{studentsWithStats.length}</strong>&nbsp;alumne(s)
        </div>
      </div>

      {/* Taula d'alumnes */}
      {studentsWithStats.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Filter className="w-8 h-8 text-slate-400" />
          </div>
          <p className="text-slate-600 font-medium">No s'han trobat alumnes</p>
          <p className="text-sm text-slate-500 mt-1">
            {sessions.length === 0
              ? 'Importa alguns JSONs per començar'
              : 'Prova amb uns altres filtres'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th
                  onClick={() => toggleSort('name')}
                  className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-6 py-3 cursor-pointer hover:bg-slate-100"
                >
                  Alumne <SortIcon field="name" />
                </th>
                <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3">
                  NIA (SAGA)
                </th>
                <th
                  onClick={() => toggleSort('ra5')}
                  className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3 cursor-pointer hover:bg-slate-100"
                >
                  RA5 <SortIcon field="ra5" />
                </th>
                <th
                  onClick={() => toggleSort('ra6')}
                  className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3 cursor-pointer hover:bg-slate-100"
                >
                  RA6 <SortIcon field="ra6" />
                </th>
                <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3">
                  Nota
                </th>
                <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3">
                  Sessions
                </th>
                <th
                  onClick={() => toggleSort('date')}
                  className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3 cursor-pointer hover:bg-slate-100"
                >
                  Última <SortIcon field="date" />
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studentsWithStats.map((student) => (
                <React.Fragment key={student.key}>
                  <tr className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-slate-800">{student.name}</div>
                          <div className="text-xs text-slate-500">
                            {student.passRate.toFixed(0)}% aprovats
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {student.sagaLinked ? (
                        <div>
                          <div className="font-mono text-xs text-slate-700">{student.sagaNIA}</div>
                          {student.sagaDocument && (
                            <div className="text-xs text-slate-400" title="Document ofuscat (mai es desa el DNI/NIE complet)">
                              {student.sagaDocument}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">No vinculat</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <ScoreBadge score={student.avgRA5} icon={<Target className="w-3 h-3" />} />
                    </td>
                    <td className="px-4 py-4">
                      <ScoreBadge score={student.avgRA6} icon={<Shield className="w-3 h-3" />} />
                    </td>
                    <td className="px-4 py-4">
                      <GradeBadge grade={student.bestGrade} />
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm font-medium text-slate-700">
                        {student.sessionCount}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-600">
                      {new Date(student.lastDate).toLocaleDateString('ca-ES')}
                    </td>
                    <td className="px-4 py-4">
                      <button
                        onClick={() =>
                          setExpandedStudent(expandedStudent === student.key ? null : student.key)
                        }
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        {expandedStudent === student.key ? 'Amagar' : 'Detall'}
                      </button>
                    </td>
                  </tr>

                  {/* Detall expandit */}
                  {expandedStudent === student.key && (
                    <tr>
                      <td colSpan={8} className="bg-slate-50 px-6 py-4">
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold text-slate-700 mb-3">
                            Historial de sessions
                          </h4>
                          {student.sessions
                            .sort(
                              (a, b) =>
                                new Date(b.exportDate).getTime() - new Date(a.exportDate).getTime()
                            )
                            .map((session) => (
                              <div
                                key={session.id}
                                className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="text-2xl">
                                    {session.scenarioLevel === 'Bronze' && '🥉'}
                                    {session.scenarioLevel === 'Plata' && '🥈'}
                                    {session.scenarioLevel === 'Or' && '🥇'}
                                  </div>
                                  <div>
                                    <div className="text-sm font-medium text-slate-800">
                                      {session.scenarioTitle}
                                    </div>
                                    <div className="text-xs text-slate-500 flex items-center gap-3 mt-0.5">
                                      <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {formatTime(session.efficiency.timeToComplete)}
                                      </span>
                                      <span>
                                        {new Date(session.exportDate).toLocaleString('ca-ES')}
                                      </span>
                                      <GradeBadge grade={session.scoring.grade} small />
                                    </div>
                                    {session.reflection && (
                                      <details className="mt-1 text-xs text-slate-600">
                                        <summary className="cursor-pointer text-blue-700 hover:underline">
                                          Reflexió de l'alumne
                                        </summary>
                                        <p className="mt-1 whitespace-pre-wrap italic">{session.reflection}</p>
                                      </details>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="text-xs text-slate-600">
                                    <div>RA5: {session.scoring.ra5Score.toFixed(0)}%</div>
                                    <div>RA6: {session.scoring.ra6Score.toFixed(0)}%</div>
                                  </div>
                                  <button
                                    onClick={() => deleteSession(session.id)}
                                    className="text-red-400 hover:text-red-600 p-1"
                                    title="Eliminar sessió"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// === Subcomponents ===

const ScoreBadge: React.FC<{ score: number; icon: React.ReactNode }> = ({ score, icon }) => {
  const color =
    score >= 70
      ? 'bg-emerald-100 text-emerald-700'
      : score >= 50
      ? 'bg-amber-100 text-amber-700'
      : 'bg-red-100 text-red-700';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium ${color}`}
    >
      {icon}
      {score.toFixed(0)}%
    </span>
  );
};

const GradeBadge: React.FC<{ grade: string; small?: boolean }> = ({ grade, small }) => {
  const colors: Record<string, string> = {
    'Excel·lent': 'bg-emerald-100 text-emerald-700 border-emerald-300',
    Notable: 'bg-blue-100 text-blue-700 border-blue-300',
    Apte: 'bg-amber-100 text-amber-700 border-amber-300',
    'No Apte': 'bg-red-100 text-red-700 border-red-300',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 ${small ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-1 text-sm'} rounded-md font-medium border ${colors[grade] || 'bg-slate-100 text-slate-700 border-slate-300'}`}
    >
      {grade === 'Excel·lent' && <Award className="w-3 h-3" />}
      {grade === 'No Apte' && <AlertTriangle className="w-3 h-3" />}
      {grade}
    </span>
  );
};

function getBestGrade(sessions: any[]): string {
  const order = ['Excel·lent', 'Notable', 'Apte', 'No Apte'];
  for (const grade of order) {
    if (sessions.some((s) => s.scoring.grade === grade)) return grade;
  }
  return 'No Apte';
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
