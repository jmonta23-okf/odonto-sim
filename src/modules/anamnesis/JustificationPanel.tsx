/**
 * JustificationPanel.tsx
 * Justificació radiològica segons principi ALARA
 *
 * Resultats d'Aprenentatge coberts:
 * - RA4 (0732) - Avaluació de necessitat clínica
 * - RA6 (0732) - Criteri 6.4 (Protecció específica)
 * - CPPeS (u): Principis ètics i legals
 *
 * Marc normatiu: RD 601/2019 (justificació i optimització), RD 1029/2022
 * (límits de dosi; deroga el RD 783/2001), Directiva 2013/59/EURATOM,
 * ICRP 103 i criteris de la SEPR.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */

import { useState } from 'react';
import { Shield, AlertCircle, CheckCircle2, XCircle, Clock, Scale, Info } from 'lucide-react';

export type JustificationDecision = 'apta' | 'no_apta' | 'ajornada' | 'amb_proteccio_extra';

/** Objecte que es desa a PreClinicalData.justification quan es completa el panell */
export interface JustificationData {
  decision: JustificationDecision;
  benefici: number;
  risc: number;
  ratio: number;
  justificationText: string;
}

interface JustificationPanelProps {
  patientAge: number;
  patientSex: 'M' | 'F' | 'ND';
  gestationalStatus?: string;
  clinicalIndication: string;
  contraindications: string[];
  onComplete: (data: JustificationData) => void;
}

interface BenefitRiskAssessment {
  benefici: number; // 0-10
  risc: number; // 0-10
}

/**
 * Alertes de justificació: cap d'elles no és una contraindicació absoluta
 * per a una radiografia dental (radiodiagnòstic), però obliguen a justificar
 * amb rigor l'exposició (RD 601/2019, principi ALARA).
 */
const ALERTES_INFO: Record<string, { titol: string; text: string }> = {
  embarassada_1r_trimestre: {
    titol: 'Embaràs — 1r trimestre',
    text:
      'ALERTA DE JUSTIFICACIÓ (no contraindicació absoluta). Si la indicació és rutinària o electiva, ' +
      'és aconsellable ajornar la radiografia quan sigui clínicament segur. Si la indicació és urgent o ' +
      'necessària, NO s\'ha de retardar: la dosi fetal d\'una periapical digital ben col·limada és ' +
      '< 0,01 μSv, ordres de magnitud per sota del fons natural diari. Mantenir protecció (davantal de ' +
      'plom) i col·limació òptimes (RD 601/2019, ICRP 103, SEPR).',
  },
  embarassada_2n_trimestre: {
    titol: 'Embaràs — 2n trimestre',
    text:
      'ALERTA DE JUSTIFICACIÓ (no contraindicació absoluta). Justificar la indicació i optimitzar la ' +
      'tècnica (col·limació, davantal de plom). No retardar si la indicació és urgent (RD 601/2019).',
  },
  embarassada_3r_trimestre: {
    titol: 'Embaràs — 3r trimestre',
    text:
      'ALERTA DE JUSTIFICACIÓ (no contraindicació absoluta). Justificar la indicació i optimitzar la ' +
      'tècnica (col·limació, davantal de plom). No retardar si la indicació és urgent (RD 601/2019).',
  },
  radioterapia_previa: {
    titol: 'Radioteràpia prèvia (cap i coll)',
    text:
      'ALERTA DE JUSTIFICACIÓ (no contraindicació absoluta per a radiodiagnòstic). El risc principal ' +
      'd\'osteoradionecrosi és en procediments invasius (extraccions, cirurgia). Aplicar justificació ' +
      'estricta i optimització ALARA (RD 601/2019).',
  },
  bifosfonats: {
    titol: 'Bifosfonats / antirresortius',
    text:
      'ALERTA MÈDICA (no contraindicació per a radiografies dentals). El risc de MRONJ (osteonecrosi) ' +
      'es relaciona amb extraccions i cirurgia oral invasiva; la radiografia ajuda al diagnòstic i al ' +
      'seguiment. No és motiu per evitar la imatge.',
  },
  marcapassos: {
    titol: 'Marcapassos / DAI',
    text:
      'ALERTA MÈDICA (no contraindicació radiològica). Els raigs X dentals NO interfereixen amb ' +
      'marcapassos ni amb desfibril·ladors automàtics implantables: és una alerta per a altres equips ' +
      'que sí hi poden interferir (ultrasons, electrocauteri).',
  },
  edat_pediatrica: {
    titol: 'Pacient pediàtric',
    text:
      'ALERTA DE JUSTIFICACIÓ. Els teixits en desenvolupament són més radiosensibles: justificar ' +
      'estrictament, col·limar i usar protecció tiroidal (RD 601/2019, ICRP 103).',
  },
  anticoagulants: {
    titol: 'Anticoagulants',
    text: 'ALERTA MÈDICA: no contraindica la radiografia; valorar el risc de sagnat en procediments invasius.',
  },
  immunodepressio: {
    titol: 'Immunodepressió',
    text: 'ALERTA MÈDICA: no contraindica la radiografia; extremar l\'asepsia.',
  },
  diabetis_descontrolada: {
    titol: 'Diabetis descontrolada',
    text: 'ALERTA MÈDICA: no contraindica la radiografia; valorar cicatrització i risc d\'infecció.',
  },
};

