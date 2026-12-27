/**
 * SandboxEntry.tsx
 * Porta d'entrada de la «Pràctica ràpida 3D»: rutes /sandbox i /sandbox/:tier.
 *
 * Crea (o recrea) una sessió de sandbox en mode 'free' —sense pre-clínica ni
 * preparació— i munta directament <SimulationLayout /> al box 3D.
 * Si es recarrega la pàgina (F5) o s'obre l'URL en una pestanya nova, el
 * component torna a muntar-se, genera una sessió nova i entra al box: mai no
 * es queda encallat ni redirigeix al Dashboard.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { SimulationLayout } from '@/app/SimulationLayout';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { parseSandboxTier } from '@/data/sandboxScenario';

export const SandboxEntry: React.FC = () => {
  const { tier: tierParam } = useParams<{ tier?: string }>();
  const tier = parseSandboxTier(tierParam);
  const startSandboxSession = useSimulationStore((s) => s.startSandboxSession);
  const [ready, setReady] = useState(false);

  // Quan munta (inclosa la recàrrega F5) o canvia el :tier, crea la sessió
  // i només llavors munta el box 3D (així SimulationLayout troba escenari).
  useEffect(() => {
    startSandboxSession(tier);
    setReady(true);
  }, [tier, startSandboxSession]);

  if (!ready) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center gap-4 bg-slate-900">
        <div className="w-12 h-12 rounded-full border-4 border-clinical-blue border-t-transparent animate-spin" />
        <p className="text-sm text-slate-400">Preparant la pràctica ràpida 3D…</p>
      </div>
    );
  }

  return <SimulationLayout />;
};

export default SandboxEntry;
