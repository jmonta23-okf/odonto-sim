/** ClinicalIllustrations.tsx — SVG en línia del Dashboard (PWA offline,
 *  sense binaris ni xarxa). © ODONTO-SIM v1.0 · Josep Montañà Piqué · GPL-3.0 */
import React from 'react';

interface Props {
  className?: string;
}

/** Gabinet: butaca, braç de raigs X i feix primari cap a la dent */
export const DentalSuiteIllustration: React.FC<Props> = ({ className = '' }) => (
  <svg viewBox="0 0 400 300" role="img" aria-label="Esquema del gabinet de radiodiagnòstic dental: butaca, braç de raigs X i feix primari" className={`w-full h-full ${className}`} preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="odo-room" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
        <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
      </linearGradient>
      <linearGradient id="odo-beam" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.05" />
      </linearGradient>
    </defs>
    <rect width="400" height="300" fill="url(#odo-room)" />
    <line x1="0" y1="250" x2="400" y2="250" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
    <line x1="96" y1="40" x2="96" y2="250" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" />
    {/* columna, braç articulat i tub */}
    <rect x="60" y="120" width="12" height="130" rx="4" fill="currentColor" fillOpacity="0.55" />
    <rect x="30" y="238" width="72" height="12" rx="6" fill="currentColor" fillOpacity="0.45"/>
    <path d="M66 126 L66 84 L150 84 L150 108" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="128" y="104" width="46" height="26" rx="8" fill="currentColor" fillOpacity="0.75" />
    <rect x="138" y="130" width="26" height="12" rx="4" fill="#0F766E" fillOpacity="0.85" />
    {/* feix primari */}
    <path d="M151 142 L118 214 L184 214 Z" fill="url(#odo-beam)" />
    <path d="M151 142 L118 214 M151 142 L184 214" stroke="#38BDF8" strokeOpacity="0.5" strokeWidth="1" />
    {/* butaca i arcada */}
    <path d="M206 232 C206 206 224 194 250 194 L286 194 C300 194 310 204 310 218 L310 232" fill="none" stroke="currentColor" strokeOpacity="0.7" strokeWidth="10" strokeLinecap="round" />
    <rect x="196" y="228" width="128" height="14" rx="7" fill="currentColor" fillOpacity="0.5" />
    <g fill="currentColor" fillOpacity="0.8">
      <rect x="216" y="188" width="16" height="20" rx="4" />
      <rect x="236" y="184" width="16" height="22" rx="4" />
      <rect x="256" y="188" width="16" height="20" rx="4" />
    </g>
    <circle cx="151" cy="212" r="17" fill="none" stroke="#38BDF8" strokeOpacity="0.65" strokeWidth="1.5" strokeDasharray="4 4" />
  </svg>
);

/** Col·limador cilíndric: camp de radiació i eix de l'angle vertical */
export const CollimatorIllustration: React.FC<Props> = ({ className = '' }) => (
  <svg viewBox="0 0 200 200" role="img" aria-label="Esquema del col·limador cilíndric amb el camp de radiació i l'eix de l'angle vertical" className={`w-full h-full ${className}`} preserveAspectRatio="xMidYMid meet">
    <g fill="none" stroke="currentColor" strokeOpacity="0.75" strokeWidth="6">
      <rect x="70" y="34" width="60" height="34" rx="10" />
      <rect x="80" y="68" width="40" height="26" rx="6" />
    </g>
    <path d="M80 94 L44 150 L156 150 L120 94 Z" fill="#38BDF8" fillOpacity="0.16" />
    <path d="M80 94 L44 150 M120 94 L156 150" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="1.5" />
    <circle cx="100" cy="132" r="26" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="5 4" />
    <path d="M100 132 L100 96 M100 132 L126 132" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" />
    <circle cx="100" cy="132" r="3" fill="currentColor"/>
  </svg>
);

/** Equip de protecció: armilla plomada i collar tiroidal */
export const LeadGearIllustration: React.FC<Props> = ({ className = '' }) => (
  <svg viewBox="0 0 200 200" role="img" aria-label="Esquema de la armilla plomada i el collar tiroidal de protecció radiològica" className={`w-full h-full ${className}`} preserveAspectRatio="xMidYMid meet">
    <path d="M62 62 C62 44 76 34 100 34 C124 34 138 44 138 62 L138 152 C138 168 126 176 112 176 L88 176 C74 176 62 168 62 152 Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeOpacity="0.7" strokeWidth="4" />
    <path d="M100 34 L100 176" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="6 5" />
    <rect x="72" y="104" width="56" height="34" rx="5" fill="currentColor" fillOpacity="0.3" />
    <path d="M78 26 C86 16 114 16 122 26 L122 40 C114 32 86 32 78 40 Z" fill="#0F766E" fillOpacity="0.75" />
    <text x="100" y="128" textAnchor="middle" fontSize="20" fontWeight="700" fill="currentColor" fillOpacity="0.75">Pb</text>
  </svg>
);
