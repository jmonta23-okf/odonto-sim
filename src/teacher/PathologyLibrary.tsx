/**
 * Llibreria de patologies ocultes
 * Permet al docent "amagar" patologies als pacients 3D perquè els alumnes
 * les descobreixin només si fan bé la radiografia
 */
import React, { useState } from 'react';
import { Microscope, Plus, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';

interface Pathology {
  id: string;
  name: string;
  category: 'Càries' | 'Quist' | 'Implant' | 'Reabsorció' | 'Fractura' | 'Altres';
  description: string;
  visibility: 'oculta' | 'visible';
  requiredTechnique: 'Periapical' | 'Aleta de mossegada' | 'Oclusal';
  difficulty: 'Bronze' | 'Plata' | 'Or';
  affectedTeeth: string[];
}

const DEFAULT_PATHOLOGIES: Pathology[] = [
  {
    id: 'p1',
    name: 'Càries interproximal 1.5-1.6',
    category: 'Càries',
    description: 'Lesió de càries a la cara distal del segon premolar superior dret.',
    visibility: 'oculta',
    requiredTechnique: 'Aleta de mossegada',
    difficulty: 'Plata',
    affectedTeeth: ['1.5', '1.6'],
  },
  {
    id: 'p2',
    name: 'Quist radicular 2.4',
    category: 'Quist',
    description: 'Quist periapical al primer premolar superior esquerre, associat a una necrosi pulpar.',
    visibility: 'oculta',
    requiredTechnique: 'Periapical',
    difficulty: 'Or',
    affectedTeeth: ['2.4'],
  },
  {
    id: 'p3',
    name: 'Implant dental 4.6',
    category: 'Implant',
    description: 'Implant osteointegrat a la posició del primer molar inferior dret.',
    visibility: 'visible',
    requiredTechnique: 'Periapical',
    difficulty: 'Bronze',
    affectedTeeth: ['4.6'],
  },
  {
    id: 'p4',
    name: 'Reabsorció radicular 1.1',
    category: 'Reabsorció',
    description: 'Reabsorció apical externa de l\'incisiu central superior dret.',
    visibility: 'oculta',
    requiredTechnique: 'Periapical',
    difficulty: 'Or',
    affectedTeeth: ['1.1'],
  },
  {
    id: 'p5',
    name: 'Fractura coronoradicular 3.6',
    category: 'Fractura',
    description: 'Fractura vertical del primer molar inferior esquerre.',
    visibility: 'oculta',
    requiredTechnique: 'Periapical',
    difficulty: 'Or',
    affectedTeeth: ['3.6'],
  },
  {
    id: 'p6',
    name: 'Càries oclusal 4.7',
    category: 'Càries',
    description: 'Càries profunda a la cara oclusal del segon molar inferior dret.',
    visibility: 'visible',
    requiredTechnique: 'Aleta de mossegada',
    difficulty: 'Bronze',
    affectedTeeth: ['4.7'],
  },
];

export const PathologyLibrary: React.FC = () => {
  const [pathologies, setPathologies] = useState<Pathology[]>(DEFAULT_PATHOLOGIES);
  const [filter, setFilter] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const toggleVisibility = (id: string) => {
    setPathologies((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, visibility: p.visibility === 'oculta' ? 'visible' : 'oculta' }
          : p
      )
    );
  };

  const filteredPathologies = filter === 'all' ? pathologies : pathologies.filter((p) => p.category === filter);

  const categories = ['all', 'Càries', 'Quist', 'Implant', 'Reabsorció', 'Fractura', 'Altres'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Llibreria de patologies ocultes</h1>
        <p className="text-slate-600">
          Gestiona les patologies que els alumnes hauran de descobrir fent radiografies correctes.
        </p>
      </div>

      {/* Info pedagògica */}
      <div className="bg-purple-50 border border-purple-200 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <Microscope className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-purple-900">Funcionament de les patologies ocultes</p>
            <p className="text-sm text-purple-700 mt-1">
              Les patologies marcades com a <strong>"oculta"</strong> només seran visibles a la
              radiografia si l'alumne aconsegueix una qualitat diagnòstica òptima (àpexs visibles,
              bon contrast, sense errors geomètrics). Aquesta funcionalitat incentiva la pràctica
              de la tècnica correcta.
            </p>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === cat
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300'
            }`}
          >
            {cat === 'all' ? 'Totes' : cat}
          </button>
        ))}
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="ml-auto flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition"
        >
          <Plus className="w-4 h-4" />
          Nova patologia
        </button>
      </div>

      {/* Formulari per afegir (placeholder) */}
      {showAddForm && (
        <div className="bg-white border-2 border-dashed border-emerald-300 rounded-xl p-6">
          <h3 className="font-bold text-slate-800 mb-3">Afegir nova patologia</h3>
          <p className="text-sm text-slate-600">
            🚧 <strong>Funcionalitat en desenvolupament:</strong> En una propera versió, aquí podràs
            definir patologies personalitzades amb ubicació exacta al model 3D, profunditat i
            característiques radiològiques específiques.
          </p>
        </div>
      )}

      {/* Grid de patologies */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPathologies.map((path) => (
          <PathologyCard
            key={path.id}
            pathology={path}
            onToggleVisibility={() => toggleVisibility(path.id)}
          />
        ))}
      </div>

      {filteredPathologies.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <Microscope className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>No hi ha patologies en aquesta categoria</p>
        </div>
      )}
    </div>
  );
};

const PathologyCard: React.FC<{
  pathology: Pathology;
  onToggleVisibility: () => void;
}> = ({ pathology, onToggleVisibility }) => {
  const difficultyColors = {
    Bronze: 'bg-orange-100 text-orange-700 border-orange-300',
    Plata: 'bg-slate-100 text-slate-700 border-slate-300',
    Or: 'bg-yellow-100 text-yellow-700 border-yellow-300',
  };

  const categoryIcons = {
    Càries: '🦷',
    Quist: '🎈',
    Implant: '⚙️',
    Reabsorció: '📉',
    Fractura: '💥',
    Altres: '❓',
  };

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border-2 p-5 transition ${
        pathology.visibility === 'oculta'
          ? 'border-purple-300'
          : 'border-emerald-300'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{categoryIcons[pathology.category]}</span>
          <div>
            <h3 className="font-bold text-slate-800">{pathology.name}</h3>
            <p className="text-xs text-slate-500">{pathology.category}</p>
          </div>
        </div>
        <button
          onClick={onToggleVisibility}
          className={`p-2 rounded-lg transition ${
            pathology.visibility === 'oculta'
              ? 'bg-purple-100 text-purple-700 hover:bg-purple-200'
              : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
          }`}
          title={
            pathology.visibility === 'oculta'
              ? 'Fer visible als alumnes'
              : 'Ocultar als alumnes'
          }
        >
          {pathology.visibility === 'oculta' ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>
      </div>

      <p className="text-sm text-slate-600 mb-3">{pathology.description}</p>

      <div className="flex flex-wrap gap-2 mb-3">
        <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${difficultyColors[pathology.difficulty]}`}>
          {pathology.difficulty === 'Bronze' && '🥉 '}
          {pathology.difficulty === 'Plata' && '🥈 '}
          {pathology.difficulty === 'Or' && '🥇 '}
          {pathology.difficulty}
        </span>
        <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-full border border-blue-300">
          {pathology.requiredTechnique}
        </span>
      </div>

      <div className="text-xs text-slate-500 flex items-center gap-2 pt-3 border-t border-slate-100">
        <strong>Dents afectades:</strong>
        <span className="font-mono">{pathology.affectedTeeth.join(', ')}</span>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs">
        {pathology.visibility === 'oculta' ? (
          <>
            <AlertCircle className="w-4 h-4 text-purple-600" />
            <span className="text-purple-700 font-medium">Oculta · Només visible amb tècnica òptima</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="text-emerald-700 font-medium">Visible per als alumnes</span>
          </>
        )}
      </div>
    </div>
  );
};
