/**
 * Banner de Seguretat Radiològica (Simulador de l'Alumne)
 * 
 * Apareix només a les rutes de l'alumne (/, /simulation, /debriefing).
 * Recorda permanentment que és un entorn simulat sense radiació real.
 * 
 * NO s'ha de mostrar a les rutes docents (/teacher/*), que tenen el seu
 * propi banner professional (TeacherBanner).
 */
import React from 'react';

export const SafetyBanner: React.FC = () => {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-amber-600 text-white text-center py-1.5 text-[11px] font-mono z-[9999] select-none pointer-events-none shadow-lg shadow-amber-900/50 border-t border-amber-700">
      <span className="font-semibold">⚠️ ENTORN SIMULAT</span>
      <span className="mx-2 opacity-60">·</span>
      <span>SENSE RADIACIÓ REAL</span>
      <span className="mx-2 opacity-60">·</span>
      <span>DADES 100% FICTÍCIES</span>
      <span className="mx-2 opacity-60">·</span>
      <span>CFGS Higiene Bucodental (Mòdul 0732)</span>
    </div>
  );
};
