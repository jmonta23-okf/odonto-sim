/**
 * DataSensitivityWarning.tsx
 * Avís ambre de protecció de dades per a les pantalles del Taulell Docent.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React from 'react';
import { ShieldAlert } from 'lucide-react';

export const DataSensitivityWarning: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    role="note"
    className={`bg-amber-50 border-2 border-amber-300 rounded-lg p-4 flex items-start gap-3 ${className}`}
  >
    <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
    <p className="text-sm text-amber-900">
      <strong>Dades sensibles:</strong> no pugeu CSV del SAGA ni JSON identificables d'alumnes a
      eines d'IA externes; processeu-los sempre localment.
    </p>
  </div>
);

export default DataSensitivityWarning;
