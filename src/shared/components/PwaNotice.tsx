/**
 * PwaNotice.tsx
 * Avís discret de PWA (muntat a App.tsx):
 *   - «Sense connexió» quan el navegador perd la xarxa (el service worker
 *     continua servint la còpia local del bundle).
 *   - «Nova versió disponible» amb botó «Actualitza» quan el service worker
 *     n'ha instal·lat una de nova (missatge SKIP_WAITING).
 *
 * Primera visita: si encara no hi havia cap controlador (`navigator.serviceWorker.controller`
 * és null), l'activació del Service Worker NO recarrega la pàgina. Només es
 * recarrega quan l'usuari clica «Actualitza» o quan un controlador previ ha
 * estat substituït per una versió nova.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useEffect, useRef, useState } from 'react';

export const PwaNotice: React.FC = () => {
  const [offline, setOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  /** Cert només si l'usuari ha demanat explícitament actualitzar. */
  const reloadRequested = useRef(false);

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const sw = navigator.serviceWorker;
    let cancelled = false;

    // Primera visita: encara no hi havia cap controlador. En aquest cas NO
    // s'ha de recarregar la pàgina quan el Service Worker acabi d'activar-se.
    const hadController = Boolean(sw.controller);

    const trackWorker = (worker: ServiceWorker | null) => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && sw.controller) {
          setWaitingWorker(worker);
        }
      });
    };

    void sw
      .getRegistration()
      .then((registration) => {
        if (!registration || cancelled) return;
        if (registration.waiting) setWaitingWorker(registration.waiting);
        registration.addEventListener('updatefound', () => trackWorker(registration.installing));
      })
      .catch(() => {
        /* sense Service Worker (dev o navegador antic) */
      });

    const onControllerChange = () => {
      // Només recarrega si ja hi havia un controlador previ substituït o si
      // l'usuari ha clicat «Actualitza».
      if (!hadController && !reloadRequested.current) return;
      window.location.reload();
    };
    sw.addEventListener('controllerchange', onControllerChange);

    return () => {
      cancelled = true;
      sw.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const applyUpdate = () => {
    reloadRequested.current = true;
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  };

  if (!offline && !waitingWorker) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-[200] flex -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-lg border border-slate-600 bg-slate-800/95 px-4 py-2 text-xs text-slate-200 shadow-lg backdrop-blur"
    >
      {offline && <span>📴 Sense connexió · continues amb la còpia local</span>}
      {waitingWorker && (
        <>
          <span>🔄 Nova versió disponible</span>
          <button
            type="button"
            onClick={applyUpdate}
            className="rounded-md bg-clinical-blue px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Actualitza
          </button>
        </>
      )}
    </div>
  );
};

export default PwaNotice;
