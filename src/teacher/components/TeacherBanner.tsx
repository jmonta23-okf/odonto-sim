/**
 * Banner del Taulell Docent
 * 
 * Missatge professional i discret per al context docent.
 * Indica que les dades acadèmiques són fictícies (entorn de simulació)
 * però sense fer referència a "radiació real" (no és rellevant per al docent).
 * 
 * Inclou informació de llicència i autoria.
 */
import React from 'react';
import { GraduationCap, Shield } from 'lucide-react';

export const TeacherBanner: React.FC = () => {
  return (
    <div className="fixed bottom-0 left-64 right-0 bg-slate-900 text-slate-300 text-[10px] py-1.5 px-4 z-[9999] select-none border-t border-slate-700 shadow-lg shadow-slate-950/50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <GraduationCap className="w-3 h-3 text-blue-400" />
            <span className="font-semibold text-slate-200">Taulell Docent</span>
          </span>
          <span className="opacity-40">·</span>
          <span>Entorn simulat per a l'avaluació del CFGS</span>
          <span className="opacity-40">·</span>
          <span>Dades acadèmiques fictícies</span>
        </div>
        <div className="flex items-center gap-3 text-slate-500">
          <span>ODONTO-SIM v1.0</span>
          <span className="opacity-40">·</span>
          <span className="flex items-center gap-1">
            <Shield className="w-3 h-3" />
            © 2026 Josep Montañà Piqué
          </span>
          <span className="opacity-40">·</span>
          <span>GPL-3.0 / CC BY-NC-SA 4.0</span>
        </div>
      </div>
    </div>
  );
};
