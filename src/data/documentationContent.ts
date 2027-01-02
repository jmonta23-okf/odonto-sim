/**
 * documentationContent.ts
 * Contingut pur (100 % offline) de la secció «Documentació» del Dashboard:
 * PRD, Manual de l'estudiant, Guia docent i Glossari trilingüe.
 *
 * Fidel a la v1.0.0 REAL: cap cita legal inexistent, cap promesa d'Electron,
 * de WebGL ray tracing ni de 15 missions. Els enllaços externs apunten al
 * repositori (docs/PRD.md i docs/MANUAL_DOCENT.md).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */

export const REPO_URL = 'https://github.com/jmonta23-okf/odonto-sim';

export const DOC_LINKS = {
  prd: `${REPO_URL}/blob/main/docs/PRD.md`,
  manualDocent: `${REPO_URL}/blob/main/docs/MANUAL_DOCENT.md`,
  guiaRapidaDocent: `${REPO_URL}/blob/main/docs/GUIA_RAPIDA_DOCENT.md`,
  notice: `${REPO_URL}/blob/main/NOTICE.md`,
  issues: `${REPO_URL}/issues`,
} as const;

export type DocSectionId = 'prd' | 'manual' | 'guia' | 'glossari';

export interface GlossaryTerm {
  ca: string;
  es: string;
  en: string;
}