export function JustificationPanel({
  patientAge,
  patientSex,
  gestationalStatus,
  clinicalIndication,
  contraindications,
  onComplete,
}: JustificationPanelProps) {
  const [assessment, setAssessment] = useState<BenefitRiskAssessment>({
    benefici: 5,
    risc: 3,
  });
  const [justification, setJustification] = useState('');
  const [selectedDecision, setSelectedDecision] = useState<JustificationDecision | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  // Codi d'embaràs a partir de l'estat gestacional del pacient
  const codiEmbaras =
    gestationalStatus && gestationalStatus.startsWith('embarassada')
      ? gestationalStatus
      : gestationalStatus === 'lactant'
      ? ''
      : '';

  // Alertes actives (vocabulari canònic + estat gestacional del pacient)
  const alertesActives = Array.from(
    new Set([
      ...contraindications.filter(c => c in ALERTES_INFO),
      ...(codiEmbaras ? [codiEmbaras] : []),
    ])
  );

  const alertesEmbaras = alertesActives.filter(a => a.startsWith('embarassada'));

  // Factors de risc especials
  const specialRiskFactors = {
    edat_pediatrica: patientAge < 16,
    edat_avancada: patientAge > 75,
    embaras: Boolean(codiEmbaras) || gestationalStatus === 'lactant',
    dona_edat_fertil: patientSex === 'F' && patientAge >= 12 && patientAge <= 55,
  };

  const ratioBeneficiRisc = assessment.benefici / Math.max(assessment.risc, 0.1);

  // Coherència entre la decisió i el ràtio benefici/risc
  const contradiuAlara =
    (selectedDecision === 'apta' || selectedDecision === 'amb_proteccio_extra') &&
    ratioBeneficiRisc <= 1;
  const contradiuBenefici = selectedDecision === 'no_apta' && ratioBeneficiRisc > 2;
  const calJustificacioEscrita = contradiuAlara && justification.trim().length < 20;
  const potConfirmar = selectedDecision !== null && !calJustificacioEscrita;

  const handleConfirm = () => {
    if (!selectedDecision) return;
    setConfirmed(true);
    onComplete({
      decision: selectedDecision,
      benefici: assessment.benefici,
      risc: assessment.risc,
      ratio: ratioBeneficiRisc,
      justificationText: justification,
    });
  };

  return (
    <div className="space-y-6">
      {/* Capçalera */}
      <div className="bg-gradient-to-r from-amber-600 to-amber-800 text-white p-6 rounded-lg shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <Scale className="w-8 h-8" />
          <h2 className="text-2xl font-bold">⚖️ Justificació Radiològica</h2>
        </div>
        <p className="text-amber-100 text-sm">
          Avalua el balanç benefici/risc segons el principi <strong>ALARA</strong> (As Low As Reasonably Achievable)
        </p>
      </div>

      {/* Indicació clínica */}
      <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
        <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-blue-600" />
          Indicació clínica sol·licitada
        </h3>
        <p className="text-gray-700">{clinicalIndication}</p>
      </div>

      {/* Alertes de justificació */}
      {alertesActives.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 p-4 rounded-lg">
          <h3 className="font-bold text-amber-900 mb-2 flex items-center gap-2">
            <Info className="w-5 h-5" />
            Alertes de justificació (no són contraindicacions absolutes per a radiografia dental)
          </h3>
          <p className="text-sm text-amber-900 mb-3">
            Cap d'aquestes situacions contraindica per si sola una radiografia dental: obliguen a
            justificar la indicació i a optimitzar la dosi (RD 601/2019, principi ALARA).
          </p>

          <div className="space-y-3">
            {alertesActives.map((codi) => {
              const info = ALERTES_INFO[codi];
              const esEmbaras = codi.startsWith('embarassada');
              return (
                <div
                  key={codi}
                  className={`p-3 rounded-lg border ${
                    esEmbaras ? 'bg-pink-50 border-pink-300' : 'bg-orange-50 border-orange-300'
                  }`}
                >
                  <p className="font-bold text-sm text-gray-900">{info.titol}</p>
                  <p className="text-xs text-gray-700 mt-1">{info.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Factors de risc especials */}
      <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
        <h3 className="font-bold text-yellow-900 mb-3">👥 Factors de risc especials</h3>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(specialRiskFactors).map(([factor, present]) => (
            <div
              key={factor}
              className={`p-3 rounded ${present ? 'bg-yellow-100 border-2 border-yellow-400' : 'bg-white border border-gray-200'}`}
            >
              <div className="flex items-center gap-2">
                {present ? (
                  <AlertCircle className="w-4 h-4 text-yellow-700" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                )}
                <span className="text-sm font-medium capitalize">
                  {factor.replace('_', ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Avaluació Benefici/Risc */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <h3 className="font-bold text-gray-900 mb-4">📊 Avaluació Benefici / Risc</h3>

        {/* Benefici */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <label className="font-medium text-gray-700 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              Benefici diagnòstic esperat
            </label>
            <span className="text-2xl font-bold text-green-600">{assessment.benefici}/10</span>
          </div>
          <input
            type="range"
            min="0"
            max="10"
            value={assessment.benefici}
            onChange={(e) => setAssessment(prev => ({ ...prev, benefici: parseInt(e.target.value) }))}
            className="w-full h-2 bg-green-200 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>Mínim</span>
            <span>Màxim (urgència vital)</span>
          </div>
        </div>

        {/* Risc */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <label className="font-medium text-gray-700 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-600" />
              Risc estimat per al pacient
            </label>
            <span className="text-2xl font-bold text-red-600">{assessment.risc}/10</span>
          </div>
          <input
            type="range"
            min="0"
            max="10"
            value={assessment.risc}
            onChange={(e) => setAssessment(prev => ({ ...prev, risc: parseInt(e.target.value) }))}
            className="w-full h-2 bg-red-200 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>Mínim (adult sa)</span>
            <span>Màxim</span>
          </div>
        </div>

        {/* Ratio B/R */}
        <div className={`p-4 rounded-lg ${
          ratioBeneficiRisc > 2 ? 'bg-green-100 border-2 border-green-400' :
          ratioBeneficiRisc > 1 ? 'bg-yellow-100 border-2 border-yellow-400' :
          'bg-red-100 border-2 border-red-400'
        }`}>
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-900">Relació Benefici/Risc:</span>
            <span className="text-3xl font-bold">
              {ratioBeneficiRisc.toFixed(2)}:1
            </span>
          </div>
          <p className="text-sm mt-2">
            {ratioBeneficiRisc > 2 && '✅ Justificada: el benefici supera clarament el risc'}
            {ratioBeneficiRisc > 1 && ratioBeneficiRisc <= 2 && '⚠️ Acceptable: avaluar amb precaució'}
            {ratioBeneficiRisc <= 1 && '⛔ No justificada: el risc supera el benefici'}
          </p>
        </div>
      </div>

      {/* Justificació escrita */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <h3 className="font-bold text-gray-900 mb-3">✍️ Justificació escrita</h3>
        <textarea
          value={justification}
          onChange={(e) => setJustification(e.target.value)}
          rows={4}
          placeholder="Descriu breument per què es justifica (o no) realitzar la radiografia..."
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
        />
      </div>

      {/* Decisions possibles */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <h3 className="font-bold text-gray-900 mb-4">🎯 Decisió final</h3>

        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => setSelectedDecision('apta')}
            className={`p-4 rounded-lg border-2 transition-all ${
              selectedDecision === 'apta'
                ? 'bg-green-100 border-green-500 ring-4 ring-green-200'
                : 'bg-white border-gray-200 hover:border-green-400'
            }`}
          >
            <div className="flex flex-col items-center gap-2">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
              <div className="text-center">
                <p className="font-bold text-green-900">APTA</p>
                <p className="text-xs text-gray-600">Es pot realitzar</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedDecision('amb_proteccio_extra')}
            className={`p-4 rounded-lg border-2 transition-all ${
              selectedDecision === 'amb_proteccio_extra'
                ? 'bg-yellow-100 border-yellow-500 ring-4 ring-yellow-200'
                : 'bg-white border-gray-200 hover:border-yellow-400'
            }`}
          >
            <div className="flex flex-col items-center gap-2">
              <Shield className="w-10 h-10 text-yellow-600" />
              <div className="text-center">
                <p className="font-bold text-yellow-900">APTA AMB PROTECCIÓ EXTRA</p>
                <p className="text-xs text-gray-600">Requereix mesures addicionals</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedDecision('ajornada')}
            className={`p-4 rounded-lg border-2 transition-all ${
              selectedDecision === 'ajornada'
                ? 'bg-orange-100 border-orange-500 ring-4 ring-orange-200'
                : 'bg-white border-gray-200 hover:border-orange-400'
            }`}
          >
            <div className="flex flex-col items-center gap-2">
              <Clock className="w-10 h-10 text-orange-600" />
              <div className="text-center">
                <p className="font-bold text-orange-900">AJORNADA</p>
                <p className="text-xs text-gray-600">Posposar la prova</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedDecision('no_apta')}
            className={`p-4 rounded-lg border-2 transition-all ${
              selectedDecision === 'no_apta'
                ? 'bg-red-100 border-red-500 ring-4 ring-red-200'
                : 'bg-white border-gray-200 hover:border-red-400'
            }`}
          >
            <div className="flex flex-col items-center gap-2">
              <XCircle className="w-10 h-10 text-red-600" />
              <div className="text-center">
                <p className="font-bold text-red-900">NO APTA</p>
                <p className="text-xs text-gray-600">No justificada</p>
              </div>
            </div>
          </button>
        </div>

        {/* Feedback de coherència */}
        {selectedDecision && (contradiuAlara || contradiuBenefici) && (
          <div className={`mt-4 p-4 rounded-lg border-2 ${
            contradiuAlara ? 'bg-red-100 border-red-500' : 'bg-orange-100 border-orange-500'
          }`}>
            {contradiuAlara && (
              <p className="text-sm font-medium text-red-900">
                ⚠️ <strong>Contradicció amb el principi ALARA:</strong> amb una relació benefici/risc
                de {ratioBeneficiRisc.toFixed(2)}:1 (≤ 1), el risc supera el benefici i la decisió
                «{selectedDecision === 'apta' ? 'APTA' : 'APTA AMB PROTECCIÓ EXTRA'}» contradiu el
                principi de justificació del RD 601/2019. Revisa la indicació o justifica per escrit
                (mínim 20 caràcters) per què el benefici clínic preval.
              </p>
            )}
            {contradiuBenefici && (
              <p className="text-sm font-medium text-orange-900">
                ⚠️ <strong>Contradicció:</strong> amb una relació benefici/risc de{' '}
                {ratioBeneficiRisc.toFixed(2)}:1 (&gt; 2) el benefici supera clarament el risc;
                «NO APTA» hauria d'estar reservada a indicacions sense justificació clínica
                (RD 601/2019).
              </p>
            )}
          </div>
        )}

        {selectedDecision && alertesEmbaras.length > 0 && (
          <div className="mt-4 p-4 rounded-lg bg-pink-50 border border-pink-300 text-sm text-pink-900">
            {selectedDecision === 'ajornada' ? (
              <p>
                ✅ <strong>Ajornar és correcte</strong> si la indicació és rutinària o electiva: es
                pot esperar un moment clínicament segur sense perjudicar el diagnòstic.
              </p>
            ) : (
              <p>
                <strong>Criteri de justificació (embaràs):</strong> no s'ha de retardar una
                indicació urgent o necessària. La dosi fetal d'una periapical digital ben
                col·limada és &lt; 0,01 μSv (molt per sota del fons natural diari de ~8 μSv). Cal
                mantenir davantal de plom i col·limació òptimes (RD 601/2019, ICRP 103, SEPR).
              </p>
            )}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            En confirmar es desa la decisió i la justificació per al Taulell Docent.
          </p>
          <button
            onClick={handleConfirm}
            disabled={!potConfirmar || confirmed}
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              potConfirmar && !confirmed
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {confirmed
              ? '✓ Justificació desada'
              : calJustificacioEscrita
              ? 'Cal justificació escrita (contradicció ALARA)'
              : 'Confirmar justificació'}
          </button>
        </div>
      </div>

      {/* Nota pedagògica */}
      <div className="bg-amber-50 border border-amber-200 rounded p-4 text-sm text-amber-900">
        <p className="font-bold mb-1">📚 Nota curricular:</p>
        <p>
          <strong>Principi ALARA:</strong> tota exposició a radiació ionitzant ha de ser{' '}
          <em>As Low As Reasonably Achievable</em> (tan baixa com sigui raonablement possible).<br/>
          <strong>RD 601/2019:</strong> regula la justificació i l'optimització de les exposicions
          mèdiques, incloses les dentals; el <strong>RD 1029/2022</strong> fixa els límits de dosi i
          deroga el RD 783/2001.<br/>
          <strong>RA6.4:</strong> classifica les mesures de protecció radiològica específica.
        </p>
      </div>
    </div>
  );
}
