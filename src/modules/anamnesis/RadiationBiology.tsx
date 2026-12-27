/**
 * RadiationBiology.tsx
 * Efectes biològics de les radiacions ionitzants
 * 
 * Resultats d'Aprenentatge coberts:
 * - RA6 (0732) - Criteri 6.1 (Identifica els efectes biològics)
 * 
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */

import { useState } from 'react';
import { Atom, Dna } from 'lucide-react';

interface RadiationBiologyProps {
  onComplete: () => void;
}

type TheorySection = 
  | 'radiolisi' 
  | 'dna_damage' 
  | 'deterministic' 
  | 'stochastic' 
  | 'bergonie' 
  | 'doses';

const SECTIONS: { id: TheorySection; title: string; icon: string }[] = [
  { id: 'radiolisi', title: 'Radiòlisi de l\'aigua', icon: '💧' },
  { id: 'dna_damage', title: 'Dany a l\'ADN', icon: '🧬' },
  { id: 'deterministic', title: 'Efectes deterministes', icon: '⚠️' },
  { id: 'stochastic', title: 'Efectes estocàstics', icon: '🎲' },
  { id: 'bergonie', title: 'Llei de Bergonié i Tribondeau', icon: '📜' },
  { id: 'doses', title: 'Dosis en radiologia dental', icon: '📊' },
];

interface BiologyQuizQuestion {
  id: string;
  pregunta: string;
  opcions: string[];
  respostaCorrecta: string;
  feedback: string;
}

const BIOLOGY_QUIZ: BiologyQuizQuestion[] = [
  {
    id: 'bq1',
    pregunta: 'En la radiació de baixa LET (raigs X), quin tipus de dany a l\'ADN predomina?',
    opcions: [
      'Dany directe (ionització de l\'ADN)',
      'Dany indirecte per radicals lliures (radiòlisi de l\'aigua)',
      'Dany tèrmic',
      'No produeix cap dany a l\'ADN',
    ],
    respostaCorrecta: 'Dany indirecte per radicals lliures (radiòlisi de l\'aigua)',
    feedback:
      'Al voltant del 70 % del dany biològic per raigs X és indirecte: la ionització de l\'aigua genera radicals lliures (sobretot OH·) que ataquen l\'ADN.',
  },
  {
    id: 'bq2',
    pregunta: 'Quin efecte es caracteritza per no tenir un llindar de dosi i perquè la probabilitat augmenta amb la dosi (no la gravetat)?',
    opcions: ['Efecte determinista', 'Efecte estocàstic', 'Efecte tèrmic', 'Efecte mecànic'],
    respostaCorrecta: 'Efecte estocàstic',
    feedback:
      'Els efectes estocàstics (p. ex. càncer induït per radiació) no tenen llindar: la probabilitat és proporcional a la dosi i la gravetat no en depèn. Els deterministes tenen llindar i la gravetat augmenta amb la dosi.',
  },
  {
    id: 'bq3',
    pregunta: 'Segons la llei de Bergonié i Tribondeau, quines cèl·lules són més radiosensibles?',
    opcions: [
      'Les cèl·lules diferenciades i en repòs',
      'Les cèl·lules indiferenciades i amb alta activitat mitòtica',
      'Les cèl·lules anucleades',
      'Les cèl·lules adultes madures',
    ],
    respostaCorrecta: 'Les cèl·lules indiferenciades i amb alta activitat mitòtica',
    feedback:
      'La radiosensibilitat augmenta amb l\'activitat mitòtica i amb la manca de diferenciació: teixits com la medul·la òssia, la mucosa oral o les gònades són més radiosensibles.',
  },
  {
    id: 'bq4',
    pregunta: 'Una periapical digital (≈ 5 μSv) respecte d\'una TC de tòrax (≈ 7.000 μSv) representa aproximadament...',
    opcions: [
      'Unes 1.400 vegades menys de dosi',
      'Aproximadament la mateixa dosi',
      'Unes 10 vegades menys de dosi',
      'Unes 1.000.000 de vegades menys de dosi',
    ],
    respostaCorrecta: 'Unes 1.400 vegades menys de dosi',
    feedback:
      '7.000 / 5 = 1.400. La radiologia dental intraoral és una de les pràctiques radiològiques de menor dosi (≈ 1 dia de fons natural).',
  },
];

