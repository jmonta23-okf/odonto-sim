/**
 * PwaNotice.tsx
 * Avís discret de PWA (muntat a App.tsx):
 *   - «Sense connexió» quan el navegador perd la xarxa (el service worker
 *     continua servint la còpia local del bundle).
 *   - «Nova versió disponible» amb botó «Actualitza» quan el service worker
 *     n'ha instal·lat una de nova (missatge SKIP_WAITING).
 *
 * Text en català directe: la interfície de l'app és catalana i la paritat
 * lingüística d'aquest avís va a la v1.1 (vegeu NOTICE.md).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useEffect, useState } from 'react';

export const PwaNotice: React.FC = () => {
  const [offline, setOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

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

    const trackWorker = (worker: ServiceWorker | null) => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          setWaitingWorker(worker);
        }
      });
    };

    void navigator.serviceWorker.getRegistration().then((registration) => {
      if (!registration) return;
      if (registration.waiting) setWaitingWorker(registration.waiting);
      registration.addEventListener('updatefound', () => trackWorker(registration.installing));
    });
  }, []);

  const applyUpdate = () => {
    if (!waitingWorker) return;
    let reloaded = false;
    const reload = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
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
