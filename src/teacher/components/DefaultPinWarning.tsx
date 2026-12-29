/**
 * DefaultPinWarning.tsx
 * Avís visible (ambre/vermell) quan el PIN docent és el valor d'exemple '1234'
 * perquè no s'ha definit VITE_TEACHER_PIN. Recorda que el PIN és només un
 * bloqueig pedagògic d'UX al navegador, no seguretat de servidor.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { isDefaultTeacherPin, DEFAULT_TEACHER_PIN } from '@/teacher/utils/pinConfig';

interface DefaultPinWarningProps {
  /** Tema del fons: 'light' (targetes blanques) o 'dark' */
  theme?: 'light' | 'dark';
  className?: string;
}

export const DefaultPinWarning: React.FC<DefaultPinWarningProps> = ({ theme = 'light', className = '' }) => {
  if (!isDefaultTeacherPin(import.meta.env.VITE_TEACHER_PIN)) return null;

  const colors =
    theme === 'light'
      ? 'border-amber-300 bg-amber-50 text-amber-900'
      : 'border-amber-500/40 bg-amber-500/10 text-amber-200';

  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-relaxed ${colors} ${className}`}
    >
      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
      <p>
        <strong>Avís: el PIN docent és el valor d&apos;exemple {`«${DEFAULT_TEACHER_PIN}»`}.</strong>{' '}
        Defineix la variable d&apos;entorn <code className="rounded bg-black/5 px-1">VITE_TEACHER_PIN</code>{' '}
        amb un codi del centre abans de fer-lo servir amb alumnat. Recorda que és un bloqueig
        pedagògic d&apos;UX al navegador (costat client), no una seguretat de servidor.
      </p>
    </div>
  );
};

export default DefaultPinWarning;
