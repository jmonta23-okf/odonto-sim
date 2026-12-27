/**
 * TechniqueSelector.tsx
 * Selecció de la tècnica radiogràfica (Bisectriu vs Paral·lelisme)
 * 
 * Resultats d'Aprenentatge coberts:
 * - RA5 (0732) - Criteri 5.6 (Selecciona la tècnica per obtenir la imatge)
 * - CPPeS (g): Col·laborar en l'obtenció de radiografies dentals
 * 
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */

import { useState } from 'react';
import { Ruler, Target, CheckCircle2, Info } from 'lucide-react';

type Technique = 'bisectriu' | 'paralelisme';
type XRayType = 'periapical' | 'aleta_mossegada' | 'oclusal';

interface TechniqueSelectorProps {
  xrayType: XRayType;
  toothRegion: string;
  onComplete: (technique: Technique, xcpColor: string) => void;
}

interface TechniqueInfo {
  nom: string;
  descripcio: string;
  avantatges: string[];
  inconvenients: string[];
  posicionador: {
    color: 'blue' | 'yellow' | 'red';
    nom: string;
  };
  angulacio: {
    vertical: string;
    horizontal: string;
  };
  receptorRecomanat: string;
  indicacions: XRayType[];
  imatge: string; // Representació ASCII o emoji
}

const TECHNIQUES: Record<Technique, TechniqueInfo> = {
  bisectriu: {
    nom: 'Tècnica de la Bisectriu',
    descripcio: 'El feix de raigs X es dirigeix perpendicularment a la línia imaginària que biseca l\'angle format entre l\'eix longitudinal de la dent i el pla del receptor.',
    avantatges: [
      'No requereix posicionadors especials',
      'Útil quan hi ha limitacions anatòmiques',
      'Ràpida d\'aplicar',
    ],
    inconvenients: [
      'Major distorsió geomètrica',
      'Més errors d\'elongació/escurçament',
      'Menys precisió en mesures',
    ],
    posicionador: {
      color: 'yellow',
      nom: 'XCP Groc (posterior) / Blau (anterior)',
    },
    angulacio: {
      vertical: 'Perpendicular a la bisectriu',
      horizontal: 'Tangent als espais interproximals',
    },
    receptorRecomanat: 'Qualsevol mida (0, 1, 2)',
    indicacions: ['periapical', 'oclusal'],
    imatge: '📐',
  },
  paralelisme: {
    nom: 'Tècnica del Paral·lelisme',
    descripcio: 'El receptor es col·loca paral·lel a l\'eix longitudinal de la dent, i el feix de raigs X es dirigeix perpendicularment a tots dos. És la tècnica estàndard d\'or.',
    avantatges: [
      'Mínima distorsió geomètrica',
      'Màxima precisió en mesures',
      'Reproduïble entre sessions',
      'Ideal per a control de patologies',
    ],
    inconvenients: [
      'Requereix posicionadors específics',
      'Més difícil en anatomia complexa',
      'Més temps de preparació',
    ],
    posicionador: {
      color: 'red',
      nom: 'XCP Vermell (aletes de mossegada)',
    },
    angulacio: {
      vertical: 'Perpendicular al receptor (+5° a +10°)',
      horizontal: 'Tangent als espais interproximals',
    },
    receptorRecomanat: 'Mida 2 (estàndard)',
    indicacions: ['aleta_mossegada', 'periapical'],
    imatge: '📏',
  },
};

