/**
 * Pantalla de Login del Taulell Docent
 * Accés amb PIN d'equip + selector de rol (docent / admin / higiene).
 *
 * ATENCIÓ: aquest és un «bloqueig pedagògic d'UX» que s'executa al navegador
 * (client-side). NO és seguretat criptogràfica de servidor: el PIN es llegeix
 * de VITE_TEACHER_PIN i viatja dins del bundle. Serveix per evitar accessos
 * accidentals de l'alumnat al Taulell Docent en ordinadors d'aula compartits.
 */
import React, { useState } from 'react';
import { Lock, Shield, FileJson, BarChart3, AlertCircle, KeyRound, UserCog } from 'lucide-react';
import { useTeacherStore } from './hooks/useTeacherStore';
import { DefaultPinWarning } from './components/DefaultPinWarning';
import type { TeacherRole } from './types';

const ROLS: { value: TeacherRole; label: string }[] = [
  { value: 'docent', label: 'Docent' },
  { value: 'admin', label: 'Administració' },
  { value: 'higiene', label: 'Higiene Bucodental' },
];

export const TeacherLogin: React.FC = () => {
  const [role, setRole] = useState<TeacherRole>('docent');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const login = useTeacherStore((s) => s.login);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Simular delay de xarxa (feedback visual)
    setTimeout(() => {
      const success = login(role, pin);
      if (!success) {
        setError('PIN incorrecte. Revisa el codi d\'accés docent del teu centre.');
        setPin('');
      }
      setIsLoading(false);
    }, 300);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-5xl grid md:grid-cols-2 gap-8 items-center">
        {/* Columna esquerra: Informació */}
        <div className="text-white space-y-6 hidden md:block">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-2xl">
              <Shield className="w-9 h-9" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">ODONTO-SIM v1.0</h1>
              <p className="text-blue-300 text-sm">Taulell de Comandament Docent</p>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-slate-300 text-lg leading-relaxed">
              Benvingut/da al panell de gestió docent. Des d'aquí podràs recollir les mètriques
              dels teus alumnes, analitzar el progrés de la cohort i exportar les notes al SAGA.
            </p>

            <div className="grid grid-cols-1 gap-3 pt-4">
              <Feature
                icon={<FileJson className="w-5 h-5" />}
                title="Importació de JSONs"
                description="Recull automàticament les mètriques RA5 i RA6 exportades pels alumnes"
              />
              <Feature
                icon={<BarChart3 className="w-5 h-5" />}
                title="Analítica de Cohort"
                description="Detecta errors freqüents i genera recomanacions personalitzades"
              />
              <Feature
                icon={<Shield className="w-5 h-5" />}
                title="Exportació SAGA/Esfera"
                description="CSV compatible amb el Departament d'Educació de Catalunya"
              />
            </div>

            <div className="bg-blue-950/40 border border-blue-800/50 rounded-lg p-4 mt-6">
              <p className="text-xs text-blue-300">
                <strong>Mòdul Professional 0732</strong> · Exploració de la cavitat oral<br />
                CFGS Higiene Bucodental · RD 769/2014
              </p>
            </div>
          </div>
        </div>

        {/* Columna dreta: Formulari de Login */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md mx-auto">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Lock className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Accés Docent</h2>
            <p className="text-slate-600 text-sm mt-1">
              Introdueix el rol i el PIN d'accés docent del centre
            </p>
          </div>

          <DefaultPinWarning theme="light" className="mb-5" />

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="teacher-role" className="block text-sm font-medium text-slate-700 mb-2">
                Rol
              </label>
              <div className="relative">
                <UserCog className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" aria-hidden="true" />
                <select
                  id="teacher-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as TeacherRole)}
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
                >
                  {ROLS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="teacher-pin" className="block text-sm font-medium text-slate-700 mb-2">
                PIN d'accés docent
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" aria-hidden="true" />
                <input
                  id="teacher-pin"
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="••••"
                  required
                  autoComplete="off"
                />
              </div>
              <p className="text-xs text-slate-600 mt-1">
                El facilita el centre (variable d'entorn <code className="bg-slate-100 px-1 rounded">VITE_TEACHER_PIN</code>).
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2" role="alert">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-3 rounded-lg font-medium hover:from-blue-700 hover:to-cyan-700 transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Verificant…' : 'Accedir al Taulell'}
            </button>
          </form>

          <p className="mt-6 pt-4 border-t border-slate-200 text-xs leading-relaxed text-slate-600">
            🔒 Aquest accés és un <strong>bloqueig pedagògic d'UX</strong> al navegador
            (costat client), pensat per evitar accessos accidentals de l'alumnat en ordinadors
            d'aula compartida. <strong>No és seguretat criptogràfica de servidor</strong>: no
            hi desis dades sensibles. La sessió es tanca en tancar la pestanya.
          </p>
        </div>
      </div>
    </div>
  );
};

const Feature: React.FC<{ icon: React.ReactNode; title: string; description: string }> = ({
  icon,
  title,
  description,
}) => (
  <div className="flex gap-3 bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-3">
    <div className="flex-shrink-0 w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center text-blue-300">
      {icon}
    </div>
    <div>
      <h3 className="font-medium text-white text-sm">{title}</h3>
      <p className="text-xs text-slate-400 mt-0.5">{description}</p>
    </div>
  </div>
);
