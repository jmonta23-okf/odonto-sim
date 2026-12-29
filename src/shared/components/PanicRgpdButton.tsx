/**
 * PanicRgpdButton.tsx
 * Botó «Pànic RGPD» amb dues variants:
 *   - `variant="student"` (Dashboard, equips compartits): esborra només les
 *     dades de l'alumne actiu (executeStudentPanic). No toca el Taulell Docent,
 *     ni les dades d'altres alumnes, ni la còpia offline de l'app.
 *   - `variant="global"` (Taulell Docent, protegit pel PIN): esborra totes les
 *     dades locals (executePanicRgpd), inclosa la BD docent.
 *
 * En tots dos casos es preserva la caché app-shell del Service Worker
 * (`odonto-sim-*`), de manera que l'app continua funcionant offline.
 *
 * Confirmació en 2 passos amb diàleg accessible: focus trap (Tab / Shift+Tab),
 * Escape per cancel·lar, retorn del focus al botó d'obertura i autofocus al
 * camp de confirmació «ESBORRAR» al pas 2. No s'usa mai window.confirm().
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldAlert, Trash2, X } from 'lucide-react';
import {
  executePanicRgpd,
  executeStudentPanic,
  APP_INDEXEDDB_NAMES,
} from '@/shared/utils/panicRgpd';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { useTeacherStore } from '@/teacher/hooks/useTeacherStore';

interface PanicRgpdButtonProps {
  /** Tema del fons on es col·loca el botó */
  theme?: 'dark' | 'light';
  /** Àmbit de la neteja: només l'alumne actiu o totes les dades locals */
  variant?: 'global' | 'student';
  /** Codi/àlies de l'alumne actiu (només per a la variant 'student') */
  studentId?: string;
  className?: string;
}

const PARAULA_CONFIRMACIO = 'ESBORRAR';
const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

