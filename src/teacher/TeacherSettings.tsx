/**
 * Configuració del taulell docent
 * Permet ajustar pesos de qualificació, contrasenyes i cohorts
 */
import React, { useState } from 'react';
import { useTeacherStore } from './hooks/useTeacherStore';
import { PanicRgpdButton } from '@/shared/components/PanicRgpdButton';
import {
  Settings as SettingsIcon,
  Save,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Users,
  Scale,
  Shield,
} from 'lucide-react';

export const TeacherSettings: React.FC = () => {
  const settings = useTeacherStore((s) => s.settings);
  const updateSettings = useTeacherStore((s) => s.updateSettings);
  const cohorts = useTeacherStore((s) => s.cohorts);
  const addCohort = useTeacherStore((s) => s.addCohort);
  const deleteCohort = useTeacherStore((s) => s.deleteCohort);

  const [localWeights, setLocalWeights] = useState(settings.gradingWeights);
  const [passingScore, setPassingScore] = useState(settings.passingScore);
  const [saved, setSaved] = useState(false);
  const [newCohort, setNewCohort] = useState({ name: '', academicYear: '2025-2026' });

  const handleSave = async () => {
    await updateSettings({
      gradingWeights: localWeights,
      passingScore,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleAddCohort = async () => {
    if (!newCohort.name.trim()) return;
    await addCohort({
      name: newCohort.name,
      academicYear: newCohort.academicYear,
      studentCount: 0,
      moduleCode: '0732',
    });
    setNewCohort({ name: '', academicYear: '2025-2026' });
  };

  const weightsTotal =
    localWeights.radioprotection +
    localWeights.geometricAccuracy +
    localWeights.imageQuality +
    localWeights.efficiency;

  const isWeightsValid = Math.abs(weightsTotal - 1) < 0.01;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Configuració</h1>
        <p className="text-slate-600">
          Personalitza el comportament del taulell docent i els criteris d'avaluació.
        </p>
      </div>

      {/* Secció 1: Pesos de qualificació */}
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Scale className="w-5 h-5 text-blue-600" />
          <h2 className="text-xl font-bold text-slate-800">Pesos de qualificació (RA5/RA6)</h2>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Defineix el pes relatiu de cada criteri en la nota final del mòdul. Els valors han de
          sumar 100%.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <WeightSlider
            label="Radioprotecció (RA6)"
            description="Ús d'armilla, collar tiroidal, zona segura"
            value={localWeights.radioprotection}
            onChange={(v) => setLocalWeights({ ...localWeights, radioprotection: v })}
            color="amber"
            icon={<Shield className="w-4 h-4" />}
          />
          <WeightSlider
            label="Precisió geomètrica (RA5)"
            description="Angulació vertical, horitzontal i centrat"
            value={localWeights.geometricAccuracy}
            onChange={(v) => setLocalWeights({ ...localWeights, geometricAccuracy: v })}
            color="emerald"
            icon={<SettingsIcon className="w-4 h-4" />}
          />
          <WeightSlider
            label="Qualitat d'imatge (RA5/RA6)"
            description="Visibilitat d'àpexs, contrast, diagnòstic"
            value={localWeights.imageQuality}
            onChange={(v) => setLocalWeights({ ...localWeights, imageQuality: v })}
            color="blue"
            icon={<SettingsIcon className="w-4 h-4" />}
          />
          <WeightSlider
            label="Eficiència operativa"
            description="Temps, intents, adherència al protocol"
            value={localWeights.efficiency}
            onChange={(v) => setLocalWeights({ ...localWeights, efficiency: v })}
            color="purple"
            icon={<SettingsIcon className="w-4 h-4" />}
          />
        </div>

        <div
          className={`mt-6 p-3 rounded-lg flex items-center gap-2 text-sm ${
            isWeightsValid
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              : 'bg-amber-50 border border-amber-200 text-amber-700'
          }`}
        >
          {isWeightsValid ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Total: 100% ✓
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4" />
              Total: {(weightsTotal * 100).toFixed(0)}% (ha de ser 100%)
            </>
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-slate-200">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Puntuació mínima per aprovar (%)
          </label>
          <input
            type="number"
            min={0}
            max={100}
            value={passingScore}
            onChange={(e) => setPassingScore(Number(e.target.value))}
            className="w-32 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </section>

      {/* Secció 2: Gestió de cohorts */}
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-emerald-600" />
          <h2 className="text-xl font-bold text-slate-800">Gestió de cohorts</h2>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Una cohort és un grup d'alumnes que cursen junts el mòdul.
        </p>

        <div className="space-y-2 mb-6">
          {cohorts.map((cohort) => (
            <div
              key={cohort.id}
              className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
            >
              <div>
                <div className="font-medium text-slate-800">{cohort.name}</div>
                <div className="text-xs text-slate-500">
                  Curs {cohort.academicYear} · Creat{' '}
                  {new Date(cohort.createdAt).toLocaleDateString('ca-ES')}
                </div>
              </div>
              <button
                onClick={() => {
                  if (confirm(`Segur que vols eliminar la cohort "${cohort.name}"? S'eliminaran també totes les seves sessions.`)) {
                    deleteCohort(cohort.id);
                  }
                }}
                className="text-red-500 hover:text-red-700 p-2"
                disabled={cohorts.length === 1}
                title={cohorts.length === 1 ? 'Ha de quedar almenys una cohort' : 'Eliminar'}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-slate-200">
          <h3 className="font-medium text-slate-800 mb-3">Afegir nova cohort</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Nom de la cohort (ex: Grup A 2026-2027)"
              value={newCohort.name}
              onChange={(e) => setNewCohort({ ...newCohort, name: e.target.value })}
              className="md:col-span-2 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <input
              type="text"
              placeholder="Curs acadèmic"
              value={newCohort.academicYear}
              onChange={(e) => setNewCohort({ ...newCohort, academicYear: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={handleAddCohort}
              disabled={!newCohort.name.trim()}
              className="md:col-span-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition"
            >
              <Plus className="w-4 h-4" />
              Afegir cohort
            </button>
          </div>
        </div>
      </section>

      {/* Secció: privadesa i esborrat de dades locals */}
      <section className="bg-white rounded-xl shadow-sm border border-red-200 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="w-5 h-5 text-red-600" />
          <h2 className="text-xl font-bold text-slate-800">Privadesa i dades locals</h2>
        </div>
        <p className="text-sm text-slate-600 mb-4">
          Esborra de cop totes les dades guardades en aquest navegador: alumnes importats del SAGA,
          sessions, cohorts, configuració i dades de l'alumne. Útil en acabar una sessió amb un
          ordinador compartit d'aula. Demana confirmació en dos passos.
        </p>
        <PanicRgpdButton theme="light" />
      </section>

      {/* Botó de guardar */}
      <div className="flex items-center justify-end gap-3 sticky bottom-4 bg-white p-4 rounded-xl shadow-lg border border-slate-200">
        {saved && (
          <span className="text-sm text-emerald-600 flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" />
            Canvis guardats
          </span>
        )}
        <button
          onClick={handleSave}
          disabled={!isWeightsValid}
          className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition shadow-lg"
        >
          <Save className="w-4 h-4" />
          Guardar configuració
        </button>
      </div>
    </div>
  );
};

const WeightSlider: React.FC<{
  label: string;
  description: string;
  value: number;
  onChange: (v: number) => void;
  color: 'blue' | 'emerald' | 'amber' | 'purple';
  icon: React.ReactNode;
}> = ({ label, description, value, onChange, color, icon }) => {
  const colors = {
    blue: 'text-blue-600',
    emerald: 'text-emerald-600',
    amber: 'text-amber-600',
    purple: 'text-purple-600',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className={`text-sm font-medium ${colors[color]} flex items-center gap-1`}>
          {icon}
          {label}
        </label>
        <span className="text-sm font-bold text-slate-800">{(value * 100).toFixed(0)}%</span>
      </div>
      <p className="text-xs text-slate-500 mb-2">{description}</p>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
      />
    </div>
  );
};
