/**
 * LegalFramework.tsx
 * Marc normatiu i legal de radioprotecció
 *
 * Resultats d'Aprenentatge coberts:
 * - RA6 (0732) - Criteri 6.2 (Normativa, legislació i requisits tècnicoadministratius)
 * - CPPeS (u): Principis ètics i legals
 * - OG (v): Drets i obligacions com a agent actiu
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */

import { useState } from 'react';
import { isSafeHttpUrl } from '@/shared/utils/urlSafety';
import { BookOpen, Scale, Building2, Shield, FileCheck, ExternalLink, RotateCcw } from 'lucide-react';

interface LegalFrameworkProps {
  onComplete: () => void;
}

interface LegalDocument {
  id: string;
  titol: string;
  abreviatura: string;
  any: number;
  ambit: 'europeu' | 'estatal' | 'catala';
  resum: string;
  articlesClau: {
    numero: string;
    titol: string;
    contingut: string;
  }[];
  enllac?: string;
}

interface QuizQuestion {
  id: string;
  pregunta: string;
  opcions: string[];
  respostaCorrecta: string;
  /** Feedback educatiu per a cada opció (què regula cada norma) */
  feedback: Record<string, string>;
}

const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    id: 'directiva_2013_59',
    titol: 'Directiva 2013/59/EURATOM del Consell, de 5 de desembre, per la qual es fixen les normes de seguretat bàsiques per a la protecció contra els perills derivats de l\'exposició a radiacions ionitzants',
    abreviatura: 'Directiva 2013/59/EURATOM',
    any: 2013,
    ambit: 'europeu',
    resum: 'Norma europea que fixa les normes bàsiques de protecció radiològica i que Espanya transposa, entre d\'altres, amb el RD 1029/2022 i el RD 601/2019.',
    articlesClau: [
      {
        numero: 'Principis',
        titol: 'Justificació, optimització i limitació',
        contingut: 'Tota exposició ha d\'estar justificada, optimitzada (ALARA) i limitada als límits de dosi establerts.',
      },
      {
        numero: 'Exposicions mèdiques',
        titol: 'Justificació de les exposicions mèdiques',
        contingut: 'Les exposicions mèdiques, incloses les dentals, han de ser justificades pel facultatiu responsable tenint en compte els objectius i els beneficis.',
      },
      {
        numero: 'Optimització',
        titol: 'Optimització (ALARA)',
        contingut: 'Tota exposició mèdica ha de mantenir-se tan baixa com sigui raonablement possible sense perdre la informació diagnòstica necessària.',
      },
    ],
    enllac: 'https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX%3A32013L0059',
  },
  {
    id: 'rd_1029_2022',
    titol: 'Reial Decret 1029/2022, de 20 de desembre, pel qual s\'aprova el Reglament sobre protecció de la salut contra els riscos derivats de l\'exposició a les radiacions ionitzants',
    abreviatura: 'RD 1029/2022',
    any: 2022,
    ambit: 'estatal',
    resum: 'Norma bàsica de protecció radiològica a Espanya. Transposa la Directiva 2013/59/EURATOM i deroga el RD 783/2001, del qual manté els límits de dosi; modifica el RD 1085/2009.',
    articlesClau: [
      {
        numero: 'Límit públic',
        titol: 'Dosi efectiva per al públic en general',
        contingut: '1 mSv/any (1.000 μSv/any) de dosi efectiva per al públic en general.',
      },
      {
        numero: 'Límits treballadors',
        titol: 'Dosi efectiva per a treballadors exposats',
        contingut: '20 mSv/any de mitjana en 5 anys, sense superar 50 mSv en un any.',
      },
      {
        numero: 'Embaràs',
        titol: 'Protecció del fetus',
        contingut: 'La treballadora embarassada ha de comunicar-ho immediatament; la dosi al fetus no pot superar 1 mSv durant tot l\'embaràs.',
      },
      {
        numero: 'Relació amb altres normes',
        titol: 'Derogació del RD 783/2001',
        contingut: 'Deroga el RD 783/2001 i el RD 413/1997, i modifica el Reglament sobre instal·lació i utilització d\'aparells de raigs X amb fins de diagnòstic mèdic (RD 1085/2009).',
      },
    ],
    enllac: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2022-21682',
  },
  {
    id: 'rd_601_2019',
    titol: 'Reial Decret 601/2019, de 18 d\'octubre, sobre justificació i optimització de l\'ús de les radiacions ionitzants per a la protecció radiològica de les persones amb ocasió d\'exposicions mèdiques',
    abreviatura: 'RD 601/2019',
    any: 2019,
    ambit: 'estatal',
    resum: 'Regula la justificació i l\'optimització (ALARA) de les exposicions mèdiques, incloses les dentals i podològiques: valorar exploracions prèvies per evitar repeticions, supervisar la realització del procediment i emetre l\'informe radiològic.',
    articlesClau: [
      {
        numero: 'Justificació',
        titol: 'Justificació de les exposicions mèdiques',
        contingut: 'Inclou expressament l\'exposició de pacients per a diagnòstic o tractament mèdic, dental o podològic. Cal valorar alternatives sense radiació o de menor risc.',
      },
      {
        numero: 'Optimització',
        titol: 'Optimització (ALARA)',
        contingut: 'La dosi ha de ser tan baixa com sigui raonablement assolible, compatible amb la informació diagnòstica necessària.',
      },
      {
        numero: 'Responsabilitats',
        titol: 'Responsable del procediment',
        contingut: 'En l\'àmbit dental, el professional valora les exploracions prèvies, supervisa la correcta realització del procediment i emet l\'informe radiològic.',
      },
      {
        numero: 'Qualitat',
        titol: 'Garantia de qualitat i auditories',
        contingut: 'Els programes de garantia de qualitat i les auditories (criteris del RD 1976/1999) s\'adeqüen al que preveu aquest reial decret.',
      },
    ],
    enllac: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2019-15604',
  },
  {
    id: 'rd_1085_2009',
    titol: 'Reial Decret 1085/2009, de 3 de juliol, pel qual s\'aprova el Reglament sobre instal·lació i utilització d\'aparells de raigs X amb fins de diagnòstic mèdic',
    abreviatura: 'RD 1085/2009',
    any: 2009,
    ambit: 'estatal',
    resum: 'Regula les instal·lacions i l\'ús dels aparells de raigs X amb fins de diagnòstic mèdic, inclòs el dental: requisits de les instal·lacions, protecció radiològica, acreditació del personal i controls de qualitat. Modificat pel RD 1029/2022.',
    articlesClau: [
      {
        numero: 'Instal·lacions',
        titol: 'Requisits de la instal·lació',
        contingut: 'El gabinet ha de disposar de blindatge adequat, senyalització, porta amb dispositiu de seguretat i sistema d\'avisos lluminosos.',
      },
      {
        numero: 'Personal',
        titol: 'Acreditació del personal',
        contingut: 'El personal que dirigeix o opera equips de raigs X ha d\'estar acreditat pel CSN d\'acord amb la Instrucció IS-17 (formació en protecció radiològica homologada).',
      },
      {
        numero: 'Controls de qualitat',
        titol: 'Controls inicials i periòdics',
        contingut: 'Cal fer controls inicials i periòdics dels equips per garantir-ne el correcte funcionament.',
      },
      {
        numero: 'Protecció de l\'operador',
        titol: 'Zona protegida durant l\'exposició',
        contingut: 'L\'operador ha de romandre en la zona protegida (mampara plomada o distància suficient) durant l\'exposició.',
      },
    ],
    enllac: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2009-11932',
  },
  {
    id: 'rd_1976_1999',
    titol: 'Reial Decret 1976/1999, de 23 de desembre, pel qual s\'estableixen els criteris de qualitat en radiodiagnòstic',
    abreviatura: 'RD 1976/1999',
    any: 1999,
    ambit: 'estatal',
    resum: 'Fix els criteris de qualitat i els programes de garantia de qualitat que s\'han d\'aplicar a les unitats de radiodiagnòstic.',
    articlesClau: [
      {
        numero: 'Programa de qualitat',
        titol: 'Garantia de qualitat en radiodiagnòstic',
        contingut: 'Cada unitat ha de disposar d\'un programa de garantia de qualitat i d\'un protocol d\'actuació escrit.',
      },
      {
        numero: 'Criteris de la imatge',
        titol: 'Criteris de qualitat de la imatge diagnòstica',
        contingut: 'Referents per valorar si una imatge és diagnòsticament acceptable (cobertura anatòmica, nitidesa, contrast).',
      },
      {
        numero: 'Auditories',
        titol: 'Avaluació periòdica',
        contingut: 'Auditories i revisions periòdiques dels procediments i dels resultats (referenciades pel RD 601/2019).',
      },
    ],
    enllac: 'https://www.boe.es/buscar/doc.php?id=BOE-A-1999-24717',
  },
  {
    id: 'rd_769_2014',
    titol: 'Reial Decret 769/2014, de 12 de setembre, pel qual s\'estableix el títol de Tècnic Superior en Higiene Bucodental i es fixen els seus ensenyaments mínims',
    abreviatura: 'RD 769/2014',
    any: 2014,
    ambit: 'estatal',
    resum: 'Títol estatal del CFGS d\'Higiene Bucodental. Inclou el mòdul professional 0732 Exploració de la cavitat oral, amb els resultats d\'aprenentatge RA4, RA5 (tècniques radiogràfiques) i RA6 (radioprotecció i qualitat).',
    articlesClau: [
      {
        numero: 'MP 0732',
        titol: 'Exploració de la cavitat oral',
        contingut: 'Defineix els mòduls del cicle, incloent el 0732 amb resultats d\'aprenentatge sobre radiodiagnòstic dental i radioprotecció.',
      },
    ],
    enllac: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2014-10066',
  },
  {
    id: 'ordre_edu_71_2022',
    titol: 'Ordre EDU/71/2022, de 20 d\'abril, per la qual s\'estableix el currículum del cicle formatiu de grau superior d\'Higiene Bucodental',
    abreviatura: 'Ordre EDU/71/2022',
    any: 2022,
    ambit: 'catala',
    resum: 'Desplega el currículum del CFGS Higiene Bucodental a Catalunya (DOGC núm. 8654, de 26.4.2022), ampliant els continguts i resultats d\'aprenentatge del títol estatal.',
    articlesClau: [
      {
        numero: 'MP 0732',
        titol: 'Exploració de la cavitat oral',
        contingut: 'Inclou els RA5 (tècniques radiogràfiques) i RA6 (radioprotecció) amb criteris d\'avaluació específics.',
      },
    ],
  },
  {
    id: 'csn_gs_5_11_is_17',
    titol: 'Consell de Seguretat Nuclear (CSN) — Guía de Seguridad GS 5.11, d\'octubre de 1990 (aspectes tècnics de seguretat i protecció radiològica de les instal·lacions mèdiques de raigs X per a diagnòstic) i Instrucció IS-17, de 30 de gener de 2008 (acreditació del personal que dirigeix o opera els equips)',
    abreviatura: 'CSN GS 5.11 · IS-17',
    any: 1990,
    ambit: 'estatal',
    resum: 'Criteris tècnics del CSN per a les instal·lacions mèdiques de raigs X (GS 5.11) i requisits d\'acreditació del personal que les dirigeix o opera (IS-17, BOE-A-2008-2987).',
    articlesClau: [
      {
        numero: 'GS 5.11',
        titol: 'Aspectes tècnics de seguretat i protecció radiològica',
        contingut: 'Recomanacions sobre disseny, construcció, proves d\'acceptació i funcionament de les instal·lacions mèdiques de raigs X per a diagnòstic.',
      },
      {
        numero: 'IS-17',
        titol: 'Acreditació del personal',
        contingut: 'Homologació de cursos o programes de formació i acreditació del personal que dirigeix el funcionament o opera els equips de raigs X de diagnòstic mèdic.',
      },
    ],
    enllac: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2008-2987',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    pregunta: 'Quina és la dosi màxima anual per al públic en general?',
    opcions: ['0.1 mSv', '1 mSv', '10 mSv', '20 mSv'],
    respostaCorrecta: '1 mSv',
    feedback: {
      '0.1 mSv': 'No és el límit anual: 1 mSv/any és el límit de dosi efectiva per al públic (RD 1029/2022).',
      '1 mSv': 'Correcte: 1 mSv/any (1.000 μSv/any) per al públic general (RD 1029/2022).',
      '10 mSv': 'No; el límit no és 10 mSv. Per al públic en general és 1 mSv/any.',
      '20 mSv': '20 mSv/any és la mitjana en 5 anys per a treballadors exposats, no per al públic.',
    },
  },
  {
    id: 'q2',
    pregunta: 'Quin principi estableix que la dosi ha de ser la més baixa possible?',
    opcions: ['Principi de precaució', 'Principi ALARA', 'Principi de proporcionalitat', 'Principi de subsidiarietat'],
    respostaCorrecta: 'Principi ALARA',
    feedback: {
      'Principi de precaució': 'No és el terme: el principi de la dosi mínima raonablement assolible s\'anomena ALARA.',
      'Principi ALARA': 'Correcte: As Low As Reasonably Achievable (optimització), recollit al RD 601/2019 i a la Directiva 2013/59/EURATOM.',
      'Principi de proporcionalitat': 'No: la proporcionalitat no és el principi d\'optimització de la dosi.',
      'Principi de subsidiarietat': 'No: la subsidiarietat és un principi d\'organització administrativa, no de protecció radiològica.',
    },
  },
  {
    id: 'q3',
    pregunta: 'Quin Reial Decret regula a Espanya la instal·lació i utilització dels aparells de raigs X amb fins de diagnòstic mèdic (inclòs el dental)?',
    opcions: ['RD 1085/2009', 'RD 1029/2022', 'RD 601/2019', 'RD 769/2014'],
    respostaCorrecta: 'RD 1085/2009',
    feedback: {
      'RD 1085/2009': 'Correcte: aprova el Reglament sobre instal·lació i utilització d\'aparells de raigs X amb fins de diagnòstic mèdic (modificat pel RD 1029/2022).',
      'RD 1029/2022': 'No: el RD 1029/2022 aprova el Reglament de protecció de la salut contra les radiacions ionitzants (norma general: límits de dosi, justificació i optimització).',
      'RD 601/2019': 'No: el RD 601/2019 regula la justificació i l\'optimització (ALARA) de les exposicions mèdiques.',
      'RD 769/2014': 'No: el RD 769/2014 estableix el títol de Tècnic Superior en Higiene Bucodental i els seus ensenyaments mínims.',
    },
  },
  {
    id: 'q4',
    pregunta: 'Quin Reial Decret regula la justificació i optimització (ALARA) de les exposicions mèdiques?',
    opcions: ['RD 601/2019', 'RD 1085/2009', 'RD 1976/1999', 'RD 769/2014'],
    respostaCorrecta: 'RD 601/2019',
    feedback: {
      'RD 601/2019': 'Correcte: regula la justificació i l\'optimització de l\'ús de les radiacions ionitzants en exposicions mèdiques, incloses les dentals.',
      'RD 1085/2009': 'No: el RD 1085/2009 regula la instal·lació i la utilització dels aparells de raigs X de diagnòstic mèdic.',
      'RD 1976/1999': 'No: el RD 1976/1999 fixa els criteris de qualitat en radiodiagnòstic.',
      'RD 769/2014': 'No: el RD 769/2014 és el títol del CFGS d\'Higiene Bucodental.',
    },
  },
];