export const PanicRgpdButton: React.FC<PanicRgpdButtonProps> = ({
  theme = 'dark',
  variant = 'global',
  studentId = '',
  className = '',
}) => {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const isStudent = variant === 'student';

  const tancar = useCallback(() => {
    if (busy) return;
    setStep(0);
    setConfirmText('');
    setError(null);
    // Retorn del focus al botó d'obertura
    openButtonRef.current?.focus();
  }, [busy]);

  // Focus trap + Escape dins del diàleg
  useEffect(() => {
    if (step === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault();
        tancar();
        return;
      }
      if (e.key !== 'Tab') return;
      const container = dialogRef.current;
      if (!container) return;
      const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => !el.hasAttribute('disabled') && el.getClientRects().length > 0
      );
      if (nodes.length === 0) {
        e.preventDefault();
        container.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const inside = Boolean(active && container.contains(active));

      if (e.shiftKey) {
        // Shift+Tab des del primer element (o des del contenidor) → últim
        if (!inside || active === first || active === container) {
          e.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        // Tab des de l'últim element (o des del contenidor) → primer
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [step, busy, tancar]);

  useEffect(() => {
    if (step === 1) dialogRef.current?.focus();
    if (step === 2) inputRef.current?.focus();
  }, [step]);

  const potConfirmar = confirmText.trim().toUpperCase() === PARAULA_CONFIRMACIO && !busy;

  const executar = async () => {
    if (!potConfirmar) return;
    setBusy(true);
    setError(null);
    try {
      if (isStudent) {
        const report = await executeStudentPanic(studentId);
        if (report.errors.length > 0) {
          throw new Error(report.errors.join(' · '));
        }
      } else {
        const result = await executePanicRgpd();
        if (result.errors.length > 0) {
          throw new Error(result.errors.join(' · '));
        }
      }
      try {
        useSimulationStore.getState().resetSimulation();
      } catch {
        // sense estat inicialitzat: res a reiniciar
      }
      try {
        if (!isStudent) useTeacherStore.getState().logout();
      } catch {
        // sense estat docent: res a reiniciar
      }
      window.location.assign('/');
    } catch {
      setError(
        "No s'ha pogut completar la neteja. Tanca les altres pestanyes de l'aplicació i torna-ho a provar."
      );
      setBusy(false);
    }
  };

  const buttonClasses =
    theme === 'dark'
      ? 'border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20'
      : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100';

  const titol = isStudent
    ? "Pànic RGPD · Esborrar les dades d'aquest alumne"
    : 'Pànic RGPD · Esborrar totes les dades locals';

  return (
    <>
      <button
        ref={openButtonRef}
        type="button"
        onClick={() => setStep(1)}
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 ${buttonClasses} ${className}`}
      >
        <ShieldAlert className="w-3.5 h-3.5" />
        {isStudent ? "Pànic RGPD · Esborrar les dades d'aquest alumne" : 'Pànic RGPD · Esborrar totes les dades locals'}
      </button>

      {step > 0 && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="panic-rgpd-title"
          aria-describedby="panic-rgpd-desc"
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="w-full max-w-lg rounded-2xl bg-white text-slate-800 shadow-2xl border border-red-200 overflow-hidden focus:outline-none"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 bg-red-50 border-b border-red-200">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                <h2 id="panic-rgpd-title" className="font-bold text-red-900">
                  {titol}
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
                    {isStudent ? (
                      <>
                        Aquesta acció esborrarà <strong>de manera irreversible</strong> les dades
                        d&apos;aquest alumne guardades en aquest navegador:
                      </>
                    ) : (
                      <>
                        Aquesta acció esborrarà <strong>de manera irreversible</strong> totes les
                        dades guardades en aquest navegador:
                      </>
                    )}
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-slate-700">
                    {isStudent ? (
                      <>
                        <li>
                          Les seves sessions i el seu progrés a la base local
                          {studentId ? (
                            <>
                              {' '}
                              (només files de <code className="mx-1 px-1 rounded bg-slate-100">{studentId}</code>)
                            </>
                          ) : (
                            ' (ara mateix no hi ha cap alumne actiu)'
                          )}
                        </li>
                        <li>
                          El seu <strong>codi d&apos;alumne</strong> desat i les seves{' '}
                          <strong>exportacions locals</strong>
                        </li>
                        <li>
                          <strong>No s&apos;esborra</strong>: el Taulell Docent, les dades d&apos;altres
                          alumnes ni la còpia offline de l&apos;aplicació (service worker)
                        </li>
                      </>
                    ) : (
                      <>
                        <li>
                          Les bases de dades IndexedDB:{' '}
                          {APP_INDEXEDDB_NAMES.map((n) => (
                            <code key={n} className="mx-1 px-1 rounded bg-slate-100">
                              {n}
                            </code>
                          ))}
                        </li>
                        <li>
                          El <strong>localStorage</strong> (codi d&apos;alumne, exportacions desades…)
                        </li>
                        <li>
                          El <strong>sessionStorage</strong> (inclosa la sessió docent)
                        </li>
                        <li>
                          Només les <strong>cachés de dades d&apos;usuari</strong>: la còpia offline de
                          l&apos;aplicació es conserva
                        </li>
                      </>
                    )}
                  </ul>
                  <p className="text-xs text-slate-600">
                    No s&apos;esborra res del servidor (aquí no n&apos;hi ha cap): tot és local al
                    navegador. L&apos;aplicació continua funcionant sense connexió després de la
                    neteja i es recarregarà la pàgina d&apos;inici.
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
                    Confirmació final: escriu <strong>{PARAULA_CONFIRMACIO}</strong> per esborrar{' '}
                    {isStudent ? "les dades d'aquest alumne" : 'totes les dades locals'} d&apos;aquest
                    navegador.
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
                    <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2">
                      {error}
                    </p>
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
                          : 'bg-slate-200 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                      {busy ? 'Esborrant…' : isStudent ? "Esborrar l'alumne" : 'Esborrar tot ara'}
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
