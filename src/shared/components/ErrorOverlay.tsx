/**
 * Overlay d'errors crítics durant la simulació
 */
import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ErrorOverlayProps {
  errors: string[];
  onDismiss?: () => void;
}

export const ErrorOverlay: React.FC<ErrorOverlayProps> = ({ errors, onDismiss }) => {
  if (errors.length === 0) return null;
  
  return (
    <div className="absolute bottom-24 left-1/2 -translate-x-1/2 max-w-lg w-full pointer-events-auto">
      <div className="bg-critical-red/95 backdrop-blur-md border-2 border-red-400 rounded-lg p-4 shadow-2xl animate-pulse">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-white flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-white font-bold text-lg mb-2">
              Errors de Seguretat Detectats
            </h3>
            <ul className="space-y-1">
              {errors.map((error, index) => (
                <li key={index} className="text-white/90 text-sm">
                  ⚠️ {error}
                </li>
              ))}
            </ul>
            <p className="text-white/70 text-xs mt-3">
              Corregeix els errors abans de continuar. Consulta el protocol RA6.
            </p>
          </div>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="text-white/70 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
