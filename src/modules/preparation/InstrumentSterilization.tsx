/**
 * RA2 - Prepara l'instrumental i el material del gabinet bucodental
 * Criteris d'avaluació: 2.1 a 2.9
 * MP 0732 - Exploració de la cavitat oral
 * © 2026 Josep Montañà Piqué - CC BY-NC-SA 4.0
 */
import { useState } from 'react';
import { CheckCircle2, Circle, AlertTriangle, Sparkles, ChevronRight } from 'lucide-react';

interface SterilizationStep {
  id: string;
  phase: number;
  title: string;
  description: string;
  duration: string;
  products?: string[];
  equipment?: string[];
  criticalPoints: string[];
  completed: boolean;
}

const STERILIZATION_PROTOCOL: SterilizationStep[] = [
  {
    id: 'pre-cleaning',
    phase: 1,
    title: 'Pre-neteja (al punt d\'ús)',
    description: 'Immediatament després de l\'ús, submergir l\'instrumental en solució detergent enzimàtica per evitar l\'assecat de la matèria orgànica.',
    duration: 'Immediat + 5-10 min',
    products: ['Detergent enzimàtic multi-enzimàtic', 'Aigua tèbia (30-40°C)'],
    equipment: ['Contenidor de pre-neteja'],
    criticalPoints: [
      'Mai deixar assecar la sang o saliva sobre l\'instrumental',
      'No utilitzar aigua calenta (>45°C) - coagula proteïnes',
      'Separar instrumental delicat (miralls) del tallant',
    ],
    completed: false,
  },
  {
    id: 'cleaning',
    phase: 2,
    title: 'Neteja manual o automàtica',
    description: 'Eliminació activa de la matèria orgànica (sang, saliva, teixits) amb detergent específic.',
    duration: '15-20 min (manual) / 45 min (automàtica)',
    products: ['Detergent enzimàtic', 'Cepills de diferents mides', 'Esponges no abrasives'],
    equipment: ['Bany ultrasònic', 'Termodesinfectador', 'EPIs: guants gruixuts, ulleres, bata'],
    criticalPoints: [
      'Obrir completament instruments articulats (tisores, alicates)',
      'Raspallar totes les superfícies, incloses les ranures',
      'Esmolar les fresses i netejar-les individualment',
      'Esbandida abundant amb aigua osmotitzada',
    ],
    completed: false,
  },
  {
    id: 'drying',
    phase: 3,
    title: 'Assecat complet',
    description: 'Eliminació total de la humitat per evitar la corrosió i garantir l\'eficàcia de l\'esterilització.',
    duration: '5-10 min',
    products: ['Draps sense pelussa', 'Aire comprimit estèril (opcional)'],
    equipment: ['Estació d\'assecat', 'Pistola d\'aire medicinal'],
    criticalPoints: [
      'Assecar l\'interior de cànules i tubs amb aire comprimit',
      'Comprovar absència de restes visibles de matèria',
      'Mai embossar instrumental humit',
    ],
    completed: false,
  },
  {
    id: 'inspection',
    phase: 4,
    title: 'Inspecció i selecció',
    description: 'Examen visual amb lupa de cada instrument per detectar danys, oxidació o restes. Classificació segons tipus.',
    duration: '5-15 min',
    products: ['Oli lubricant quirúrgic (per a articulats)'],
    equipment: ['Lupa amb llum', 'Taula d\'inspecció'],
    criticalPoints: [
      'Rebutjar instruments oxidats o amb tall defectuós',
      'Lubricar articulacions amb producte específic per a autoclau',
      'Separar per tipus (exploració, periodòncia, cirurgia)',
    ],
    completed: false,
  },
  {
    id: 'packaging',
    phase: 5,
    title: 'Embossat i segellat',
    description: 'Envasat en bosses autoadhesives amb indicador químic extern integrat per garantir l\'esterilitat posterior.',
    duration: '10-15 min',
    products: ['Bosses d\'esterilització autoadhesives', 'Indicadors interns', 'Tinta permanent'],
    equipment: ['Termosegelladora', 'Etiquetadora'],
    criticalPoints: [
      'Incloure indicador químic intern a cada bossa',
      'Deixar espai buit (min. 2 cm) per circulació de vapor',
      'Etiquetar: contingut, data d\'esterilització, caducitat',
      'Segellar sense arrugues ni punxades',
    ],
    completed: false,
  },
  {
    id: 'sterilization',
    phase: 6,
    title: 'Esterilització en autoclau',
    description: 'Procés tèrmic amb vapor d\'aigua saturat a pressió. Mètode de referència per a instrumental odontològic.',
    duration: '18 min a 134°C (cicle ràpid) / 25 min a 121°C',
    products: ['Aigua destil·lada per l\'autoclau'],
    equipment: ['Autoclau classe B', 'Imprès de registre de cicles'],
    criticalPoints: [
      'Cicle 134°C - 18 min per a instrumental quirúrgic (prions)',
      'No sobrecarregar la càmera (màx. 80% capacitat)',
      'Col·locar les bosses en posició vertical',
      'Verificar test físic (gràfic de cicle) en finalitzar',
    ],
    completed: false,
  },
  {
    id: 'quality-control',
    phase: 7,
    title: 'Control de qualitat',
    description: 'Verificació de l\'eficàcia del procés amb indicadors químics i biològics segons normativa.',
    duration: 'Diari/setmanal',
    products: ['Tira test Bowie-Dick (diària)', 'Indicador biològic Geobacillus (setmanal)'],
    equipment: ['Incubadora d\'espores', 'Registre documental'],
    criticalPoints: [
      'Test Bowie-Dick DIARI (primer cicle buit)',
      'Indicador biològic SETMANAL (control esporicida)',
      'Indicador químic per lot (classe 5/6)',
      'Registrar tot al Llibre d\'Esterilització',
    ],
    completed: false,
  },
  {
    id: 'storage',
    phase: 8,
    title: 'Emmagatzematge i distribució',
    description: 'Conservació en condicions controlades fins al seu ús. Caducitat: 6 mesos (bossa segellada) o immediata si s\'obre.',
    duration: 'Emmagatzematge',
    products: ['Carros d\'esterilització', 'Etiquetes FIFO'],
    equipment: ['Armari tancat, sec i ventilat'],
    criticalPoints: [
      'Mètode FIFO (First In, First Out)',
      'Mai utilitzar bossa mullada, oberta o caducada',
      'Manipular només amb les mans netes',
      'Registrar data d\'obertura al quiròfan',
    ],
    completed: false,
  },
];

