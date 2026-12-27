/**
 * ClinicalHistory.tsx
 * Component de visualització de la Història Clínica del pacient
 * 
 * Resultats d'Aprenentatge coberts:
 * - RA4 (0732) - Criteris 4.3, 4.4, 4.7
 * - CPPeS (e): Obtenir dades de salut i malaltia
 * - CPPeS (u): Principis ètics i legals
 * 
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */

import { useState } from 'react';
import { AlertTriangle, Pill, Baby, Activity, ClipboardList, Stethoscope } from 'lucide-react';

export interface ClinicalHistoryData {
  nhc: string;
  sip: string;
  dni: string;
  nom: string;
  cognoms: string;
  dataNaixement: string;
  edat: number;
  sexe: 'M' | 'F' | 'ND';
  adreca: {
    carrer: string;
    municipi: string;
    cp: string;
  };
  telefon: string;
  email: string;
  mutua: 'CatSalut' | 'MUFACE' | 'Privada';
  
  // Antecedents personals
  al·lergies: string[];
  medicacioActual: { nom: string; dosi: string; motiu: string }[];
  habitTabac: 'no' | 'ocasional' | 'diari';
  consumAlcohol: 'no' | 'ocasional' | 'diari';
  
  // Estat gestacional (CRÍTIC per RA6)
  estatGestacional?: 'no_aplica' | 'embarassada_1r_trimestre' | 'embarassada_2n_trimestre' | 'embarassada_3r_trimestre' | 'lactant';
  
  // Història bucodental
  cariesPrèvies: number;
  tractamentsAnteriors: string[];
  ultimaVisita: string;
  higieneBucodental: {
    freqüènciaRaspallat: '1_al_dia' | '2_al_dia' | '3_al_dia' | 'ocasional';
    sedaDental: boolean;
    col·lutori: boolean;
  };
  
  // Alertes clíniques CRÍTIQUES
  alertes: {
    tipus: 'marcapassos' | 'radioterapia_previa' | 'bifosfonats' | 'anticoagulants' | 'immunodepressio' | 'diabetis_descontrolada';
    descripció: string;
    gravetat: 'baixa' | 'mitjana' | 'alta' | 'critica';
  }[];
  
  // Signes d'exploració normal (RA4.4)
  signesExploracio: {
    mucosaOral: 'normal' | 'alterada';
    genives: 'sanes' | 'gingivitis' | 'periodontitis';
    dents: 'completes' | 'edentul_parcial' | 'edentul_total';
    oclusio: 'normal' | 'maloclusio_classe_1' | 'maloclusio_classe_2' | 'maloclusio_classe_3';
  };
}

interface ClinicalHistoryProps {
  patient: ClinicalHistoryData;
  onComplete: () => void;
  onDetectContraindication: (hasContraindication: boolean, type?: string) => void;
}

