/**
 * PanicRgpdButton.tsx
 * Botó «Pànic RGPD · Esborrar totes les dades locals».
 *
 * Confirmació en 2 passos amb diàleg accessible (Escape per cancel·lar):
 *   1) Explicació de tot el que s'esborrarà
 *   2) Cal escriure «ESBORRAR» per executar-ho
 *
 * Després de la neteja es reinicia l'estat Zustand i es recarrega a «/».
 * No s'usa mai window.confirm().
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert, Trash2, X } from 'lucide-react';
import { executePanicRgpd, APP_INDEXEDDB_NAMES } from '@/shared/utils/panicRgpd';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { useTeacherStore } from '@/teacher/hooks/useTeacherStore';

interface PanicRgpdButtonProps {
  /** Tema del fons on es col·loca el botó */
  theme?: 'dark' | 'light';
  className?: string;
}

const PARAULA_CONFIRMACIO = 'ESBORRAR';

export const PanicRgpdButton: React.FC<PanicRgpdButtonProps> = ({ theme = 'dark', className = '' }) => {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        setStep(0);
        setConfirmText('');
        setError(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, busy]);

  useEffect(() => {
    if (step === 2) inputRef.current?.focus();
  }, [step]);

  const tancar = () => {
    if (busy) return;
    setStep(0);
    setConfirmText('');
    setError(null);
  };

  const potConfirmar = confirmText.trim().toUpperCase() === PARAULA_CONFIRMACIO && !busy;

  const executar = async () => {
    if (!potConfirmar) return;
    setBusy(true);
    setError(null);
    try {
      await executePanicRgpd();
      // Reiniciar l'estat en memòria de les stores (alumne + docent)
      try {
        useSimulationStore.getState().resetSimulation();
      } catch {
        // sense estat inicialitzat: res a reiniciar
      }
      try {
        useTeacherStore.getState().logout();
      } catch {
        // sense estat docent: res a reiniciar
      }
      window.location.assign('/');
    } catch {
      setError("No s'ha pogut completar la neteja. Tanca les altres pestanyes de l'aplicació i torna-ho a provar.");
      setBusy(false);
    }
  };

  const buttonClasses =
    theme === 'dark'
      ? 'border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20'
      : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100';

  return (
    <>
      <button
        type="button"
        onClick={() => setStep(1)}
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${buttonClasses} ${className}`}
      >
        <ShieldAlert className="w-3.5 h-3.5" />
        Pànic RGPD · Esborrar totes les dades locals
      </button>

      {step > 0 && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="panic-rgpd-title"
          aria-describedby="panic-rgpd-desc"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white text-slate-800 shadow-2xl border border-red-200 overflow-hidden">
            <div className="flex items-start justify-between gap-4 px-6 py-4 bg-red-50 border-b border-red-200">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                <h2 id="panic-rgpd-title" className="font-bold text-red-900">
                  Pànic RGPD · Esborrar totes les dades locals
                </h2>
              </div>
              <button
                type="button"
                onClick={tancar}
                disabled={busy}
                aria-label="Tancar el diàleg"
                className="p-1 rounded hover:bg-red-100 disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4 text-sm">
              {step === 1 && (
                <>
                  <p id="panic-rgpd-desc" className="text-slate-700">
                    Aquesta acció esborrarà <strong>de manera irreversible</strong> totes les dades
                    guardades en aquest navegador:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-slate-700">
                    <li>Les bases de dades IndexedDB: {APP_INDEXEDDB_NAMES.map(n => <code key={n} className="mx-1 px-1 rounded bg-slate-100">{n}</code>)}</li>
                    <li>El <strong>localStorage</strong> (nom de l'alumne, exports desats…)</li>
                    <li>El <strong>sessionStorage</strong> (inclosa la sessió docent)</li>
                    <li>La <strong>memòria cau del navegador</strong> (Cache Storage / PWA)</li>
                  </ul>
                  <p className="text-xs text-slate-500">
                    No s'esborra res del servidor (aquí no n'hi ha cap): tot és local al navegador.
                    Després de la neteja es recarregarà la pàgina d'inici.
                  </p>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={tancar}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      Cancel·lar
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
                    >
                      Continuar
                    </button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <p className="text-slate-700">
                    Confirmació final: escriu <strong>{PARAULA_CONFIRMACIO}</strong> per esborrar
                    totes les dades locals d'aquest navegador.
                  </p>
                  <label className="block text-xs font-medium text-slate-600" htmlFor="panic-rgpd-input">
                    Escriu {PARAULA_CONFIRMACIO} per confirmar
                  </label>
                  <input
                    id="panic-rgpd-input"
                    ref={inputRef}
                    type="text"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    disabled={busy}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={PARAULA_CONFIRMACIO}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 focus:border-transparent font-mono uppercase"
                  />
                  {error && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2">{error}</p>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        setConfirmText('');
                      }}
                      disabled={busy}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Enrere
                    </button>
                    <button
                      type="button"
                      onClick={executar}
                      disabled={!potConfirmar}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                        potConfirmar
                          ? 'bg-red-600 text-white hover:bg-red-700'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                      {busy ? 'Esborrant…' : 'Esborrar tot ara'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PanicRgpdButton;
