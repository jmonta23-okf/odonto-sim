/**
 * AnamnesisForm.tsx
 * Formulari interactiu d'anamnesis bucodental
 * 
 * Resultats d'Aprenentatge coberts:
 * - RA4 (0732) - Criteri 4.3 (Diferencia les dades significatives)
 * - CPPeS (e): Obtenir dades de salut i malaltia
 * 
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */

import { useState } from 'react';
import { MessageSquare, CheckCircle2 } from 'lucide-react';

interface AnamnesisQuestion {
  id: string;
  pregunta: string;
  tipus: 'text' | 'select' | 'radio' | 'scale';
  opcions?: string[];
  escalaMin?: number;
  escalaMax?: number;
  escalaLabels?: { min: string; max: string };
  obligatoria: boolean;
  categoria: 'motiu_consulta' | 'simptomes' | 'habits' | 'higiene' | 'historial';
}

const ANAMNESIS_QUESTIONS: AnamnesisQuestion[] = [
  {
    id: 'motiu',
    pregunta: 'Quin és el motiu principal de la consulta?',
    tipus: 'select',
    opcions: [
      'Revisió rutinària',
      'Dolor dental',
      'Sagnat de genives',
      'Sensibilitat al fred/calor',
      'Fractura dental',
      'Control post-tractament',
      'Preparació per cirurgia',
      'Ortodòncia',
    ],
    obligatoria: true,
    categoria: 'motiu_consulta',
  },
  {
    id: 'dolor_eva',
    pregunta: 'Si té dolor, com el puntuaria en una escala del 0 al 10?',
    tipus: 'scale',
    escalaMin: 0,
    escalaMax: 10,
    escalaLabels: { min: 'Cap dolor', max: 'Dolor insuportable' },
    obligatoria: false,
    categoria: 'simptomes',
  },
  {
    id: 'sensibilitat',
    pregunta: 'Experimenta sensibilitat dental?',
    tipus: 'radio',
    opcions: [
      'No, mai',
      'Només amb aliments molt freds',
      'Amb aliments freds i calents',
      'Constantment, fins i tot sense estímuls',
    ],
    obligatoria: true,
    categoria: 'simptomes',
  },
  {
    id: 'sagnat',
    pregunta: 'Hi ha sagnat de genives al raspallar-se?',
    tipus: 'radio',
    opcions: [
      'Mai',
      'Ocasionalment',
      'Freqüentment',
      'Sempre, fins i tot sense raspallar',
    ],
    obligatoria: true,
    categoria: 'simptomes',
  },
  {
    id: 'tabac',
    pregunta: 'Fuma o ha fumat habitualment?',
    tipus: 'radio',
    opcions: [
      'No he fumat mai',
      'Ex-fumador (fa més d\'1 any)',
      'Ex-fumador (fa menys d\'1 any)',
      'Fumador ocasional',
      'Fumador diari (<10 cigarretes/dia)',
      'Fumador diari (>10 cigarretes/dia)',
    ],
    obligatoria: true,
    categoria: 'habits',
  },
  {
    id: 'freq_raspallat',
    pregunta: 'Quantes vegades al dia es raspalla les dents?',
    tipus: 'radio',
    opcions: [
      'Menys d\'1 vegada al dia',
      '1 vegada al dia',
      '2 vegades al dia',
      '3 vegades al dia (després de cada àpat)',
    ],
    obligatoria: true,
    categoria: 'higiene',
  },
  {
    id: 'seda_dental',
    pregunta: 'Utilitza seda dental o raspalls interproximals?',
    tipus: 'radio',
    opcions: [
      'Mai',
      'Menys d\'1 cop per setmana',
      'Diversos cops per setmana',
      'Cada dia',
    ],
    obligatoria: true,
    categoria: 'higiene',
  },
  {
    id: 'ultima_visita',
    pregunta: 'Quan va ser l\'última visita al dentista?',
    tipus: 'radio',
    opcions: [
      'Fa menys de 6 mesos',
      'Entre 6 mesos i 1 any',
      'Entre 1 i 2 anys',
      'Fa més de 2 anys',
      'No recordo / Mai hi he anat',
    ],
    obligatoria: true,
    categoria: 'historial',
  },
];

interface AnamnesisFormProps {
  onComplete: () => void;
  onSave: (responses: Record<string, string | number>) => void;
}

