import { describe, it, expect } from 'vitest';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { SimulationMode } from '@/types';

describe('startSandboxSession (store)', () => {
  it('crea una sessió free sense pre-clínica i àlies DEMO3D', () => {
    useSimulationStore.getState().resetSimulation();
    useSimulationStore.getState().startSandboxSession('silver');
    const s = useSimulationStore.getState();
    expect(s.simulationMode).toBe(SimulationMode.Free);
    expect(s.scenario?.simulationMode).toBe(SimulationMode.Free);
    expect(s.scenario?.difficulty).toBe('silver');
    expect(s.preClinicalData).toBeNull();
    expect(s.currentPhase).toBe('preparation');
    expect(s.exposureAttempts).toBe(0);
    expect(s.studentName).toBe('DEMO3D');
    expect(s.currentSessionId).toMatch(/^session_sandbox_/);
  });
});