export function ClinicalHistory({ patient, onComplete, onDetectContraindication }: ClinicalHistoryProps) {
  const [detectedAlerts, setDetectedAlerts] = useState<string[]>([]);
  const [reviewed, setReviewed] = useState(false);
  
  // Alertes de justificació (RA6): cap d'aquestes situacions no contraindica per si sola
  // una radiografia dental; obliguen a justificar la indicació i optimitzar la dosi (RD 601/2019).
  const alertesJustificacio: Record<string, boolean> = {
    embarassada_1r_trimestre: patient.estatGestacional === 'embarassada_1r_trimestre',
    embarassada_2n_trimestre: patient.estatGestacional === 'embarassada_2n_trimestre',
    embarassada_3r_trimestre: patient.estatGestacional === 'embarassada_3r_trimestre',
    radioterapia_previa: patient.alertes.some(a => a.tipus === 'radioterapia_previa'),
    bifosfonats: patient.alertes.some(a => a.tipus === 'bifosfonats'),
    marcapassos: patient.alertes.some(a => a.tipus === 'marcapassos'),
  };

  const hasContraindication = Object.values(alertesJustificacio).some(v => v);
  const PRIORITAT_ALERTES = [
    'embarassada_1r_trimestre',
    'embarassada_2n_trimestre',
    'embarassada_3r_trimestre',
    'radioterapia_previa',
    'bifosfonats',
    'marcapassos',
  ];
  const contraindicationType = PRIORITAT_ALERTES.find(k => alertesJustificacio[k]);
  
  const handleMarkAlert = (alertType: string) => {
    setDetectedAlerts(prev => 
      prev.includes(alertType) 
        ? prev.filter(a => a !== alertType)
        : [...prev, alertType]
    );
  };
  
  const handleComplete = () => {
    setReviewed(true);
    onDetectContraindication(hasContraindication, contraindicationType);
    onComplete();
  };
  
  return (
    <div className="space-y-6">
      {/* Capçalera amb dades demogràfiques */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6 rounded-lg shadow-lg">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">📋 Història Clínica</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p><strong>NHC:</strong> {patient.nhc}</p>
                <p><strong>SIP:</strong> {patient.sip}</p>
                <p><strong>DNI:</strong> {patient.dni}</p>
              </div>
              <div>
                <p><strong>Nom:</strong> {patient.nom} {patient.cognoms}</p>
                <p><strong>Edat:</strong> {patient.edat} anys</p>
                <p><strong>Sexe:</strong> {patient.sexe}</p>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="bg-white/20 px-3 py-1 rounded text-xs">
              Mútua: {patient.mutua}
            </div>
          </div>
        </div>
      </div>
      
      {/* ALERTES CRÍTIQUES - Detectar contraindicacions (RA6) */}
      <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="font-bold text-red-900 mb-2">⚠️ Alertes Clíniques</h3>
            <p className="text-sm text-red-800 mb-3">
              Revisa atentament les alertes. Cap d'elles no contraindica per si sola una radiografia
              dental: obliguen a <strong>justificar la indicació</strong> i a optimitzar la dosi
              (RD 601/2019, principi ALARA).
            </p>
            
            <div className="space-y-2">
              {patient.alertes.length === 0 && (
                <p className="text-green-700 text-sm">✅ Sense alertes crítiques registrades</p>
              )}
              
              {patient.alertes.map((alerta, idx) => (
                <div 
                  key={idx}
                  className={`p-3 rounded border-2 cursor-pointer transition-all ${
                    detectedAlerts.includes(alerta.tipus)
                      ? 'bg-red-100 border-red-500'
                      : 'bg-white border-gray-200 hover:border-red-300'
                  }`}
                  onClick={() => handleMarkAlert(alerta.tipus)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        alerta.gravetat === 'critica' ? 'bg-red-600 text-white' :
                        alerta.gravetat === 'alta' ? 'bg-orange-500 text-white' :
                        alerta.gravetat === 'mitjana' ? 'bg-yellow-500 text-white' :
                        'bg-blue-500 text-white'
                      }`}>
                        {alerta.gravetat.toUpperCase()}
                      </span>
                      <span className="font-medium text-gray-900">
                        {alerta.tipus.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                    {detectedAlerts.includes(alerta.tipus) && (
                      <span className="text-red-600 text-sm font-bold">⚠️ DETECTADA</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-700 mt-1">{alerta.descripció}</p>
                </div>
              ))}

              {/* Criteri clínic de les alertes mèdiques (RA6) */}
              {(patient.alertes.some(a => a.tipus === 'marcapassos') ||
                patient.alertes.some(a => a.tipus === 'bifosfonats') ||
                patient.alertes.some(a => a.tipus === 'radioterapia_previa')) && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900">
                  <p className="font-bold mb-1">Criteri clínic:</p>
                  <ul className="list-disc list-inside space-y-1">
                    {patient.alertes.some(a => a.tipus === 'marcapassos') && (
                      <li>
                        Marcapassos/DAI: els raigs X dentals NO interfereixen amb el dispositiu; és una
                        alerta per a altres equips (ultrasons, electrocauteri), no una contraindicació radiològica.
                      </li>
                    )}
                    {patient.alertes.some(a => a.tipus === 'bifosfonats') && (
                      <li>
                        Bifosfonats: NO contraindiquen la radiografia dental; el risc de MRONJ es relaciona
                        amb extraccions i cirurgia invasiva. La imatge ajuda al diagnòstic i seguiment.
                      </li>
                    )}
                    {patient.alertes.some(a => a.tipus === 'radioterapia_previa') && (
                      <li>
                        Radioteràpia prèvia (cap i coll): NO és contraindicació absoluta per a radiodiagnòstic;
                        el risc d&apos;osteoradionecrosi és en procediments invasius. Justificació estricta ALARA.
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Alerta gestacional */}
              {patient.estatGestacional && patient.estatGestacional !== 'no_aplica' && (
                <div 
                  className={`p-3 rounded border-2 cursor-pointer transition-all ${
                    detectedAlerts.includes('gestacio')
                      ? 'bg-red-100 border-red-500'
                      : 'bg-pink-50 border-pink-200 hover:border-red-300'
                  }`}
                  onClick={() => handleMarkAlert('gestacio')}
                >
                  <div className="flex items-center gap-2">
                    <Baby className="w-5 h-5 text-pink-600" />
                    <span className="font-bold text-pink-900">
                      ESTAT GESTACIONAL: {patient.estatGestacional.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm text-pink-800 mt-1">
                    {patient.estatGestacional === 'embarassada_1r_trimestre' &&
                      'ALERTA DE JUSTIFICACIÓ (no contraindicació absoluta): si la indicació és rutinària o electiva, ajornar quan sigui clínicament segur; si és urgent o necessària, NO s\'ha de retardar (dosi fetal d\'una periapical digital < 0,01 μSv). Mantenir protecció i col·limació òptimes (RD 601/2019, ICRP 103, SEPR).'}
                    {patient.estatGestacional === 'embarassada_2n_trimestre' &&
                      'ALERTA DE JUSTIFICACIÓ (no contraindicació absoluta): justificar la indicació i optimitzar la tècnica (RD 601/2019).'}
                    {patient.estatGestacional === 'embarassada_3r_trimestre' &&
                      'ALERTA DE JUSTIFICACIÓ (no contraindicació absoluta): justificar la indicació i optimitzar la tècnica (RD 601/2019).'}
                    {patient.estatGestacional === 'lactant' &&
                      'Lactància: no contraindica la radiografia dental; la dosi al nadó per lactància és negligible.'}
                  </p>
                </div>
              )}
            </div>
            
            {/* Preguntes de verificació */}
            <div className="mt-4 p-3 bg-white rounded">
              <p className="text-sm font-bold text-gray-900 mb-2">
                Pregunta de verificació (RA4.3): Has detectat alguna alerta que obligui a justificar la indicació?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => onDetectContraindication(true, contraindicationType || 'no_identificat')}
                  className={`px-4 py-2 rounded text-sm font-medium ${
                    hasContraindication 
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Sí, hi ha alerta de justificació
                </button>
                <button
                  onClick={() => onDetectContraindication(false)}
                  className={`px-4 py-2 rounded text-sm font-medium ${
                    !hasContraindication 
                      ? 'bg-green-600 text-white hover:bg-green-700'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  No, es pot procedir
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Medicació actual */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <Pill className="w-5 h-5 text-purple-600" />
          <h3 className="text-lg font-bold text-gray-900">💊 Medicació Actual</h3>
        </div>
        
        {patient.medicacioActual.length === 0 ? (
          <p className="text-gray-600 text-sm">No pren medicació actualment</p>
        ) : (
          <div className="space-y-2">
            {patient.medicacioActual.map((med, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 bg-purple-50 rounded border border-purple-100">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{med.nom}</p>
                  <p className="text-sm text-gray-600">Dosi: {med.dosi}</p>
                  <p className="text-sm text-gray-600">Motiu: {med.motiu}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* Hàbits */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-orange-600" />
          <h3 className="text-lg font-bold text-gray-900">🚬 Hàbits i Estil de Vida</h3>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-orange-50 rounded">
            <p className="text-sm font-medium text-gray-700">Tabac</p>
            <p className="text-lg font-bold text-orange-900 capitalize">{patient.habitTabac}</p>
          </div>
          <div className="p-3 bg-orange-50 rounded">
            <p className="text-sm font-medium text-gray-700">Alcohol</p>
            <p className="text-lg font-bold text-orange-900 capitalize">{patient.consumAlcohol}</p>
          </div>
        </div>
      </div>
      
      {/* Història bucodental */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <Stethoscope className="w-5 h-5 text-teal-600" />
          <h3 className="text-lg font-bold text-gray-900">🦷 Història Bucodental</h3>
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-600">Càries prèvies:</p>
            <p className="font-bold text-gray-900">{patient.cariesPrèvies}</p>
          </div>
          <div>
            <p className="text-gray-600">Última visita:</p>
            <p className="font-bold text-gray-900">{patient.ultimaVisita}</p>
          </div>
          <div>
            <p className="text-gray-600">Freqüència raspallat:</p>
            <p className="font-bold text-gray-900">{patient.higieneBucodental.freqüènciaRaspallat}</p>
          </div>
          <div>
            <p className="text-gray-600">Usa seda dental:</p>
            <p className="font-bold text-gray-900">{patient.higieneBucodental.sedaDental ? 'Sí' : 'No'}</p>
          </div>
        </div>
        
        {patient.tractamentsAnteriors.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-700 mb-2">Tractaments anteriors:</p>
            <div className="flex flex-wrap gap-2">
              {patient.tractamentsAnteriors.map((t, idx) => (
                <span key={idx} className="px-2 py-1 bg-teal-100 text-teal-800 rounded text-xs">
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      
      {/* Signes d'exploració (RA4.4) */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <ClipboardList className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-bold text-gray-900">🔍 Signes d'Exploració (RA4.4)</h3>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-indigo-50 rounded">
            <p className="text-sm font-medium text-gray-700">Mucosa oral</p>
            <p className={`font-bold capitalize ${
              patient.signesExploracio.mucosaOral === 'normal' ? 'text-green-700' : 'text-red-700'
            }`}>
              {patient.signesExploracio.mucosaOral}
            </p>
          </div>
          <div className="p-3 bg-indigo-50 rounded">
            <p className="text-sm font-medium text-gray-700">Genives</p>
            <p className={`font-bold capitalize ${
              patient.signesExploracio.genives === 'sanes' ? 'text-green-700' : 'text-orange-700'
            }`}>
              {patient.signesExploracio.genives}
            </p>
          </div>
          <div className="p-3 bg-indigo-50 rounded">
            <p className="text-sm font-medium text-gray-700">Dents</p>
            <p className="font-bold text-gray-900 capitalize">
              {patient.signesExploracio.dents.replace('_', ' ')}
            </p>
          </div>
          <div className="p-3 bg-indigo-50 rounded">
            <p className="text-sm font-medium text-gray-700">Oclusió</p>
            <p className={`font-bold capitalize ${
              patient.signesExploracio.oclusio === 'normal' ? 'text-green-700' : 'text-orange-700'
            }`}>
              {patient.signesExploracio.oclusio.replace('_', ' ')}
            </p>
          </div>
        </div>
      </div>
      
      {/* Botó de completar */}
      <div className="flex justify-end">
        <button
          onClick={handleComplete}
          disabled={detectedAlerts.length === 0 && hasContraindication}
          className={`px-6 py-3 rounded-lg font-medium transition-colors ${
            detectedAlerts.length === 0 && hasContraindication
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {reviewed ? '✅ Revisada - Continuar' : 'Marcar com revisada i continuar'}
        </button>
      </div>
      
      {/* Nota pedagògica */}
      <div className="bg-blue-50 border border-blue-200 rounded p-4 text-sm text-blue-900">
        <p className="font-bold mb-1">📚 Nota curricular:</p>
        <p>
          <strong>RA4.3:</strong> Diferencia les dades significatives de l'anamnesi bucodental.<br/>
          <strong>RA4.4:</strong> Reconeix els signes de l'exploració normal.<br/>
          <strong>RA4.7:</strong> Emplena els documents de registre amb les patologies detectades.
        </p>
      </div>
    </div>
  );
}