export function AnamnesisForm({ onComplete, onSave }: AnamnesisFormProps) {
  const [responses, setResponses] = useState<Record<string, string | number>>({});
  
  const handleResponse = (questionId: string, value: string | number) => {
    setResponses(prev => ({ ...prev, [questionId]: value }));
  };
  
  const obligatoriesCompleted = ANAMNESIS_QUESTIONS
    .filter(q => q.obligatoria)
    .every(q => responses[q.id] !== undefined && responses[q.id] !== '');
  
  const completionPercent = Math.round(
    (Object.keys(responses).length / ANAMNESIS_QUESTIONS.length) * 100
  );
  
  const handleComplete = () => {
    onSave(responses);
    onComplete();
  };
  
  // Agrupar per categories
  const categories = {
    motiu_consulta: { label: '🎯 Motiu de la consulta', color: 'blue' },
    simptomes: { label: '😣 Símptomes actuals', color: 'red' },
    habits: { label: '🚬 Hàbits', color: 'orange' },
    higiene: { label: '🪥 Higiene bucodental', color: 'green' },
    historial: { label: '📅 Historial', color: 'purple' },
  };
  
  return (
    <div className="space-y-6">
      {/* Capçalera amb progrés */}
      <div className="bg-gradient-to-r from-teal-600 to-teal-800 text-white p-6 rounded-lg shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">📝 Anamnesi Bucodental</h2>
              <p className="text-teal-100 text-sm">Entrevista al pacient per obtenir dades clíniques significatives</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold">{completionPercent}%</div>
            <div className="text-xs text-teal-200">Completat</div>
          </div>
        </div>
        
        {/* Barra de progrés */}
        <div className="bg-white/20 rounded-full h-2 overflow-hidden">
          <div 
            className="bg-white h-full rounded-full transition-all duration-300"
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </div>
      
      {/* Preguntes agrupades per categoria */}
      {Object.entries(categories).map(([catKey, catInfo]) => {
        const questionsInCategory = ANAMNESIS_QUESTIONS.filter(q => q.categoria === catKey);
        if (questionsInCategory.length === 0) return null;
        
        return (
          <div key={catKey} className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
            <div className={`bg-${catInfo.color}-50 px-4 py-3 border-b border-${catInfo.color}-200`}>
              <h3 className="font-bold text-gray-900">{catInfo.label}</h3>
            </div>
            
            <div className="p-6 space-y-6">
              {questionsInCategory.map(question => (
                <div key={question.id} className="space-y-2">
                  <div className="flex items-start gap-2">
                    {responses[question.id] !== undefined && (
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    )}
                    <label className="font-medium text-gray-900">
                      {question.pregunta}
                      {question.obligatoria && <span className="text-red-500 ml-1">*</span>}
                    </label>
                  </div>
                  
                  {question.tipus === 'text' && (
                    <input
                      type="text"
                      value={(responses[question.id] as string) || ''}
                      onChange={(e) => handleResponse(question.id, e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                      placeholder="Escriu la resposta..."
                    />
                  )}
                  
                  {question.tipus === 'select' && (
                    <select
                      value={(responses[question.id] as string) || ''}
                      onChange={(e) => handleResponse(question.id, e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    >
                      <option value="">-- Selecciona una opció --</option>
                      {question.opcions?.map((opcio, idx) => (
                        <option key={idx} value={opcio}>{opcio}</option>
                      ))}
                    </select>
                  )}
                  
                  {question.tipus === 'radio' && (
                    <div className="space-y-2 pl-7">
                      {question.opcions?.map((opcio, idx) => (
                        <label key={idx} className="flex items-center gap-3 cursor-pointer p-2 rounded hover:bg-gray-50">
                          <input
                            type="radio"
                            name={question.id}
                            value={opcio}
                            checked={responses[question.id] === opcio}
                            onChange={(e) => handleResponse(question.id, e.target.value)}
                            className="w-4 h-4 text-teal-600"
                          />
                          <span className="text-sm text-gray-700">{opcio}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  
                  {question.tipus === 'scale' && (
                    <div className="pl-7">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs text-gray-500">{question.escalaLabels?.min}</span>
                        <input
                          type="range"
                          min={question.escalaMin}
                          max={question.escalaMax}
                          value={(responses[question.id] as number) || 0}
                          onChange={(e) => handleResponse(question.id, parseInt(e.target.value))}
                          className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                        />
                        <span className="text-xs text-gray-500">{question.escalaLabels?.max}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-2xl font-bold text-teal-600">
                          {responses[question.id] ?? 0}
                        </span>
                        <span className="text-sm text-gray-600 ml-2">/ {question.escalaMax}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
      
      {/* Botó de completar */}
      <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg">
        <div className="text-sm text-gray-600">
          {obligatoriesCompleted ? (
            <span className="text-green-600 font-medium">✅ Totes les preguntes obligatòries completades</span>
          ) : (
            <span className="text-orange-600 font-medium">
              ⚠️ Falten {ANAMNESIS_QUESTIONS.filter(q => q.obligatoria && responses[q.id] === undefined).length} preguntes obligatòries
            </span>
          )}
        </div>
        
        <button
          onClick={handleComplete}
          disabled={!obligatoriesCompleted}
          className={`px-6 py-3 rounded-lg font-medium transition-colors ${
            obligatoriesCompleted
              ? 'bg-teal-600 text-white hover:bg-teal-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {obligatoriesCompleted ? '✓ Completar anamnesi' : 'Completa totes les obligatòries'}
        </button>
      </div>
      
      {/* Nota pedagògica */}
      <div className="bg-teal-50 border border-teal-200 rounded p-4 text-sm text-teal-900">
        <p className="font-bold mb-1">📚 Nota curricular:</p>
        <p>
          <strong>RA4.3:</strong> Diferencia les dades significatives de l'anamnesi bucodental.<br/>
          Les preguntes amb <span className="text-red-500">*</span> són <strong>obligatòries</strong> perquè són 
          <strong> dades significatives</strong> per al diagnòstic.
        </p>
      </div>
    </div>
  );
}
