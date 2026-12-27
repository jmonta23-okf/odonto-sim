/**
 * RA7 - Aplica les normes de prevenció de riscos laborals i de protecció ambiental
 * Criteris d'avaluació: 7.1 a 7.7
 * MP 0732 - Exploració de la cavitat oral
 * © 2026 Josep Montañà Piqué - CC BY-NC-SA 4.0
 */
import { useState } from 'react';
import { Shield, Trash2, AlertTriangle, Activity } from 'lucide-react';

type WasteType = 'grup_i' | 'grup_ii' | 'grup_iii' | 'grup_iv';

interface WasteItem {
  id: string;
  name: string;
  icon: string;
  correctGroup: WasteType;
}

const WASTE_ITEMS: WasteItem[] = [
  { id: 'w1', name: 'Agulla hipodèrmica usada', icon: '💉', correctGroup: 'grup_i' },
  { id: 'w2', name: 'Guants de làtex usats', icon: '🧤', correctGroup: 'grup_iii' },
  { id: 'w3', name: 'Paper de la safata', icon: '📄', correctGroup: 'grup_iv' },
  { id: 'w4', name: 'Fulla de bisturí', icon: '🔪', correctGroup: 'grup_i' },
  { id: 'w5', name: 'Gasa amb sang', icon: '🩹', correctGroup: 'grup_ii' },
  { id: 'w6', name: 'Ampolla de plàstic buida', icon: '🧴', correctGroup: 'grup_iv' },
  { id: 'w7', name: 'Bata d\'un sol ús', icon: '🥼', correctGroup: 'grup_iii' },
  { id: 'w8', name: 'Fresa de tungstè usada', icon: '⚙️', correctGroup: 'grup_i' },
  { id: 'w9', name: 'Radiografia antiga', icon: '📷', correctGroup: 'grup_ii' },
  { id: 'w10', name: 'Restes d\'amalgama (mercuri)', icon: '⚗️', correctGroup: 'grup_ii' },
  { id: 'w11', name: 'Mascareta quirúrgica', icon: '😷', correctGroup: 'grup_iii' },
  { id: 'w12', name: 'Envasos de medicaments buits', icon: '💊', correctGroup: 'grup_iii' },
];

const WASTE_GROUPS = {
  grup_i: {
    name: 'Grup I - Punxants i tallants',
    color: 'bg-red-500',
    container: 'Contenidor rígid groc',
    description: 'Materials punxants i tallants contaminats. Mai s\'han de reencaputxar.',
    icon: '🔴',
  },
  grup_ii: {
    name: 'Grup II - Sanitaris específics',
    color: 'bg-orange-500',
    container: 'Bossa vermella o contenidor específic',
    description: 'Materials amb restes biològiques, residus químics, tòxics o radiològics.',
    icon: '🟠',
  },
  grup_iii: {
    name: 'Grup III - Sanitaris assimilables',
    color: 'bg-yellow-500',
    container: 'Bossa groga sanitària',
    description: 'Material sanitari no punxant contaminat amb fluids. Requereix tractament específic.',
    icon: '🟡',
  },
  grup_iv: {
    name: 'Grup IV - Assimilables a urbans',
    color: 'bg-slate-500',
    container: 'Paperera convencional (gris)',
    description: 'Residus sense contaminació biològica. Gestió com a residu urbà.',
    icon: '⚪',
  },
};

interface EPIItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  usage: string;
}

const EPIS: EPIItem[] = [
  {
    id: 'gloves',
    name: 'Guants de nitril',
    description: 'Protecció davant contacte amb fluids biològics',
    icon: '🧤',
    usage: 'Canviar entre pacients o si es trenquen',
  },
  {
    id: 'mask',
    name: 'Mascareta FFP2/quirúrgica',
    description: 'Protecció respiratòria i contra esquitxades',
    icon: '😷',
    usage: 'Canviar cada 4 hores o si s\'humiteja',
  },
  {
    id: 'glasses',
    name: 'Ulleres de protecció',
    description: 'Protecció ocular contra esquitxades i aerosols',
    icon: '🥽',
    usage: 'Netejar entre pacients amb desinfectant',
  },
  {
    id: 'gown',
    name: 'Bata impermeable',
    description: 'Protecció de la pell i roba contra contaminants',
    icon: '🥼',
    usage: 'D\'un sol ús o rentar a 60°C entre pacients',
  },
  {
    id: 'apron',
    name: 'Drap plom (pacient)',
    description: 'Protecció radiològica del pacient (tiroides, gònades)',
    icon: '🛡️',
    usage: 'Sempre en procediments radiològics',
  },
  {
    id: 'dosimeter',
    name: 'Dosímetre personal',
    description: 'Mesura l\'exposició acumulada a radiació ionitzant',
    icon: '📊',
    usage: 'Revisar mensualment al servei de dosimetria',
  },
];

