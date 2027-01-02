/**
 * Modal de Registre d'Alumne (codi o àlies)
 * 
 * Apareix a la primera visita (o si no hi ha cap codi guardat) i demana
 * a l'estudiant un CODI O ÀLIES (mai el nom complet ni el DNI) abans de poder
 * iniciar qualsevol missió. El nom es guarda a:
 *   1. L'estat global (Zustand) - per a la sessió actual
 *   2. localStorage - per persistir entre sessions del mateix dia
 * 
 * El codi s'utilitza per:
 *   - Personalitzar la benvinguda al Dashboard
 *   - Identificar l'alumne als exports JSON (Taulell Docent), pseudonimitzats
 *     per defecte (codi/àlies, mai nom ni DNI)
 *   - Generar el studentId normalitzat (sanititzat)
 */
import React, { useState, useEffect, useRef } from 'react';
import { User, GraduationCap, Info } from 'lucide-react';
import { validateStudentCode, STUDENT_CODE_ERROR_TEXT } from '@/shared/utils/studentCode';

interface StudentRegistrationModalProps {
  isOpen: boolean;
  onSubmit: (name: string) => void;
}

export const StudentRegistrationModal: React.FC<StudentRegistrationModalProps> = ({
  isOpen,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Focus automàtic quan s'obre el modal
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);
  
  if (!isOpen) return null;
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const trimmed = name.trim();
    const codeError = validateStudentCode(trimmed);
    if (codeError) {
      setError(STUDENT_CODE_ERROR_TEXT[codeError]);
      return;
    }

    setError('');
    onSubmit(trimmed);
  };
  
  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-title"
    >
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-md w-full p-8 relative overflow-hidden">
        {/* Efecte decoratiu */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-clinical-blue/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        
        <div className="relative z-10">
          {/* Icona */}
          <div className="w-16 h-16 bg-gradient-to-br from-clinical-blue to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-clinical-blue/30">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          
          {/* Títol */}
          <h2 
            id="registration-title"
            className="text-2xl font-bold text-white text-center mb-2"
          >
            Benvingut/da al Simulador
          </h2>
          <p className="text-sm text-slate-300 text-center mb-6">
            Identifica't amb el teu codi d'alumne per començar la sessió d'avui
          </p>
          
          {/* Formulari */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label 
                htmlFor="student-name" 
                className="block text-xs font-medium text-slate-300 mb-2 uppercase tracking-wide"
              >
                Codi o àlies d'alumne (no escriguis nom i cognoms ni DNI)
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
                <input
                  ref={inputRef}
                  id="student-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                  placeholder="HBD01, HBD02…"
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby={error ? "name-error" : undefined}
                  aria-invalid={error ? "true" : "false"}
                  className={`w-full pl-10 pr-4 py-3 bg-slate-900 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-colors ${
                    error 
                      ? 'border-red-500 focus:ring-red-500/30' 
                      : 'border-slate-700 focus:border-clinical-blue focus:ring-clinical-blue/30'
                  }`}
                />
              </div>
              {error && (
                <p
                  id="name-error"
                  role="alert"
                  className="mt-2 text-xs text-red-300 flex items-center gap-1"
                >
                  <Info className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
                  {error}
                </p>
              )}
            </div>
            
            {/* Nota informativa */}
            <div className="bg-clinical-blue/10 border border-clinical-blue/30 rounded-lg p-3">
              <p className="text-xs text-slate-300">
                <strong className="text-clinical-blue">🔒 Protecció de dades (RGPD)</strong>
                <br />
                Fes servir només el codi que t'ha donat el teu docent: no hi escriguis el nom
                complet, el DNI ni cap dada personal. Les teves mètriques (RA5, RA6) s'exportaran
                en JSON pseudonimitzat (codi o àlies, mai el teu nom) al final de cada sessió
                perquè el teu docent pugui avaluar el teu progrés des del Taulell de Comandament.
              </p>
            </div>
            
            {/* Botó submit */}
            <button
              type="submit"
              className="w-full py-3 px-4 bg-gradient-to-r from-clinical-blue to-blue-600 hover:from-blue-500 hover:to-blue-500 text-white font-semibold rounded-lg shadow-lg shadow-clinical-blue/30 transition-all"
            >
              Iniciar Sessió
            </button>
          </form>
          
          {/* Peu */}
          <p className="text-xs text-slate-400 text-center mt-6">
            CFGS Higiene Bucodental · Mòdul 0732 · ODONTO-SIM v1.0
          </p>
        </div>
      </div>
    </div>
  );
};