export function LegalFramework({ onComplete }: LegalFrameworkProps) {
  const [selectedDoc, setSelectedDoc] = useState<LegalDocument | null>(null);
  const [readDocuments, setReadDocuments] = useState<Set<string>>(new Set());
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  const handleMarkAsRead = (docId: string) => {
    setReadDocuments(prev => new Set([...prev, docId]));
  };

  const handleQuizAnswer = (questionId: string, answer: string) => {
    setQuizAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleRetryQuiz = () => {
    setQuizAnswers({});
  };

  const allRead = readDocuments.size === LEGAL_DOCUMENTS.length;

  const quizCompleted = Object.keys(quizAnswers).length === QUIZ_QUESTIONS.length;
  const correctAnswers = QUIZ_QUESTIONS.filter(q => quizAnswers[q.id] === q.respostaCorrecta).length;
  const passingScore = Math.ceil(QUIZ_QUESTIONS.length * 0.75); // ≥ 75 % (3 de 4)
  const quizPassed = correctAnswers >= passingScore;

  const canComplete = allRead && quizCompleted && quizPassed;

  return (
    <div className="space-y-6">
      {/* Capçalera */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white p-6 rounded-lg shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <Scale className="w-8 h-8" />
          <h2 className="text-2xl font-bold">📖 Marc Normatiu de Radioprotecció</h2>
        </div>
        <p className="text-indigo-100 text-sm">
          Legislació aplicable al radiodiagnòstic dental (RA6.2)
        </p>
      </div>

      {/* Jerarquia normativa */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-indigo-600" />
          Jerarquia normativa (de més general a més específic)
        </h3>

        <div className="space-y-3">
          {LEGAL_DOCUMENTS.map((doc) => {
            const ambitColors = {
              europeu: 'bg-blue-100 text-blue-800 border-blue-300',
              estatal: 'bg-red-100 text-red-800 border-red-300',
              catala: 'bg-yellow-100 text-yellow-800 border-yellow-300',
            };

            const ambitLabels = {
              europeu: '🇪🇺 EUROPEU',
              estatal: '🇪🇸 ESTATAL',
              catala: '🏴 CATALÀ',
            };

            const isRead = readDocuments.has(doc.id);
            const isSelected = selectedDoc?.id === doc.id;

            return (
              <div
                key={doc.id}
                className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 border-indigo-500 ring-4 ring-indigo-200'
                    : 'bg-white border-gray-200 hover:border-indigo-300'
                }`}
                onClick={() => setSelectedDoc(doc)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold border ${ambitColors[doc.ambit]}`}>
                        {ambitLabels[doc.ambit]}
                      </span>
                      <span className="text-xs text-gray-500">{doc.any}</span>
                      {isRead && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded text-xs font-bold">
                          ✓ LLEGIT
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-gray-900 mb-1">{doc.abreviatura}</h4>
                    <p className="text-sm text-gray-700">{doc.titol}</p>
                    <p className="text-xs text-gray-600 mt-1">{doc.resum}</p>
                  </div>
                  <BookOpen className={`w-5 h-5 flex-shrink-0 ${isSelected ? 'text-indigo-600' : 'text-gray-400'}`} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detall del document seleccionat */}
      {selectedDoc && (
        <div className="bg-white p-6 rounded-lg shadow border-2 border-indigo-300">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-xl font-bold text-gray-900">{selectedDoc.abreviatura}</h3>
              <p className="text-sm text-gray-600">{selectedDoc.titol} ({selectedDoc.any})</p>
            </div>
            {selectedDoc.enllac && isSafeHttpUrl(selectedDoc.enllac) && (
              <a
                href={selectedDoc.enllac}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800"
              >
                <ExternalLink className="w-4 h-4" />
                Veure text complet
              </a>
            )}
          </div>

          <div className="mb-4">
            <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-indigo-600" />
              Articles clau:
            </h4>
            <div className="space-y-3">
              {selectedDoc.articlesClau.map((article, idx) => (
                <div key={idx} className="p-3 bg-indigo-50 rounded-lg border border-indigo-200">
                  <div className="flex items-start gap-2">
                    <span className="bg-indigo-600 text-white px-2 py-0.5 rounded text-xs font-bold">
                      {article.numero}
                    </span>
                    <div>
                      <p className="font-bold text-gray-900">{article.titol}</p>
                      <p className="text-sm text-gray-700 mt-1">{article.contingut}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => handleMarkAsRead(selectedDoc.id)}
            disabled={readDocuments.has(selectedDoc.id)}
            className={`w-full py-2 rounded-lg font-medium transition-colors ${
              readDocuments.has(selectedDoc.id)
                ? 'bg-green-100 text-green-800'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {readDocuments.has(selectedDoc.id) ? '✓ Document llegit' : 'Marcar com llegit'}
          </button>
        </div>
      )}

      {/* Test de comprensió */}
      <div className="bg-white p-6 rounded-lg shadow border-2 border-indigo-200">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-indigo-600" />
          Test de comprensió ({QUIZ_QUESTIONS.length} preguntes · cal {passingScore}/{QUIZ_QUESTIONS.length} per superar-lo)
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          Respon les següents preguntes per demostrar que has assimilat la normativa.
          Selecciona una opció per a cada pregunta. Cada resposta mostra el feedback explicatiu.
        </p>

        <div className="space-y-6">
          {QUIZ_QUESTIONS.map((q, idx) => (
            <div key={q.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <p className="font-medium text-gray-900 mb-3 text-base">
                <span className="text-indigo-600 font-bold">{idx + 1}.</span> {q.pregunta}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.opcions.map((opcio, opcioIdx) => {
                  const isSelected = quizAnswers[q.id] === opcio;
                  const isCorrect = quizAnswers[q.id] !== undefined && opcio === q.respostaCorrecta;
                  const isWrong = isSelected && opcio !== q.respostaCorrecta;
                  const isAnswered = quizAnswers[q.id] !== undefined;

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
                          : isSelected
                          ? 'bg-indigo-100 border-indigo-500 text-indigo-900'
                          : 'bg-white border-gray-300 text-gray-900 hover:border-indigo-400 hover:bg-indigo-50'
                      } ${isAnswered ? 'cursor-default' : 'cursor-pointer'}`}
                    >
                      <span className={`inline-block w-6 h-6 rounded-full border-2 mr-2 text-center text-xs leading-5 font-bold ${
                        isCorrect ? 'border-green-500 bg-green-500 text-white'
                        : isWrong ? 'border-red-500 bg-red-500 text-white'
                        : isSelected ? 'border-indigo-500 bg-indigo-500 text-white'
                        : 'border-gray-400 text-gray-600'
                      }`}>
                        {String.fromCharCode(65 + opcioIdx)}
                      </span>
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
                  {quizAnswers[q.id] !== q.respostaCorrecta && quizAnswers[q.id] && (
                    <p className="text-xs text-red-700 mt-1">
                      Per què no: {q.feedback[quizAnswers[q.id]]}
                    </p>
                  )}
                  <p className="text-xs text-gray-700 mt-1">{q.feedback[q.respostaCorrecta]}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {quizCompleted && (
          <div className={`mt-6 p-4 rounded-lg ${
            quizPassed
              ? 'bg-green-100 border-2 border-green-400'
              : 'bg-red-100 border-2 border-red-400'
          }`}>
            <p className="font-bold text-lg">
              Resultat: {correctAnswers}/{QUIZ_QUESTIONS.length} correctes ({Math.round((correctAnswers / QUIZ_QUESTIONS.length) * 100)}%)
              — {quizPassed ? '✅ APTE' : `❌ NO APTE (cal ${passingScore}/${QUIZ_QUESTIONS.length})`}
            </p>
            {quizPassed && correctAnswers === QUIZ_QUESTIONS.length && (
              <p className="text-sm mt-1">✅ Excel·lent! Domines la normativa de radioprotecció.</p>
            )}
            {quizPassed && correctAnswers < QUIZ_QUESTIONS.length && (
              <p className="text-sm mt-1">⚠️ Apte, però revisa les preguntes on has fallat.</p>
            )}
            {!quizPassed && (
              <p className="text-sm mt-1">
                ❌ Cal repassar la normativa i tornar a respondre el test: necessites almenys {passingScore} respostes correctes.
              </p>
            )}
            {!quizPassed && (
              <button
                onClick={handleRetryQuiz}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-red-300 text-red-800 font-medium hover:bg-red-50"
              >
                <RotateCcw className="w-4 h-4" />
                Tornar a respondre el test
              </button>
            )}
          </div>
        )}
      </div>

      {/* Botó final */}
      <div className="flex justify-end">
        <button
          onClick={onComplete}
          disabled={!canComplete}
          className={`px-6 py-3 rounded-lg font-medium transition-colors ${
            canComplete
              ? 'bg-indigo-600 text-white hover:bg-indigo-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {canComplete
            ? '✓ Completar mòdul normatiu'
            : !allRead
            ? `Cal llegir tots els documents (${readDocuments.size}/${LEGAL_DOCUMENTS.length})`
            : !quizCompleted
            ? `Cal respondre totes les preguntes (${Object.keys(quizAnswers).length}/${QUIZ_QUESTIONS.length})`
            : `Test no superat: ${correctAnswers}/${QUIZ_QUESTIONS.length} (cal ${passingScore})`}
        </button>
      </div>

      {/* Nota pedagògica */}
      <div className="bg-indigo-50 border border-indigo-200 rounded p-4 text-sm text-indigo-900">
        <p className="font-bold mb-1">📚 Nota curricular:</p>
        <p>
          <strong>RA6.2:</strong> Enumera la normativa, la legislació i els requisits
          tècnicoadministratius en instal·lacions de radiodiagnòstic dental.<br/>
          <strong>CPPeS (u):</strong> Comprendre els principis ètics i legals aplicables a
          l'atenció a la salut i a l'ús eficient dels recursos.
        </p>
      </div>
    </div>
  );
}
