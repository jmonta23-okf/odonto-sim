/**
 * RA3 - Identifica actituds i estats emocionals en pacients
 * Criteris d'avaluació: 3.1 a 3.8
 * MP 0732 - Exploració de la cavitat oral
 * © 2026 Josep Montañà Piqué - CC BY-NC-SA 4.0
 */
import { useState } from 'react';
import { Heart, AlertCircle, CheckCircle2, Users, MessageCircle } from 'lucide-react';

interface PatientCase {
  id: string;
  name: string;
  age: number;
  context: string;
  avatar: string;
  emotionalState: 'ansietat' | 'por' | 'cooperador' | 'agressiu' | 'trist' | 'nerviós_infantil';
  observableSigns: string[];
  recommendedApproach: string[];
  contraindicated: string[];
}

const PATIENT_CASES: PatientCase[] = [
  {
    id: 'case-1',
    name: 'Marta Puig',
    age: 34,
    context: 'Primera visita a la clínica després d\'una mala experiència prèvia en una altra consulta. Ve per una neteja rutinària però mostra signes clars d\'ansietat.',
    avatar: '👩',
    emotionalState: 'ansietat',
    observableSigns: [
      'Mans fredes i sudoració palmar',
      'Respiració ràpida i superficial',
      'Evita contacte visual directe',
      'Pregunta repetidament sobre el dolor',
      'Tensió muscular a la mandíbula',
      'Mou les cames nerviosament',
    ],
    recommendedApproach: [
      'Explicar cada pas abans de fer-lo amb veu tranquil·la',
      'Permetre que faci preguntes i validar les seves pors',
      'Oferir senyals d\'aturada (aixecar la mà esquerra)',
      'Tècnica "tell-show-do": explicar, mostrar, fer',
      'Utilitzar música relaxant de fons',
      'Fer pauses freqüents si ho necessita',
    ],
    contraindicated: [
      'Minimitzar les seves pors ("no pateixis, no fa mal")',
      'Pressionar per acabar ràpid',
      'Iniciar el procediment sense avisar',
      'Utilitzar terminologia tècnica intimidatòria',
    ],
  },
  {
    id: 'case-2',
    name: 'Jordi Vidal',
    age: 8,
    context: 'Primera visita al dentista. Ve acompanyat de la mare. Ha sentit històries d\'altres nens i té por del "pinxo" (l\'agulla).',
    avatar: '👦',
    emotionalState: 'nerviós_infantil',
    observableSigns: [
      'S\'amaga darrere la mare',
      'Plora o està a punt de plorar',
      'Pregunta "em farà mal?"',
      'Aferra la mà de la mare',
      'Mira amb desconfiança l\'instrumental',
    ],
    recommendedApproach: [
      'Parlar directament amb ell, ajupint-se a la seva alçada',
      'Utilitzar llenguatge infantil adaptat (el "mirall màgic", el "raspall de dents màgic")',
      'Permetre que toqui alguns instruments no perillosos',
      'Reforç positiu constant ("molt bé campió!")',
      'Utilitzar distracció (vídeos al sostre, joguines)',
      'Donar-li control sobre alguna cosa (el got d\'aigua)',
    ],
    contraindicated: [
      'Amenaçar amb el "pinxo" si no es porta bé',
      'Dir mentides ("no notaràs res")',
      'Separar-lo bruscament de la mare',
      'Fer comentaris negatius davant d\'ell',
      'Rendir-se al primer plor i posposar el tractament',
    ],
  },
  {
    id: 'case-3',
    name: 'Antoni Serra',
    age: 72,
    context: 'Pacient gran que ve per a una extracció. Porta audiòfon i té dificultats de comprensió. Està trist perquè li han dit que ha de perdre les dents que li queden.',
    avatar: '👴',
    emotionalState: 'trist',
    observableSigns: [
      'Mirada baixa, espatlles caigudes',
      'Parla poc i amb veu apagada',
      'Expressa "tant se val" o "no té remei"',
      'Mostra resignació',
      'Dificultats per sentir i comprendre',
    ],
    recommendedApproach: [
      'Parlar de front, clarament i sense cridar',
      'Donar temps per processar la informació',
      'Validar les seves emocions ("entenc que li sàpiga greu")',
      'Explicar les alternatives (pròtesi, implants)',
      'Involucrar-lo en les decisions',
      'Donar-li informació per escrit per revisar a casa',
    ],
    contraindicated: [
      'Tractar-lo com a un nen',
      'Ignorar les seves emocions',
      'Prendre decisions sense consultar-li',
      'Pressionar amb presses',
    ],
  },
  {
    id: 'case-4',
    name: 'Carla Font',
    age: 45,
    context: 'Pacient que ve amb urgència per dolor intens. Ha tingut una discussió al treball i arriba alterada i amb poca paciència.',
    avatar: '👩‍🦰',
    emotionalState: 'agressiu',
    observableSigns: [
      'To de veu elevat i queixós',
      'Impaciència visible (mira el rellotge)',
      'Critica el temps d\'espera',
      'Fa comentaris irònics',
      'Postura corporal tensa i desafiadora',
    ],
    recommendedApproach: [
      'Mantenir la calma i no prendre\'s les crítiques personalment',
      'Validar la seva frustració ("entenc que hagi d\'esperar")',
      'Ser eficient i professional',
      'Explicar els temps amb transparència',
      'Oferir opcions quan sigui possible',
      'Centrar-se en resoldre el seu problema (dolor)',
    ],
    contraindicated: [
      'Respondre amb agressivitat',
      'Entrar en discussions personals',
      'Ignorar les seves queixes',
      'Fer comentaris defensius',
    ],
  },
];