export interface DocBlock {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface DocLinkRef {
  label: string;
  href: string;
}

export interface DocSection {
  id: DocSectionId;
  title: string;
  subtitle: string;
  blocks: DocBlock[];
  links?: DocLinkRef[];
}

// ============================================================
// GLOSSARI (base: docs/PRD.md §18.1 + termes normatius clau)
// ============================================================

export const glossaryTerms: GlossaryTerm[] = [
  // --- Glossari de docs/PRD.md §18.1 (19 termes) ---
  { ca: 'Angulació vertical', es: 'Angulación vertical', en: 'Vertical angulation' },
  { ca: 'Tècnica de la bisectriu', es: 'Técnica de la bisectriz', en: 'Bisecting angle technique' },
  { ca: 'Radiopacitat', es: 'Radiopacidad', en: 'Radiopacity' },
  { ca: 'Feix de raigs X', es: 'Haz de rayos X', en: 'X-ray beam' },
  { ca: 'Àpex dental', es: 'Ápice dental', en: 'Dental apex' },
  { ca: 'Tall de con', es: 'Corte de cono', en: 'Cone cut' },
  { ca: 'Elongació', es: 'Elongación', en: 'Elongation' },
  { ca: 'Escurçament', es: 'Acortamiento', en: 'Foreshortening' },
  { ca: 'Superposició', es: 'Superposición', en: 'Overlapping' },
  { ca: 'Armilla de plom', es: 'Chaleco de plomo', en: 'Lead apron' },
  { ca: 'Collar tiroidal', es: 'Collar tiroideo', en: 'Thyroid collar' },
  { ca: 'Receptor d\'imatge', es: 'Receptor de imagen', en: 'Image receptor' },
  { ca: 'Posicionador XCP', es: 'Posicionador XCP', en: 'XCP positioner' },
  { ca: 'Aleta de mossegada', es: 'Aleta de mordida', en: 'Bitewing' },
  { ca: 'Periapical', es: 'Periapical', en: 'Periapical' },
  { ca: 'Radiolúcid', es: 'Radiolúcido', en: 'Radiolucent' },
  { ca: 'Radiopac', es: 'Radiopaco', en: 'Radiopaque' },
  { ca: 'Anamnesi', es: 'Anamnesis', en: 'Anamnesis' },
  { ca: 'Justificació ALARA', es: 'Justificación ALARA', en: 'ALARA justification' },

  // --- Ampliació breu: acrònim i normativa de referència ---
  {
    ca: 'ALARA (As Low As Reasonably Achievable)',
    es: 'ALARA (tan bajo como sea razonablemente posible)',
    en: 'ALARA (As Low As Reasonably Achievable)',
  },
  {
    ca: 'RD 1085/2009 · instal·lació i utilització d\'aparells de raigs X de diagnòstic',
    es: 'RD 1085/2009 · instalación y utilización de aparatos de rayos X de diagnóstico',
    en: 'RD 1085/2009 · installation and use of diagnostic X-ray equipment',
  },
  {
    ca: 'RD 601/2019 · justificació i optimització de les exposicions mèdiques',
    es: 'RD 601/2019 · justificación y optimización de las exposiciones médicas',
    en: 'RD 601/2019 · justification and optimisation of medical exposures',
  },
  {
    ca: 'RD 1029/2022 · protecció contra les radiacions ionitzants (deroga el RD 783/2001)',
    es: 'RD 1029/2022 · protección contra las radiaciones ionizantes (deroga el RD 783/2001)',
    en: 'RD 1029/2022 · protection against ionising radiation (repeals RD 783/2001)',
  },
  {
    ca: 'NIA · identificador de l\'alumne al SAGA (clau per exportar notes)',
    es: 'NIA · identificador del alumno en el SAGA (clave para exportar notas)',
    en: 'NIA · student identifier in the SAGA system (key to export grades)',
  },
];

/**
 * Normalitza un text per cercar-hi: minúscules i sense accents/diacrítics.
 */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Filtra el glossari per qualsevol dels tres idiomes (ca, es, en),
 * insensible a majúscules i accents. Amb consulta buida retorna tot el glossari.
 */
export function filterGlossaryTerms(
  query: string,
  terms: GlossaryTerm[] = glossaryTerms
): GlossaryTerm[] {
  const q = normalizeSearchText(query.trim());
  if (q === '') return terms;
  return terms.filter(
    (term) =>
      normalizeSearchText(term.ca).includes(q) ||
      normalizeSearchText(term.es).includes(q) ||
      normalizeSearchText(term.en).includes(q)
  );
}

// ============================================================
// APARTATS DE DOCUMENTACIÓ
// ============================================================

export const docSections: DocSection[] = [
  {
    id: 'prd',
    title: 'PRD Complet',
    subtitle: 'Especificació de referència i estat real v1.0.0',
    blocks: [
      {
        heading: 'Què és ODONTO-SIM?',
        paragraphs: [
          'PWA web per a l\'alumnat del CFGS d\'Higiene Bucodental (Mòdul 0732 · Exploració de la cavitat oral; RA5 i RA6; títol RD 769/2014). Tot l\'entorn és simulat: no hi ha radiació real ni dades de persones, i no hi ha telemetria — el càlcul i les dades són locals (IndexedDB + Canvas 2D).',
        ],
      },
      {
        heading: 'Estat real v1.0.0 vs especificació inicial',
        bullets: [
          'Missions: 9 reals (3 Bronze, 3 Plata, 3 Or). Les 15 de l\'especificació són objectiu de la v2.0.',
          'Insígnies: 6 reals, calculades a partir de l\'històric de sessions de l\'alumne.',
          'Patologies ocultes: 2 al motor d\'escenaris i 6 a la llibreria docent (ampliable).',
          'Motor d\'imatge: atenuació Beer-Lambert procedural en CPU i pintat en Canvas 2D (no és ray tracing WebGL/GLSL; els shaders són a la v2.0).',
          'Avaluació: 45 % pre-clínica + 55 % simulació · Apte ≥ 50/100 · si l\'operador no és a la zona segura, no s\'aprova.',
          'Idiomes: català complet (92 claus); castellà i anglès amb paritat de claus però parcials (traducció integral a la v1.1).',
          'PWA offline real (~1,7 MB) desplegable a Cloudflare Pages, amb service worker propi generat al build.',
          'Accessibilitat: criteris aplicats (aria, Escape, focus); auditoria formal amb axe/Lighthouse pendent.',
        ],
      },
      {
        heading: 'On llegir-lo sencer',
        paragraphs: [
          'L\'especificació completa (versió 2.0.0 del document) és al repositori, amb el quadre «Estat real v1.0.0 vs especificació inicial» al capdamunt. La declaració d\'ús de la IA (art. 50 RIA), privadesa i llicències és a NOTICE.md.',
        ],
      },
    ],
    links: [
      { label: 'Obrir docs/PRD.md al repositori', href: DOC_LINKS.prd },
      { label: 'Obrir NOTICE.md (IA, RGPD i llicències)', href: DOC_LINKS.notice },
    ],
  },
  {
    id: 'manual',
    title: 'Manual Estudiant',
    subtitle: 'Flux de la sessió, controls i privadesa',
    blocks: [
      {
        heading: '1. Identifica\'t amb el teu codi',
        paragraphs: [
          'Escriu el codi o àlies que t\'ha donat el docent (p. ex. HBD01). No hi posis el nom complet ni el DNI: el simulador exporta les mètriques amb aquest codi.',
        ],
      },
      {
        heading: '2. Fase pre-clínica (45 % de la nota)',
        bullets: [
          'Història clínica i anamnesi (8 preguntes). Els avisos (embaràs, marcapassos, bifosfonats…) són alertes de justificació, no contraindicacions absolutes.',
          'Justificació ALARA: decideix si la radiografia és apta, ajornada o no apta.',
          'Tècnica radiogràfica: bisectriu o paral·lelisme amb posicionador XCP.',
          'Biologia de la radiació i marc normatiu, cadascun amb test (llindar 75 %).',
        ],
      },
      {
        heading: '3. Fase de simulació (55 % de la nota)',
        bullets: [
          'Càmera de l\'escena: arrossega per orbitar, roda del ratolí per acostar-te o allunyar-te i botó dret per desplaçar la vista.',
          'Tub de raigs X: ajusta l\'angulació vertical i horitzontal i el centratge del feix amb els lliscadors del panell de posicionament.',
          'Radioprotecció: col·loca l\'armilla de plom i el collar tiroidal al pacient i queda\'t a la zona segura (25 + 25 + 50 punts).',
          'Paràmetres d\'exposició: tria kV, mA i temps. El botó DISPAR genera la imatge i els intents queden comptats a l\'informe.',
          'Qualitat: la imatge és apta a partir de 80/100 (limitada a partir de 50). Detectar una patologia oculta requereix una imatge diagnòstica.',
        ],
      },
      {
        heading: '4. Informe i exportació',
        bullets: [
          'Revisa els errors detectats (elongació, escurçament, superposició, tall de con, subexposició, sobreexposició) i la nota global.',
          'Deixa activat «Exportar pseudonimitzat (només codi d\'alumne)»: el JSON no portarà el teu nom.',
          'Opcionalment, escriu una reflexió de procés (màx. 1.000 caràcters): no hi posis dades personals.',
          'Descarrega el JSON i entrega\'l al docent. La sessió queda desada al teu progrés local (insígnies i estadístiques al Dashboard).',
        ],
      },
      {
        heading: '5. PWA offline',
        bullets: [
          'Es pot instal·lar com una app des del navegador (icona d\'instal·lar a la barra d\'adreces).',
          'Un cop carregada, funciona sense internet: el service worker serveix la còpia local.',
          'Si surt una versió nova, apareix l\'avís «Nova versió disponible» amb el botó Actualitza.',
        ],
      },
      {
        heading: '6. Privadesa',
        bullets: [
          'Totes les dades són al navegador i no s\'envien enlloc (zero telemetria).',
          'El teu codi d\'alumne ha de ser curt i alfanumèric (p. ex. HBD01): no s\'accepten DNI, NIE, telèfons ni noms amb punts o espais.',
          'En ordinadors compartits, al final de la sessió, fes servir «Pànic RGPD · Esborrar les dades d\'aquest alumne»: esborra només les teves files i les teves exportacions, sense tocar el Taulell Docent ni els altres alumnes.',
        ],
      },
    ],
  },
  {
    id: 'guia',
    title: 'Guia Docent',
    subtitle: 'Rúbriques, avaluació, SAGA i privadesa',
    blocks: [
      {
        heading: 'Accés al Taulell Docent',
        paragraphs: [
          'Ruta /teacher a la mateixa PWA. S\'hi entra amb el PIN definit a VITE_TEACHER_PIN (per defecte 1234): és un accés únic de professorat, sense rols ni permisos diferents (tothom qui hi entra té accés a tot el taulell). És un bloqueig pedagògic d\'UX al navegador (client-side), no seguretat de servidor: la sessió viu a sessionStorage i es tanca en tancar la pestanya.',
          'Si VITE_TEACHER_PIN no està definit, l\'app fa servir 1234 i ho avisa en ambre a la pantalla d\'accés i al Taulell Docent.',
        ],
      },
      {
        heading: 'Rúbriques (0–100 per RA)',
        bullets: [
          'RA4 · anamnesi i exploració: 50 punts per història clínica revisada + 10 per resposta d\'anamnesi (màxim 50).',
          'RA5.6 · tècnica: 100 si s\'ha triat tècnica; 0 si no.',
          'RA6.1 · biologia i RA6.2 · normativa: 100 si el mòdul està completat (documents llegits + test ≥ 75 %); 0 si no.',
          'RA5 · precisió geomètrica: 100 − 5 per grau d\'error vertical; 100 − 6 per grau d\'error horitzontal; 100 − 10 per mm de desviació de centratge; es fa la mitjana dels tres.',
          'RA6 · radioprotecció: 25 armilla + 25 collar tiroidal + 50 zona segura.',
          'Qualitat d\'imatge: 100 − penalitzacions per error (−25 elongació, −30 escurçament, −20 superposició, −35 tall de con, −25 subexposició, −20 sobreexposició) − 2 per grau de desviació vertical i horitzontal.',
        ],
      },
      {
        heading: 'Fórmula de la nota',
        bullets: [
          'Pre-clínica (45 %): mitjana de RA4, RA5.6, RA6.1 i RA6.2.',
          'Simulació (55 %): RA5·0,40 + RA6·0,35 + qualitat·0,25.',
          'Llindars: ≥ 90 Excel·lent · ≥ 75 Notable · ≥ 50 Apte · < 50 No apte.',
          'Aprovat: nota ≥ 50 i operador a la zona segura. Si l\'operador no era a la zona segura, mai no s\'aprova.',
          'Si l\'alumne no ha completat la pre-clínica (salt directe o mode lliure), la nota es calcula només amb la simulació i la interfície ho avisa.',
        ],
      },
      {
        heading: 'SAGA i dades de l\'alumnat',
        bullets: [
          'Importa el CSV del SAGA (NIA; «COGNOMS, NOM»; DNI/NIE) al Taulell. El document es valida en memòria i s\'ofusca (****1234): mai no es desa el DNI/NIE en text pla.',
          'L\'exportació de notes al SAGA/Esfera es fa pel NIA, en CSV de 13 columnes, separador «;», decimals amb coma i BOM UTF-8.',
          'Prohibició expressa: no pugeu CSV del SAGA ni JSON identificables d\'alumnes a eines d\'IA externes; processeu-los sempre localment.',
          'El NIA (Número d\'Identificació de l\'Alumne) és una dada personal identificativa: el CSV del SAGA s\'ha de quedar als canals del centre.',
          'L\'alumnat exporta el JSON pseudonimitzat per defecte (codi o àlies i «Pacient simulat»); la reflexió de procés es mostra a la fitxa de l\'alumne.',
          'El CSV es protegeix contra fórmules (=, +, -, @) amb csvCell() i respecta les cometes i els «;» dins les cometes (RFC-4180).',
        ],
      },
      {
        heading: 'Privadesa i esborrat',
        bullets: [
          'Pànic RGPD de l\'alumne (peu del Dashboard): esborra només les files d\'aquest alumne a analytics/progress, el seu codi/àlies i les seves exportacions locals. No toca el Taulell Docent ni les dades d\'altres alumnes.',
          'Pànic RGPD global (Configuració docent, protegit pel PIN): esborra les bases IndexedDB de l\'app (inclosa OdontoSimTeacherDB), localStorage, sessionStorage i les cachés de dades d\'usuari.',
          'Tots dos preserven la caché app-shell del Service Worker (odonto-sim-*): l\'aplicació continua funcionant 100 % offline després del pànic.',
          'L\'informe de mètriques surt del navegador; no hi ha cap servidor ni cap telemetria.',
        ],
      },
    ],
    links: [
      { label: 'Obrir docs/MANUAL_DOCENT.md al repositori', href: DOC_LINKS.manualDocent },
      { label: 'Obrir la Guia Ràpida Docent', href: DOC_LINKS.guiaRapidaDocent },
    ],
  },
  {
    id: 'glossari',
    title: 'Glossari CA/ES/EN',
    subtitle: 'Terminologia radiològica i normativa (cerca instantània)',
    blocks: [
      {
        heading: 'Com fer-lo servir',
        paragraphs: [
          'Escriu al cercador per filtrar els termes en català, castellà o anglès (no distingeix majúscules ni accents). El glossari parteix del §18.1 del PRD i s\'ha ampliat amb l\'acrònim ALARA, la normativa de referència i el NIA del SAGA.',
        ],
      },
    ],
  },
];

/** Retorna una secció pel seu id */
export function getDocSection(id: DocSectionId): DocSection | undefined {
  return docSections.find((section) => section.id === id);
}