interface InstrumentSterilizationProps {
  onComplete: (score: number, data: any) => void;
  isCompleted: boolean;
}

export function InstrumentSterilization({ onComplete, isCompleted }: InstrumentSterilizationProps) {
  const [steps, setSteps] = useState<SterilizationStep[]>(STERILIZATION_PROTOCOL);
  const [expandedStep, setExpandedStep] = useState<string | null>('pre-cleaning');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const toggleStep = (id: string) => {
    setSteps(prev => prev.map(s =>
      s.id === id ? { ...s, completed: !s.completed } : s
    ));
  };

  const completedSteps = steps.filter(s => s.completed).length;
  const progress = (completedSteps / steps.length) * 100;
  const canComplete = completedSteps === steps.length;

  // Preguntes de validació (mini-test)
  const validationQuestions = [
    {
      id: 'q1',
      question: 'Quin és el cicle estàndard d\'autoclau per a instrumental quirúrgic?',
      options: ['15 min a 121°C', '18 min a 134°C', '10 min a 100°C', '30 min a 150°C'],
      correct: 1,
    },
    {
      id: 'q2',
      question: 'Amb quina freqüència s\'ha de fer el test biològic (espores)?',
      options: ['Diàriament', 'Cada pacient', 'Setmanalment', 'Mensualment'],
      correct: 2,
    },
    {
      id: 'q3',
      question: 'Què passa si s\'embossa instrumental humit?',
      options: ['S\'esterilitza igual', 'Es pot fer malbé l\'embolcall i fallar l\'esterilització', 'Surt més net', 'Res important'],
      correct: 1,
    },
  ];

  const calculateScore = () => {
    const processScore = (completedSteps / steps.length) * 50; // 50% procés
    const testScore = validationQuestions.reduce((acc, q) => {
      return acc + (answers[q.id] === String(q.correct) ? (50 / validationQuestions.length) : 0);
    }, 0);
    return Math.round(processScore + testScore);
  };

  const handleComplete = () => {
    if (canComplete) {
      onComplete(calculateScore(), {
        stepsCompleted: completedSteps,
        totalSteps: steps.length,
        testAnswers: answers,
        timestamp: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Sparkles className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="font-bold text-emerald-900">RA2 - Esterilització de l'instrumental</h3>
            <p className="text-sm text-emerald-700 mt-1">
              Realitza el protocol complet d'esterilització en les 8 fases obligatòries. Cada fase ha de ser validada abans de passar a la següent.
            </p>
          </div>
        </div>
      </div>

      {/* Cadena d'esterilització visual */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex items-center gap-2 flex-wrap">
          {steps.map((step, idx) => (
            <div key={step.id} className="flex items-center gap-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  step.completed
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {idx + 1}
              </div>
              {idx < steps.length - 1 && (
                <ChevronRight className="w-4 h-4 text-slate-300" />
              )}
            </div>
          ))}
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-medium">Progrés</span>
            <span className="font-bold">{completedSteps}/{steps.length} fases</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div
              className="bg-emerald-500 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Fases detallades */}
      <div className="space-y-2">
        {steps.map((step) => (
          <div
            key={step.id}
            className={`border rounded-lg overflow-hidden transition-all ${
              step.completed
                ? 'border-emerald-300 bg-emerald-50/30'
                : 'border-slate-200 bg-white'
            }`}
          >
            <button
              onClick={() => setExpandedStep(expandedStep === step.id ? null : step.id)}
              className="w-full p-3 flex items-start gap-3 hover:bg-slate-50 transition-colors"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleStep(step.id);
                }}
                disabled={isCompleted}
                className="flex-shrink-0 mt-0.5"
              >
                {step.completed ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                ) : (
                  <Circle className="w-6 h-6 text-slate-400" />
                )}
              </button>
              <div className="flex-1 text-left">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                    FASE {step.phase}
                  </span>
                  <span className="font-medium text-slate-900">{step.title}</span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{step.description}</p>
              </div>
              <ChevronRight
                className={`w-5 h-5 text-slate-400 transition-transform flex-shrink-0 ${
                  expandedStep === step.id ? 'rotate-90' : ''
                }`}
              />
            </button>

            {expandedStep === step.id && (
              <div className="px-3 pb-3 pt-2 border-t border-slate-100 space-y-3">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="font-semibold text-slate-700 mb-1">⏱️ Durada</div>
                    <p className="text-slate-600">{step.duration}</p>
                  </div>
                  {step.products && (
                    <div>
                      <div className="font-semibold text-slate-700 mb-1">🧪 Productes</div>
                      <ul className="text-slate-600 space-y-0.5">
                        {step.products.map((p, i) => <li key={i}>• {p}</li>)}
                      </ul>
                    </div>
                  )}
                </div>

                {step.equipment && (
                  <div>
                    <div className="font-semibold text-slate-700 mb-1 text-sm">🔧 Equipament</div>
                    <ul className="text-sm text-slate-600 space-y-0.5">
                      {step.equipment.map((e, i) => <li key={i}>• {e}</li>)}
                    </ul>
                  </div>
                )}

                <div className="bg-amber-50 border border-amber-200 rounded p-3">
                  <div className="font-semibold text-amber-900 mb-1 text-sm flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" />
                    Punts crítics de control
                  </div>
                  <ul className="text-sm text-amber-800 space-y-0.5">
                    {step.criticalPoints.map((p, i) => <li key={i}>• {p}</li>)}
                  </ul>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Test de validació */}
      <div className="bg-white border-2 border-emerald-200 rounded-lg p-4">
        <h4 className="font-bold text-emerald-900 mb-3">📝 Test de validació de coneixements</h4>
        <div className="space-y-4">
          {validationQuestions.map((q) => (
            <div key={q.id} className="border-b border-slate-100 pb-3 last:border-0">
              <p className="font-medium text-slate-900 mb-2">{q.question}</p>
              <div className="space-y-1">
                {q.options.map((opt, i) => (
                  <label
                    key={i}
                    className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                      answers[q.id] === String(i)
                        ? 'bg-emerald-100 border border-emerald-300'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={i}
                      checked={answers[q.id] === String(i)}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      disabled={isCompleted}
                      className="accent-emerald-600"
                    />
                    <span className="text-sm text-slate-700">{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Botó de completar */}
      {canComplete ? (
        <button
          onClick={handleComplete}
          disabled={isCompleted}
          className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-2 px-4 rounded-lg font-medium hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50"
        >
          {isCompleted ? '✓ Protocol completat' : 'Validar protocol d\'esterilització'}
        </button>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center text-sm text-slate-600">
          Completa les <strong>{steps.length - completedSteps} fases pendents</strong> per validar el protocol.
        </div>
      )}

      {/* Criteris d'avaluació */}
      <details className="bg-white border border-slate-200 rounded-lg">
        <summary className="p-3 cursor-pointer font-medium text-slate-700 hover:bg-slate-50">
          📋 Criteris d'avaluació RA2 (MP 0732)
        </summary>
        <div className="p-4 pt-0 text-sm text-slate-600 space-y-1">
          <p>• 2.1 Enumera les vies d'entrada de microorganismes</p>
          <p>• 2.2 Classifica les mesures preventives</p>
          <p>• 2.3 Defineix neteja, desinfecció i esterilització</p>
          <p>• 2.4 Prepara els materials de barrera</p>
          <p>• 2.5 Neteja i desinfecta l'instrumental</p>
          <p>• 2.6 Efectua operacions d'embossament</p>
          <p>• 2.7 Esterilitza l'instrumental segons protocols</p>
          <p>• 2.8 Valora els resultats dels tests de control</p>
          <p>• 2.9 Valora l'ordre i la neteja en totes les fases</p>
        </div>
      </details>
    </div>
  );
}