export function RadiationBiology({ onComplete }: RadiationBiologyProps) {
  const [currentSection, setCurrentSection] = useState<TheorySection>('radiolisi');
  const [completed, setCompleted] = useState<Set<TheorySection>>(new Set());
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  const markAsRead = (section: TheorySection) => {
    setCompleted(prev => new Set([...prev, section]));
  };

  const handleQuizAnswer = (questionId: string, answer: string) => {
    setQuizAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const allCompleted = completed.size === SECTIONS.length;
  const quizCompleted = Object.keys(quizAnswers).length === BIOLOGY_QUIZ.length;
  const correctAnswers = BIOLOGY_QUIZ.filter(q => quizAnswers[q.id] === q.respostaCorrecta).length;
  const passingScore = Math.ceil(BIOLOGY_QUIZ.length * 0.75); // ≥ 75 % (3 de 4)
  const quizPassed = correctAnswers >= passingScore;

  const handleComplete = () => {
    if (allCompleted && quizCompleted && quizPassed) {
      onComplete();
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Capçalera */}
      <div className="bg-gradient-to-r from-cyan-600 to-cyan-800 text-white p-6 rounded-lg shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <Atom className="w-8 h-8" />
          <h2 className="text-2xl font-bold">🧬 Biologia de la Radiació</h2>
        </div>
        <p className="text-cyan-100 text-sm">
          Efectes biològics de les radiacions ionitzants (RA6.1)
        </p>
        <div className="mt-3 flex items-center gap-2">
          <div className="text-sm">Progrés: {completed.size}/{SECTIONS.length}</div>
          <div className="flex-1 bg-white/20 rounded-full h-2 overflow-hidden max-w-xs">
            <div 
              className="bg-white h-full rounded-full transition-all"
              style={{ width: `${(completed.size / SECTIONS.length) * 100}%` }}
            />
          </div>
        </div>
      </div>
      
      {/* Navegació de seccions */}
      <div className="flex gap-2 flex-wrap">
        {SECTIONS.map(section => (
          <button
            key={section.id}
            onClick={() => setCurrentSection(section.id)}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              currentSection === section.id
                ? 'bg-cyan-600 text-white'
                : completed.has(section.id)
                ? 'bg-green-100 text-green-800 hover:bg-green-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <span className="mr-1">{section.icon}</span>
            {section.title}
            {completed.has(section.id) && <span className="ml-1">✓</span>}
          </button>
        ))}
      </div>
      
      {/* Contingut de la secció actual */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        {currentSection === 'radiolisi' && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">💧 Radiòlisi de l'aigua</h3>
            <p className="text-gray-700">
              Quan els raigs X travessen els teixits vius, interactuen principalment amb l'aigua 
              (que constitueix el <strong>70-80% del cos humà</strong>), produint radicals lliures 
              que poden danyar les cèl·lules.
            </p>
            
            <div className="bg-cyan-50 p-4 rounded-lg border border-cyan-200">
              <h4 className="font-bold text-cyan-900 mb-2">Reaccions químiques:</h4>
              <div className="font-mono text-sm space-y-1 text-cyan-800">
                <p>H₂O + radiació → H₂O⁺ + e⁻</p>
                <p>H₂O⁺ → H⁺ + •OH <span className="text-xs">(radical hidroxil)</span></p>
                <p>H₂O + e⁻ → •OH⁻ + •H <span className="text-xs">(radical hidrogen)</span></p>
              </div>
            </div>
            
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <h4 className="font-bold text-yellow-900 mb-2">⚠️ Importància clínica:</h4>
              <ul className="list-disc list-inside text-sm text-yellow-800 space-y-1">
                <li>El <strong>70%</strong> del dany biològic per radiació és <strong>indirecte</strong> (via radicals lliures)</li>
                <li>Els radicals •OH són els més reactius i perillosos</li>
                <li>Pot produir trencaments de l'ADN a distància del punt d'impacte</li>
              </ul>
            </div>
            
            <button
              onClick={() => markAsRead('radiolisi')}
              className="w-full py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-medium"
            >
              ✓ Marcar com llegit
            </button>
          </div>
        )}
        
        {currentSection === 'dna_damage' && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">🧬 Dany a l'ADN</h3>
            <p className="text-gray-700">
              L'ADN és la molècula més crítica afectada per la radiació ionitzant. 
              Els danys poden ser:
            </p>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <Dna className="w-8 h-8 text-blue-600 mb-2" />
                <h4 className="font-bold text-blue-900 mb-2">Trencament cadena simple</h4>
                <p className="text-sm text-blue-800">
                  Més freqüent però més fàcil de reparar. Les enzims de reparació de l'ADN 
                  poden corregir-lo utilitzant la cadena complementària com a plantilla.
                </p>
              </div>
              
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <Dna className="w-8 h-8 text-red-600 mb-2" />
                <h4 className="font-bold text-red-900 mb-2">Trencament doble cadena</h4>
                <p className="text-sm text-red-800">
                  Més greu. Pot provocar <strong>mutacions</strong>, <strong>aberracions cromosòmiques</strong> 
                  o mort cel·lular si no es repara correctament.
                </p>
              </div>
            </div>
            
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <h4 className="font-bold text-purple-900 mb-2">🎯 Tipus de dany:</h4>
              <ul className="list-disc list-inside text-sm text-purple-800 space-y-1">
                <li><strong>Dany directe:</strong> La radiació impacta directament sobre l'ADN (30%)</li>
                <li><strong>Dany indirecte:</strong> Radicals lliures ataquen l'ADN (70%)</li>
                <li><strong>Reparació errònia:</strong> Pot conduir a mutacions (efecte estocàstic)</li>
                <li><strong>No reparació:</strong> Mort cel·lular (efecte determinista)</li>
              </ul>
            </div>
            
            <button
              onClick={() => markAsRead('dna_damage')}
              className="w-full py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-medium"
            >
              ✓ Marcar com llegit
            </button>
          </div>
        )}
        
        {currentSection === 'deterministic' && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">⚠️ Efectes Deterministes</h3>
            <p className="text-gray-700">
              Són efectes <strong>previsibles</strong> que apareixen quan se supera un 
              <strong> llindar de dosi</strong>. La gravetat augmenta amb la dosi.
            </p>
            
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="bg-red-100">
                    <th className="border border-red-300 px-3 py-2 text-left text-sm">Efecte</th>
                    <th className="border border-red-300 px-3 py-2 text-left text-sm">Llindar (Gy)</th>
                    <th className="border border-red-300 px-3 py-2 text-left text-sm">Temps aparició</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  <tr>
                    <td className="border border-red-300 px-3 py-2">Eritema cutani</td>
                    <td className="border border-red-300 px-3 py-2">2 Gy</td>
                    <td className="border border-red-300 px-3 py-2">Hores/dies</td>
                  </tr>
                  <tr className="bg-red-50">
                    <td className="border border-red-300 px-3 py-2">Epilació (caiguda cabell)</td>
                    <td className="border border-red-300 px-3 py-2">3 Gy</td>
                    <td className="border border-red-300 px-3 py-2">2-3 setmanes</td>
                  </tr>
                  <tr>
                    <td className="border border-red-300 px-3 py-2">Cataractes</td>
                    <td className="border border-red-300 px-3 py-2">5 Gy</td>
                    <td className="border border-red-300 px-3 py-2">Mesos/anys</td>
                  </tr>
                  <tr className="bg-red-50">
                    <td className="border border-red-300 px-3 py-2">Esterilitat temporal</td>
                    <td className="border border-red-300 px-3 py-2">0.15 Gy (home)</td>
                    <td className="border border-red-300 px-3 py-2">Setmanes</td>
                  </tr>
                  <tr>
                    <td className="border border-red-300 px-3 py-2">Síndrome aguda radiació</td>
                    <td className="border border-red-300 px-3 py-2">1 Gy (tot cos)</td>
                    <td className="border border-red-300 px-3 py-2">Hores/dies</td>
                  </tr>
                </tbody>
              </table>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-green-800">
                <strong>✅ En radiologia dental:</strong> Les dosis són tan baixes que els efectes 
                deterministes <strong>no apareixen mai</strong>. Les dosis màximes són 
                aproximadament <strong>0.005 mSv</strong> per radiografia periapical, molt per sota 
                dels llindars.
              </p>
            </div>
            
            <button
              onClick={() => markAsRead('deterministic')}
              className="w-full py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-medium"
            >
              ✓ Marcar com llegit
            </button>
          </div>
        )}
        
        {currentSection === 'stochastic' && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">🎲 Efectes Estocàstics</h3>
            <p className="text-gray-700">
              Són efectes <strong>probabilístics</strong> sense llindar conegut. La <strong>probabilitat</strong> 
              d'aparició augmenta amb la dosi, però no la gravetat.
            </p>
            
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <h4 className="font-bold text-orange-900 mb-2">🎯 Característiques:</h4>
              <ul className="list-disc list-inside text-sm text-orange-800 space-y-1">
                <li><strong>Sense llindar:</strong> Qualsevol dosi pot produir-los (model LNT)</li>
                <li><strong>Probabilístics:</strong> La probabilitat augmenta amb la dosi</li>
                <li><strong>Gravetat independent:</strong> El càncer provocat per 1 mSv és igual de greu que el de 100 mSv</li>
                <li><strong>Llarg termini:</strong> Anys o dècades després de l'exposició</li>
              </ul>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <h4 className="font-bold text-red-900 mb-2">🎗️ Càncer radioinduït</h4>
                <p className="text-sm text-red-800">
                  Leucèmia, càncer de tiroide, mama, pulmó. Latència de 5-30 anys.
                </p>
              </div>
              
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <h4 className="font-bold text-purple-900 mb-2">👶 Efectes hereditaris</h4>
                <p className="text-sm text-purple-800">
                  Mutacions en cèl·lules germinals que es transmeten a la descendència.
                </p>
              </div>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="font-bold text-blue-900 mb-2">📊 Model LNT (Linear No-Threshold):</h4>
              <p className="text-sm text-blue-800">
                La <strong>ICRP</strong> (Comissió Internacional de Protecció Radiològica) assumeix que 
                <strong> tota dosi per petita que sigui comporta un risc</strong>. Per això el principi 
                <strong> ALARA</strong> és fonamental.
              </p>
            </div>
            
            <button
              onClick={() => markAsRead('stochastic')}
              className="w-full py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-medium"
            >
              ✓ Marcar com llegit
            </button>
          </div>
        )}
        
        {currentSection === 'bergonie' && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">📜 Llei de Bergonié i Tribondeau (1906)</h3>
            <p className="text-gray-700">
              Les cèl·lules són <strong>més radiosensibles</strong> quan tenen les següents característiques:
            </p>
            
            <div className="bg-yellow-50 p-6 rounded-lg border-2 border-yellow-300">
              <ol className="list-decimal list-inside space-y-3 text-gray-800">
                <li className="text-lg">
                  <strong>Alta activitat mitòtica</strong>
                  <p className="text-sm ml-6 text-gray-600">(es divideixen freqüentment)</p>
                </li>
                <li className="text-lg">
                  <strong>Fase de divisió llarga</strong>
                  <p className="text-sm ml-6 text-gray-600">(estan en mitosi molt temps)</p>
                </li>
                <li className="text-lg">
                  <strong>Morfologia i funció no especialitzades</strong>
                  <p className="text-sm ml-6 text-gray-600">(cèl·lules indiferenciades)</p>
                </li>
              </ol>
            </div>
            
            <h4 className="font-bold text-gray-900 mt-6 mb-3">🔬 Aplicació clínica:</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <h5 className="font-bold text-red-900 mb-2">🔴 ALTA RADIOSSENSIBILITAT</h5>
                <ul className="text-sm text-red-800 space-y-1">
                  <li>• Limfòcits</li>
                  <li>• Cèl·lules hematopoètiques</li>
                  <li>• Cèl·lules germinals</li>
                  <li>• Epiteli intestinal</li>
                  <li><strong>• Embrió/fetus</strong></li>
                </ul>
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <h5 className="font-bold text-green-900 mb-2">🟢 BAIXA RADIOSSENSIBILITAT</h5>
                <ul className="text-sm text-green-800 space-y-1">
                  <li>• Neurones</li>
                  <li>• Cèl·lules musculars</li>
                  <li>• Teixit ossi madur</li>
                  <li>• Esmalt dental</li>
                  <li>• Cèl·lules adiposes</li>
                </ul>
              </div>
            </div>
            
            <div className="bg-pink-50 p-4 rounded-lg border-2 border-pink-300">
              <p className="text-sm text-pink-900">
                <strong>🤰 Per què NO es fan radiografies en el 1r trimestre d'embaràs?</strong><br/>
                L'embrió en fase d'organogènesi (setmanes 2-8) té <strong>cèl·lules amb alta 
                activitat mitòtica i indiferenciades</strong>, especialment sensibles. 
                Risc de malformacions o avortament espontani.
              </p>
            </div>
            
            <button
              onClick={() => markAsRead('bergonie')}
              className="w-full py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-medium"
            >
              ✓ Marcar com llegit
            </button>
          </div>
        )}
        
        {currentSection === 'doses' && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">📊 Dosis en radiologia dental</h3>
            <p className="text-gray-700">
              Comparativa de dosis efectives (en microSieverts, μSv):
            </p>
            
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-cyan-100">
                    <th className="border border-cyan-300 px-3 py-2 text-left">Font d'exposició</th>
                    <th className="border border-cyan-300 px-3 py-2 text-right">Dosi (μSv)</th>
                    <th className="border border-cyan-300 px-3 py-2 text-right">Equivalència</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-cyan-300 px-3 py-2">Radiació de fons (1 dia)</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold">8 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">Base</td>
                  </tr>
                  <tr className="bg-green-50">
                    <td className="border border-cyan-300 px-3 py-2"><strong>RX periapical digital</strong></td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold text-green-700">5 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">&lt; 1 dia (~0,6 dies de fons)</td>
                  </tr>
                  <tr>
                    <td className="border border-cyan-300 px-3 py-2">Aleta de mossegada</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold">5 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">~1 dia de fons</td>
                  </tr>
                  <tr>
                    <td className="border border-cyan-300 px-3 py-2">Ortopantomografia (OPG)</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold">20 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">~3 dies de fons</td>
                  </tr>
                  <tr>
                    <td className="border border-cyan-300 px-3 py-2">CBCT (petit volum)</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold">50 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">~6 dies de fons</td>
                  </tr>
                  <tr className="bg-yellow-50">
                    <td className="border border-cyan-300 px-3 py-2">Vol transatlàntic (BCN-NYC)</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold">60 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">~8 dies de fons</td>
                  </tr>
                  <tr>
                    <td className="border border-cyan-300 px-3 py-2">TC tòrax</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold">7000 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">~2 anys de fons</td>
                  </tr>
                  <tr className="bg-red-50">
                    <td className="border border-cyan-300 px-3 py-2 font-bold">Dosi anual límit públic</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold text-red-700">1000 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">Reglamentari</td>
                  </tr>
                  <tr className="bg-red-50">
                    <td className="border border-cyan-300 px-3 py-2 font-bold">Dosi anual límit treballador</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right font-bold text-red-700">20000 μSv</td>
                    <td className="border border-cyan-300 px-3 py-2 text-right">Reglamentari</td>
                  </tr>
                </tbody>
              </table>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg border-2 border-green-300">
              <p className="text-sm text-green-900">
                <strong>✅ Conclusió:</strong> La radiologia dental intraoral produeix dosis 
                <strong> extremadament baixes</strong>, equivalents a <strong>menys d'un dia</strong> 
                d'exposició natural al fons. Això no justifica relaxar les mesures de protecció 
                (principi ALARA).
              </p>
            </div>
            
            <button
              onClick={() => markAsRead('doses')}
              className="w-full py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-medium"
            >
              ✓ Marcar com llegit
            </button>
          </div>
        )}
      </div>
      
      {/* Test de comprensió */}
      <div className="bg-white p-6 rounded-lg shadow border-2 border-cyan-200">
        <h3 className="font-bold text-gray-900 mb-4">
          Test de comprensió ({BIOLOGY_QUIZ.length} preguntes · cal {passingScore}/{BIOLOGY_QUIZ.length} per superar-lo)
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          Respon les preguntes per demostrar que has assimilat els efectes biològics de la radiació.
        </p>

        <div className="space-y-6">
          {BIOLOGY_QUIZ.map((q, idx) => (
            <div key={q.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <p className="font-medium text-gray-900 mb-3 text-base">
                <span className="text-cyan-600 font-bold">{idx + 1}.</span> {q.pregunta}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.opcions.map((opcio) => {
                  const isAnswered = quizAnswers[q.id] !== undefined;
                  const isSelected = quizAnswers[q.id] === opcio;
                  const isCorrect = isAnswered && opcio === q.respostaCorrecta;
                  const isWrong = isSelected && opcio !== q.respostaCorrecta;
                  return (
                    <button
                      key={opcio}
                      onClick={() => handleQuizAnswer(q.id, opcio)}
                      disabled={isAnswered}
                      className={`p-3 text-sm rounded-lg border-2 transition-all text-left font-medium ${
                        isCorrect
                          ? 'bg-green-100 border-green-500 text-green-900'
                          : isWrong
                          ? 'bg-red-100 border-red-500 text-red-900'
                          : 'bg-white border-gray-300 text-gray-900 hover:border-cyan-400 hover:bg-cyan-50'
                      } ${isAnswered ? 'cursor-default' : 'cursor-pointer'}`}
                    >
                      {opcio}
                      {isCorrect && ' ✓'}
                      {isWrong && ' ✗'}
                    </button>
                  );
                })}
              </div>
              {quizAnswers[q.id] !== undefined && (
                <div className="mt-3 p-3 rounded-lg bg-white border border-gray-200 text-sm">
                  <p className={`font-bold ${quizAnswers[q.id] === q.respostaCorrecta ? 'text-green-700' : 'text-red-700'}`}>
                    {quizAnswers[q.id] === q.respostaCorrecta
                      ? '✅ Correcte!'
                      : `❌ Incorrecte. La resposta correcta és: ${q.respostaCorrecta}`}
                  </p>
                  <p className="text-xs text-gray-700 mt-1">{q.feedback}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {quizCompleted && (
          <div className={`mt-6 p-4 rounded-lg ${
            quizPassed ? 'bg-green-100 border-2 border-green-400' : 'bg-red-100 border-2 border-red-400'
          }`}>
            <p className="font-bold text-lg">
              Resultat: {correctAnswers}/{BIOLOGY_QUIZ.length} correctes ({Math.round((correctAnswers / BIOLOGY_QUIZ.length) * 100)}%)
              — {quizPassed ? '✅ APTE' : `❌ NO APTE (cal ${passingScore}/${BIOLOGY_QUIZ.length})`}
            </p>
            {!quizPassed && (
              <button
                onClick={() => setQuizAnswers({})}
                className="mt-3 px-4 py-2 rounded-lg bg-white border border-red-300 text-red-800 font-medium hover:bg-red-50"
              >
                Tornar a respondre el test
              </button>
            )}
          </div>
        )}
      </div>

      {/* Botó final */}
      <div className="flex justify-end">
        <button
          onClick={handleComplete}
          disabled={!(allCompleted && quizCompleted && quizPassed)}
          className={`px-6 py-3 rounded-lg font-medium transition-colors ${
            allCompleted && quizCompleted && quizPassed
              ? 'bg-cyan-600 text-white hover:bg-cyan-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {allCompleted && quizCompleted && quizPassed
            ? '✓ Completar mòdul teòric'
            : !allCompleted
            ? `Falten ${SECTIONS.length - completed.size} seccions`
            : !quizCompleted
            ? `Cal respondre el test (${Object.keys(quizAnswers).length}/${BIOLOGY_QUIZ.length})`
            : `Test no superat: ${correctAnswers}/${BIOLOGY_QUIZ.length} (cal ${passingScore})`}
        </button>
      </div>
      
      {/* Nota pedagògica */}
      <div className="bg-cyan-50 border border-cyan-200 rounded p-4 text-sm text-cyan-900">
        <p className="font-bold mb-1">📚 Nota curricular:</p>
        <p>
          <strong>RA6.1:</strong> Identifica els efectes biològics de les radiacions ionitzants.<br/>
          La comprensió d'aquests conceptes és la <strong>base científica</strong> que justifica 
          les mesures de radioprotecció que aplicaràs al gabinet.
        </p>
      </div>
    </div>
  );
}