export function TechniqueSelector({ xrayType, toothRegion, onComplete }: TechniqueSelectorProps) {
  const [selectedTechnique, setSelectedTechnique] = useState<Technique | null>(null);
  const [showComparison, setShowComparison] = useState(false);
  
  // Determinar la tècnica recomanada segons el tipus de radiografia
  const recommendedTechnique: Technique = 
    xrayType === 'aleta_mossegada' ? 'paralelisme' : 'bisectriu';
  
  const handleSelect = (technique: Technique) => {
    setSelectedTechnique(technique);
    const color = TECHNIQUES[technique].posicionador.color;
    onComplete(technique, color);
  };
  
  return (
    <div className="space-y-6">
      {/* Capçalera */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-800 text-white p-6 rounded-lg shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <Ruler className="w-8 h-8" />
          <h2 className="text-2xl font-bold">🎯 Selecció de la Tècnica Radiogràfica</h2>
        </div>
        <p className="text-purple-100 text-sm">
          Tria la tècnica adequada per al tipus de radiografia sol·licitada
        </p>
      </div>
      
      {/* Context de la prova */}
      <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-blue-900">📋 Prova sol·licitada:</p>
            <p className="text-blue-800">
              <strong>Tipus:</strong> {xrayType.replace('_', ' ').toUpperCase()}<br/>
              <strong>Zona:</strong> {toothRegion}<br/>
              <strong>Tècnica recomanada:</strong>{' '}
              <span className="bg-green-100 px-2 py-1 rounded text-green-800 font-bold">
                {TECHNIQUES[recommendedTechnique].nom}
              </span>
            </p>
          </div>
        </div>
      </div>
      
      {/* Comparativa visual */}
      <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
        <button
          onClick={() => setShowComparison(!showComparison)}
          className="w-full flex items-center justify-between p-2 hover:bg-gray-50 rounded"
        >
          <span className="font-medium text-gray-900">
            {showComparison ? '🔽 Amaga' : '▶️ Mostra'} comparativa de tècniques
          </span>
        </button>
        
        {showComparison && (
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="text-3xl mb-2">📐</div>
              <h4 className="font-bold text-yellow-900 mb-2">Bisectriu</h4>
              <div className="text-xs text-yellow-800 font-mono whitespace-pre">
{`      ╱ Feix RX
     ╱
    ╱ ⊥ Bisectriu
   ╱
  ─┼──── Dent
   │
   └─── Receptor`}
              </div>
            </div>
            
            <div className="p-4 bg-red-50 rounded-lg border border-red-200">
              <div className="text-3xl mb-2">📏</div>
              <h4 className="font-bold text-red-900 mb-2">Paral·lelisme</h4>
              <div className="text-xs text-red-800 font-mono whitespace-pre">
{`    Feix RX
     ↓↓↓↓↓ 
     ──┼── Dent (vertical)
       │
     ──┴── Receptor (paral·lel)`}
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Selecció de tècnica */}
      <div className="grid grid-cols-2 gap-6">
        {(Object.entries(TECHNIQUES) as [Technique, TechniqueInfo][]).map(([key, tech]) => {
          const isSelected = selectedTechnique === key;
          const isRecommended = recommendedTechnique === key;
          const isCompatible = tech.indicacions.includes(xrayType);
          
          return (
            <div
              key={key}
              onClick={() => isCompatible && handleSelect(key)}
              className={`p-6 rounded-lg border-2 cursor-pointer transition-all ${
                isSelected
                  ? 'bg-purple-100 border-purple-500 ring-4 ring-purple-200'
                  : isCompatible
                  ? 'bg-white border-gray-200 hover:border-purple-400'
                  : 'bg-gray-100 border-gray-300 opacity-50 cursor-not-allowed'
              }`}
            >
              {/* Badges */}
              <div className="flex gap-2 mb-3 flex-wrap">
                {isRecommended && (
                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-bold">
                    ⭐ RECOMANADA
                  </span>
                )}
                {!isCompatible && (
                  <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-bold">
                    ⛔ NO COMPATIBLE
                  </span>
                )}
                {isSelected && (
                  <span className="px-2 py-1 bg-purple-600 text-white rounded text-xs font-bold">
                    ✓ SELECCIONADA
                  </span>
                )}
              </div>
              
              <div className="text-5xl mb-3">{tech.imatge}</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{tech.nom}</h3>
              <p className="text-sm text-gray-600 mb-4">{tech.descripcio}</p>
              
              {/* Avantatges */}
              <div className="mb-3">
                <p className="text-xs font-bold text-green-700 mb-1">✅ AVANTATGES:</p>
                <ul className="text-xs text-gray-700 space-y-1">
                  {tech.avantatges.map((a, idx) => (
                    <li key={idx} className="flex items-start gap-1">
                      <CheckCircle2 className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              {/* Inconvenients */}
              <div className="mb-3">
                <p className="text-xs font-bold text-red-700 mb-1">⚠️ INCONVENIENTS:</p>
                <ul className="text-xs text-gray-700 space-y-1">
                  {tech.inconvenients.map((i, idx) => (
                    <li key={idx}>• {i}</li>
                  ))}
                </ul>
              </div>
              
              {/* Detalls tècnics */}
              <div className="mt-4 pt-4 border-t border-gray-200 space-y-2 text-xs">
                <div>
                  <p className="font-bold text-gray-700">🎨 Posicionador:</p>
                  <p className="text-gray-600">{tech.posicionador.nom}</p>
                </div>
                <div>
                  <p className="font-bold text-gray-700">📐 Angulació vertical:</p>
                  <p className="text-gray-600">{tech.angulacio.vertical}</p>
                </div>
                <div>
                  <p className="font-bold text-gray-700">↔️ Angulació horitzontal:</p>
                  <p className="text-gray-600">{tech.angulacio.horizontal}</p>
                </div>
                <div>
                  <p className="font-bold text-gray-700">📷 Receptor recomanat:</p>
                  <p className="text-gray-600">{tech.receptorRecomanat}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Nota pedagògica */}
      <div className="bg-purple-50 border border-purple-200 rounded p-4 text-sm text-purple-900">
        <p className="font-bold mb-1">📚 Nota curricular:</p>
        <p>
          <strong>RA5.6:</strong> Selecciona la tècnica per obtenir la imatge.<br/>
          <strong>Consell clínic:</strong> El paral·lelisme és la tècnica estàndard d'or per a 
          <strong> aletes de mossegada</strong> (detecció de càries interproximals) perquè 
          minimitza la distorsió i permet comparatives temporals precises.
        </p>
      </div>
      
      {/* Feedback de selecció */}
      {selectedTechnique && (
        <div className={`p-4 rounded-lg ${
          selectedTechnique === recommendedTechnique
            ? 'bg-green-100 border-2 border-green-400'
            : 'bg-orange-100 border-2 border-orange-400'
        }`}>
          <div className="flex items-center gap-3">
            <Target className="w-6 h-6" />
            <div>
              <p className="font-bold">
                {selectedTechnique === recommendedTechnique 
                  ? '✅ Selecció correcta!' 
                  : '⚠️ Selecció no òptima'}
              </p>
              <p className="text-sm">
                {selectedTechnique === recommendedTechnique
                  ? `Has triat la tècnica recomanada per a ${xrayType.replace('_', ' ')}.`
                  : `Per a ${xrayType.replace('_', ' ')}, la tècnica recomanada és: ${TECHNIQUES[recommendedTechnique].nom}.`}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