interface PatientEmotionalStateProps {
  onComplete: (score: number, data: any) => void;
  isCompleted: boolean;
}

export function PatientEmotionalState({ onComplete, isCompleted }: PatientEmotionalStateProps) {
  const [currentCaseIdx, setCurrentCaseIdx] = useState(0);
  const [selectedSigns, setSelectedSigns] = useState<Record<string, string[]>>({});
  const [selectedApproaches, setSelectedApproaches] = useState<Record<string, string[]>>({});
  const [casesCompleted, setCasesCompleted] = useState<string[]>([]);

  const currentCase = PATIENT_CASES[currentCaseIdx];

  const toggleSign = (sign: string) => {
    const current = selectedSigns[currentCase.id] || [];
    const updated = current.includes(sign)
      ? current.filter(s => s !== sign)
      : [...current, sign];
    setSelectedSigns({ ...selectedSigns, [currentCase.id]: updated });
  };

  const toggleApproach = (approach: string) => {
    const current = selectedApproaches[currentCase.id] || [];
    const updated = current.includes(approach)
      ? current.filter(a => a !== approach)
      : [...current, approach];
    setSelectedApproaches({ ...selectedApproaches, [currentCase.id]: updated });
  };

  const validateCase = () => {
    const signs = selectedSigns[currentCase.id] || [];
    const approaches = selectedApproaches[currentCase.id] || [];
    const correctSigns = signs.filter(s => currentCase.observableSigns.includes(s)).length;
    const correctApproaches = approaches.filter(a => currentCase.recommendedApproach.includes(a)).length;
    const incorrectApproaches = approaches.filter(a => currentCase.contraindicated.includes(a)).length;

    return {
      signsScore: (correctSigns / currentCase.observableSigns.length) * 50,
      approachesScore: (correctApproaches / currentCase.recommendedApproach.length) * 50,
      penalty: incorrectApproaches * 10,
    };
  };

  const handleValidateCase = () => {
    if (!casesCompleted.includes(currentCase.id)) {
      setCasesCompleted([...casesCompleted, currentCase.id]);
    }
  };

  const allCasesCompleted = casesCompleted.length === PATIENT_CASES.length;

  const calculateScore = () => {
    let totalScore = 0;
    casesCompleted.forEach(caseId => {
      const c = PATIENT_CASES.find(p => p.id === caseId);
      if (c) {
        const signs = selectedSigns[caseId] || [];
        const approaches = selectedApproaches[caseId] || [];
        const correctSigns = signs.filter(s => c.observableSigns.includes(s)).length;
        const correctApproaches = approaches.filter(a => c.recommendedApproach.includes(a)).length;
        const incorrect = approaches.filter(a => c.contraindicated.includes(a)).length;
        const score = (correctSigns / c.observableSigns.length) * 50 +
                      (correctApproaches / c.recommendedApproach.length) * 50 -
                      (incorrect * 10);
        totalScore += Math.max(0, score);
      }
    });
    return Math.round(totalScore / PATIENT_CASES.length);
  };

  const handleComplete = () => {
    if (allCasesCompleted) {
      onComplete(calculateScore(), {
        casesCompleted: casesCompleted.length,
        totalCases: PATIENT_CASES.length,
        score: calculateScore(),
        timestamp: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Heart className="w-6 h-6 text-pink-600 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="font-bold text-pink-900">RA3 - Identificació d'estats emocionals</h3>
            <p className="text-sm text-pink-700 mt-1">
              Analitza els signes observables de cada pacient i selecciona l'estratègia comunicativa més adequada.
              Has de completar els <strong>4 casos clínics</strong> per validar aquesta fase.
            </p>
          </div>
        </div>
      </div>

      {/* Selector de casos */}
      <div className="grid grid-cols-4 gap-2">
        {PATIENT_CASES.map((c, idx) => (
          <button
            key={c.id}
            onClick={() => setCurrentCaseIdx(idx)}
            className={`p-3 rounded-lg border-2 transition-all ${
              currentCaseIdx === idx
                ? 'border-pink-500 bg-pink-50'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="text-2xl mb-1">{c.avatar}</div>
            <div className="text-xs font-medium text-slate-900 truncate">{c.name}</div>
            <div className="text-xs text-slate-500">{c.age} anys</div>
            {casesCompleted.includes(c.id) && (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto mt-1" />
            )}
          </button>
        ))}
      </div>

      {/* Cas actual */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex items-start gap-4 mb-4">
          <div className="text-5xl">{currentCase.avatar}</div>
          <div className="flex-1">
            <h4 className="font-bold text-slate-900 text-lg">{currentCase.name}, {currentCase.age} anys</h4>
            <p className="text-sm text-slate-600 mt-1">{currentCase.context}</p>
          </div>
        </div>

        {/* Pas 1: Signes observables */}
        <div className="border-t border-slate-100 pt-4 mt-4">
          <h5 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600" />
            Pas 1: Quins signes emocionals observes? (selecciona tots els que creguis)
          </h5>
          <div className="grid grid-cols-2 gap-2">
            {currentCase.observableSigns.map((sign, i) => (
              <label
                key={i}
                className={`flex items-start gap-2 p-2 rounded cursor-pointer border transition-all ${
                  (selectedSigns[currentCase.id] || []).includes(sign)
                    ? 'bg-blue-50 border-blue-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={(selectedSigns[currentCase.id] || []).includes(sign)}
                  onChange={() => toggleSign(sign)}
                  disabled={isCompleted}
                  className="mt-0.5 accent-blue-600"
                />
                <span className="text-sm text-slate-700">{sign}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Pas 2: Estratègia comunicativa */}
        <div className="border-t border-slate-100 pt-4 mt-4">
          <h5 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            Pas 2: Quines estratègies comunicatives utilitzaries?
          </h5>
          <div className="space-y-2">
            {[...currentCase.recommendedApproach, ...currentCase.contraindicated]
              .sort(() => 0.5 - Math.random())
              .slice(0, 8)
              .map((approach, i) => (
                <label
                  key={i}
                  className={`flex items-start gap-2 p-2 rounded cursor-pointer border transition-all ${
                    (selectedApproaches[currentCase.id] || []).includes(approach)
                      ? casesCompleted.includes(currentCase.id) && currentCase.contraindicated.includes(approach)
                        ? 'bg-red-50 border-red-300'
                        : casesCompleted.includes(currentCase.id) && currentCase.recommendedApproach.includes(approach)
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-emerald-50 border-emerald-300'
                      : casesCompleted.includes(currentCase.id) && currentCase.recommendedApproach.includes(approach)
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={(selectedApproaches[currentCase.id] || []).includes(approach)}
                    onChange={() => toggleApproach(approach)}
                    disabled={isCompleted || casesCompleted.includes(currentCase.id)}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <span className="text-sm text-slate-700">{approach}</span>
                </label>
              ))}
          </div>
        </div>

        {/* Botó validar cas */}
        <div className="mt-4">
          {!casesCompleted.includes(currentCase.id) ? (
            <button
              onClick={handleValidateCase}
              disabled={!selectedSigns[currentCase.id]?.length || !selectedApproaches[currentCase.id]?.length}
              className="w-full bg-pink-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Validar aquest cas
            </button>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              <div className="flex items-center gap-2 text-emerald-700 mb-2">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-semibold">Cas validat! Revisa les teves respostes:</span>
              </div>
              {(() => {
                const validation = validateCase();
                return (
                  <div className="text-sm space-y-1">
                    <p>✓ Signes identificats: <strong>{Math.round(validation.signsScore)}%</strong></p>
                    <p>✓ Estratègies adequades: <strong>{Math.round(validation.approachesScore)}%</strong></p>
                    {validation.penalty > 0 && (
                      <p className="text-red-600">⚠️ Penalització per estratègies inadequades: -{validation.penalty} punts</p>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Botó final */}
      {allCasesCompleted ? (
        <button
          onClick={handleComplete}
          disabled={isCompleted}
          className="w-full bg-gradient-to-r from-pink-600 to-rose-600 text-white py-2 px-4 rounded-lg font-medium hover:from-pink-700 hover:to-rose-700 disabled:opacity-50"
        >
          {isCompleted ? '✓ Fase completada' : `Validar identificació emocional (Nota: ${calculateScore()}%)`}
        </button>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center text-sm text-slate-600">
          <Users className="w-4 h-4 inline mr-1" />
          Casos completats: <strong>{casesCompleted.length}/{PATIENT_CASES.length}</strong>
        </div>
      )}

      {/* Criteris d'avaluació */}
      <details className="bg-white border border-slate-200 rounded-lg">
        <summary className="p-3 cursor-pointer font-medium text-slate-700 hover:bg-slate-50">
          📋 Criteris d'avaluació RA3 (MP 0732)
        </summary>
        <div className="p-4 pt-0 text-sm text-slate-600 space-y-1">
          <p>• 3.1 Descriu actituds i estats emocionals lligats a l'atenció bucodental</p>
          <p>• 3.2 Descriu tècniques comunicatives en el procés d'informació</p>
          <p>• 3.3 Selecciona la tècnica comunicativa segons actituds i estats emocionals</p>
          <p>• 3.4 Descriu el perfil psicològic dels nens i preadolescents</p>
          <p>• 3.5 Descriu les característiques psicològiques dels adults</p>
          <p>• 3.6 Descriu el perfil psicològic de les persones d'edat avançada</p>
          <p>• 3.7 Selecciona actuacions de suport psicològic a persones amb discapacitat</p>
          <p>• 3.8 Valora l'interès per atendre les necessitats dels usuaris</p>
        </div>
      </details>
    </div>
  );
}