interface OHSAndEnvironmentProps {
  onComplete: (score: number, data: any) => void;
  isCompleted: boolean;
}

export function OHSAndEnvironment({ onComplete, isCompleted }: OHSAndEnvironmentProps) {
  const [activeTab, setActiveTab] = useState<'waste' | 'epis' | 'risks'>('waste');
  const [wasteAssignments, setWasteAssignments] = useState<Record<string, WasteType>>({});
  const [episChecked, setEpisChecked] = useState<string[]>([]);
  const [risksIdentified, setRisksIdentified] = useState<string[]>([]);

  const assignWaste = (wasteId: string, group: WasteType) => {
    setWasteAssignments({ ...wasteAssignments, [wasteId]: group });
  };

  const toggleEPI = (id: string) => {
    setEpisChecked(prev =>
      prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
    );
  };

  // Càlcul de puntuació
  const calculateWasteScore = () => {
    const totalAssigned = Object.keys(wasteAssignments).length;
    const correct = Object.entries(wasteAssignments).filter(([id, group]) => {
      const item = WASTE_ITEMS.find(w => w.id === id);
      return item?.correctGroup === group;
    }).length;
    if (totalAssigned === 0) return 0;
    return (correct / WASTE_ITEMS.length) * 100;
  };

  const wasteScore = calculateWasteScore();
  const epiScore = (episChecked.length / EPIS.length) * 100;
  const risksScore = (risksIdentified.length / 5) * 100;

  const overallScore = Math.round((wasteScore + epiScore + risksScore) / 3);
  const canComplete = wasteScore >= 75 && epiScore >= 80 && risksScore >= 80;

  const handleComplete = () => {
    if (canComplete) {
      onComplete(overallScore, {
        wasteScore: Math.round(wasteScore),
        epiScore: Math.round(epiScore),
        risksScore: Math.round(risksScore),
        timestamp: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Shield className="w-6 h-6 text-amber-600 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="font-bold text-amber-900">RA7 - Prevenció de riscos i protecció ambiental</h3>
            <p className="text-sm text-amber-700 mt-1">
              Aplica les normes de PRL, classifica correctament els residus sanitaris i identifica els EPIs obligatoris.
            </p>
          </div>
        </div>
      </div>

      {/* Indicadors de progrés */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">Classificació residus</div>
          <div className={`text-2xl font-bold ${wasteScore >= 75 ? 'text-emerald-600' : 'text-slate-900'}`}>
            {Math.round(wasteScore)}%
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">EPIs identificats</div>
          <div className={`text-2xl font-bold ${epiScore >= 80 ? 'text-emerald-600' : 'text-slate-900'}`}>
            {Math.round(epiScore)}%
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">Riscos identificats</div>
          <div className={`text-2xl font-bold ${risksScore >= 80 ? 'text-emerald-600' : 'text-slate-900'}`}>
            {Math.round(risksScore)}%
          </div>
        </div>
      </div>

      {/* Pestanyes */}
      <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('waste')}
          className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'waste' ? 'bg-white shadow text-amber-700' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Trash2 className="w-4 h-4 inline mr-1" />
          Residus
        </button>
        <button
          onClick={() => setActiveTab('epis')}
          className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'epis' ? 'bg-white shadow text-amber-700' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield className="w-4 h-4 inline mr-1" />
          EPIs
        </button>
        <button
          onClick={() => setActiveTab('risks')}
          className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'risks' ? 'bg-white shadow text-amber-700' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <AlertTriangle className="w-4 h-4 inline mr-1" />
          Riscos
        </button>
      </div>

      {/* Contingut pestanya Residus */}
      {activeTab === 'waste' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h4 className="font-bold text-slate-900 mb-3">Classificació de residus sanitaris (RD 8/1999 Catalunya)</h4>

          <div className="grid grid-cols-2 gap-3 mb-4">
            {Object.entries(WASTE_GROUPS).map(([key, group]) => (
              <div key={key} className="border border-slate-200 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xl">{group.icon}</span>
                  <span className="font-semibold text-sm text-slate-900">{group.name}</span>
                </div>
                <p className="text-xs text-slate-600 mb-1">{group.description}</p>
                <p className="text-xs font-medium text-slate-700">🗑️ {group.container}</p>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h5 className="font-semibold text-slate-900 mb-3">Arrossega cada residu al seu contenidor:</h5>
            <div className="space-y-2">
              {WASTE_ITEMS.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-2 bg-slate-50 rounded">
                  <span className="text-2xl">{item.icon}</span>
                  <span className="flex-1 text-sm text-slate-700">{item.name}</span>
                  <select
                    value={wasteAssignments[item.id] || ''}
                    onChange={(e) => assignWaste(item.id, e.target.value as WasteType)}
                    disabled={isCompleted}
                    className="px-2 py-1 border border-slate-300 rounded text-sm"
                  >
                    <option value="">-- Selecciona --</option>
                    {Object.entries(WASTE_GROUPS).map(([key, group]) => (
                      <option key={key} value={key}>{group.name}</option>
                    ))}
                  </select>
                  {wasteAssignments[item.id] && (
                    <span className="text-lg">
                      {wasteAssignments[item.id] === item.correctGroup ? '✅' : '❌'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Contingut pestanya EPIs */}
      {activeTab === 'epis' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h4 className="font-bold text-slate-900 mb-3">Equips de Protecció Individual (EPIs)</h4>
          <p className="text-sm text-slate-600 mb-4">
            Marca tots els EPIs que cal utilitzar durant l'activitat clínica al gabinet dental:
          </p>

          <div className="grid grid-cols-2 gap-3">
            {EPIS.map((epi) => (
              <label
                key={epi.id}
                className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                  episChecked.includes(epi.id)
                    ? 'border-amber-400 bg-amber-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={episChecked.includes(epi.id)}
                  onChange={() => toggleEPI(epi.id)}
                  disabled={isCompleted}
                  className="mt-1 accent-amber-600"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{epi.icon}</span>
                    <span className="font-semibold text-sm text-slate-900">{epi.name}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{epi.description}</p>
                  <p className="text-xs text-amber-700 mt-1 font-medium">📋 {epi.usage}</p>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Contingut pestanya Riscos */}
      {activeTab === 'risks' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h4 className="font-bold text-slate-900 mb-3">Identificació de riscos laborals</h4>
          <p className="text-sm text-slate-600 mb-4">
            Selecciona els 5 tipus de riscos principals presents en un gabinet dental:
          </p>

          <div className="space-y-2">
            {[
              { id: 'bio', name: 'Biològics (VIH, VHB, VHC, SARS-CoV-2)', correct: true },
              { id: 'chem', name: 'Químics (mercuri, desinfectants, resines)', correct: true },
              { id: 'rad', name: 'Radiològics (radiació ionitzant)', correct: true },
              { id: 'erg', name: 'Ergonòmics (postures forçades)', correct: true },
              { id: 'psy', name: 'Psicosocials (estrès, burnout)', correct: true },
              { id: 'phys', name: 'Físics (soroll, vibracions)', correct: false },
              { id: 'elec', name: 'Elèctrics (xocs elèctrics)', correct: false },
              { id: 'fire', name: 'Incendis', correct: false },
            ].map((risk) => (
              <label
                key={risk.id}
                className={`flex items-start gap-2 p-3 rounded border cursor-pointer transition-all ${
                  risksIdentified.includes(risk.id)
                    ? 'bg-amber-50 border-amber-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={risksIdentified.includes(risk.id)}
                  onChange={() => setRisksIdentified(
                    risksIdentified.includes(risk.id)
                      ? risksIdentified.filter(r => r !== risk.id)
                      : [...risksIdentified, risk.id]
                  )}
                  disabled={isCompleted}
                  className="mt-0.5 accent-amber-600"
                />
                <span className="text-sm text-slate-700">{risk.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Botó final */}
      {canComplete ? (
        <button
          onClick={handleComplete}
          disabled={isCompleted}
          className="w-full bg-gradient-to-r from-amber-600 to-yellow-600 text-white py-2 px-4 rounded-lg font-medium hover:from-amber-700 hover:to-yellow-700 disabled:opacity-50"
        >
          {isCompleted ? '✓ Fase completada' : `Validar PRL i medi ambient (Nota: ${overallScore}%)`}
        </button>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center text-sm text-slate-600">
          <Activity className="w-4 h-4 inline mr-1" />
          Completa les 3 seccions amb puntuació mínima del 75-80% per continuar.
        </div>
      )}

      {/* Criteris d'avaluació */}
      <details className="bg-white border border-slate-200 rounded-lg">
        <summary className="p-3 cursor-pointer font-medium text-slate-700 hover:bg-slate-50">
          📋 Criteris d'avaluació RA7 (MP 0732)
        </summary>
        <div className="p-4 pt-0 text-sm text-slate-600 space-y-1">
          <p>• 7.1 Identifica els riscos i el nivell de perillositat</p>
          <p>• 7.2 Descriu les mesures de seguretat i protecció personal i col·lectiva</p>
          <p>• 7.3 Identifica les causes més freqüents d'accidents</p>
          <p>• 7.4 Valora l'ordre i la neteja com a primer factor de prevenció</p>
          <p>• 7.5 Classifica els residus generats per fer-ne la retirada selectiva</p>
          <p>• 7.7 Compleix la normativa de PRL i protecció ambiental</p>
        </div>
      </details>
    </div>
  );
}
