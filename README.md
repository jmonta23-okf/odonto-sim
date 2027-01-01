# ODONTO-SIM v1.0.4 · Simulador de Radiodiagnòstic Dental

> **PWA web** per a l'alumnat del **CFGS d'Higiene Bucodental** (Mòdul professional 0732 · *Exploració de la cavitat oral*): simulació de la presa radiogràfica dental amb física simplificada (Beer-Lambert), avaluació competencial (RA5 i RA6), Taulell Docent per a l'exportació al SAGA i privacitat per disseny.

**Entorn 100 % simulat · sense radiació real · dades 100 % fictícies.**

> **Línia v2 (branca `feat/ai-studio-v2`, pendent de publicar):** sèrie radiogràfica completa **FMX de 18 plaques** amb negatoscopi digital, **odontograma FDI interactiu**, **visor diagnòstic avançat** (WL/WW, LUT, histograma, lupa, mesures en mm/graus, autoavaluació), **informe PDF 100 % client** (`jsPDF`), **escena 3D procedural** (textures Canvas 2D, operador a zona calenta/segura, mapa de radiació dispersa, posicionador XCP de colors, entorn PBR `RoomEnvironment`), **`ThemeContext`** clar/fosc i `Dashboard` amb il·lustracions SVG en línia (cap imatge externa).

- **Repositori:** https://github.com/jmonta23-okf/odonto-sim.git
- **Incidències:** https://github.com/jmonta23-okf/odonto-sim/issues
- **Preguntes i debat:** https://github.com/jmonta23-okf/odonto-sim/discussions
- **Autoria:** Josep Montañà Piqué (2026)
- **Llicència:** codi **GNU GPL-3.0-or-later** (`LICENSE`) · continguts **CC BY-SA 4.0** (`LICENSE-CONTENT.md`)
- **Declaració d'ús de la IA, privadesa i RGPD:** vegeu [`NOTICE.md`](./NOTICE.md)
- **Especificació de referència:** [`docs/PRD.md`](./docs/PRD.md)

---

## Què és i què hi trobaràs

ODONTO-SIM reprodueix el circuit complet d'una exploració radiogràfica dental des del punt de vista de l'higienista bucodental:

| Fase | Contingut real |
|---|---|
| **Pre-clínica (45 % de la nota)** | Història clínica i anamnesi (8 preguntes), justificació i optimització (ALARA), selecció de la tècnica, biologia de la radiació (amb test), marc normatiu (amb test). Els «avisos de justificació» (embaràs, marcapassos, bifosfonats…) es tracten com a alertes de decisió, no com a contraindicacions absolutes. |
| **Simulació (55 % de la nota)** | Posicionament del tub (angulació vertical/horitzontal, centratge), receptor, paràmetres d'exposició (kV, mA, s) i radioprotecció (armilla de plom, collar tiroidal, zona segura). El dispar genera la imatge **proceduralment en CPU** (atenuació de cada material per Beer-Lambert, suma de capes) i es pinta en **Canvas 2D**. |
| **Avaluació / informe** | Detecció automàtica de 6 errors (elongació, escurçament, superposició, *cone cut*, subexposició, sobreexposició), qualitat diagnòstica (`apt ≥ 80`, `limited ≥ 50`), nota global i exportació JSON pseudonimitzada per defecte (codi o àlies) amb reflexió metacognitiva opcional (màx. 1.000 caràcters). |
| **Pràctica ràpida 3D** (`/sandbox`) | Drecera per practicar el box 3D sense passar per la fase pre-clínica: a `/sandbox` (o `/sandbox/silver`, `/sandbox/gold`) es crea una sessió en mode `free` amb un escenari real i s'entra directe a la simulació. També hi ha el botó **«⚡ Pràctica ràpida 3D»** al Dashboard quan el mode seleccionat és **Lliure**. La pre-clínica queda omesa: l'informe ho indica («Nota calculada només amb la simulació») i aquesta sessió no compta com a missió. |
| **Sèrie FMX (18 plaques) i odontograma FDI** | Dues eines de consulta a la barra de la simulació: l'**odontograma FDI** (32 dents, 1.8–4.8, amb patologies, restauracions, corones, endodòncies i implants, sincronitzat amb el pacient real i amb el botó «establir com a dent objectiu») i el **negatoscopi FMX** de 18 caselles (7 periapicals superiors + 4 *bitewings* + 7 inferiors) amb auto-col·locació, intercanvi de plaques, comprovació d'errades de muntatge, ompliment de referència i exportació PNG. |
| **Visor diagnòstic** | Finestra/nivell i amplada, gamma, nitidesa, auto-ajust (percentils 2–98), 4 taules de color (grisos, endodòncia, càries, os), histograma en directe, lupa 2,6×, mesures calibrades en mm i graus segons el receptor, comparativa costat a costat, comprovació de zones diagnòstiques i autoavaluació. |
| **Taulell Docent** | Importació del CSV del SAGA (NIA + cognoms, nom + document), importació de JSONs de mètriques, analítica de cohort, exportació de notes al **SAGA/Esfera** (CSV de 13 columnes, separador `;`, decimal `,`, BOM UTF-8) i llibreria de patologies. |

### Xifres reals d'aquesta versió (verificades al codi)

- **9 missions** (3 Bronze + 3 Plata + 3 Or) al Dashboard.
- **6 insígnies reals** (`src/shared/utils/badges.ts`), calculades a partir de l'històric de sessions: `first-shot`, `radiation-guardian`, `angle-master`, `clinical-eye`, `preclinical-expert`, `bronze-complete`.
- **2 patologies ocultes** al motor d'escenaris (`src/data/patientGenerator.ts`); **6** a la llibreria docent (`src/teacher/PathologyLibrary.tsx`), ampliable.
- **Generació procedural Beer-Lambert en CPU + Canvas 2D** (no és *ray tracing* WebGL/GLSL; el disseny 3D amb Three.js dona suport visual a l'escena).
- **Avaluació: `45 % Pre-Clínica + 55 % Simulació`** (`RA5·0,40 + RA6·0,35 + qualitat·0,25` dins la simulació) · **Apte ≥ 50/100** (5,0/10) · llindars: `≥ 90` Excel·lent, `≥ 75` Notable, `≥ 50` Apte.
- **Pànic RGPD real en dos àmbits**: *alumne* (Dashboard) esborra només les seves files i exportacions; *global* (Taulell Docent, protegit pel PIN) esborra totes les bases IndexedDB de l'app (inclosa `OdontoSimTeacherDB`), `localStorage` i `sessionStorage`. Tots dos preserven la caché app-shell del Service Worker (`odonto-sim-*`) perquè l'app continua funcionant offline (confirmació en 2 passos amb `ESBORRAR`, focus trap i `Escape`).
- **Login docent amb PIN** (`VITE_TEACHER_PIN`, per defecte `1234`): **bloqueig pedagògic d'UX client-side**, no seguretat de servidor. Si la variable no està definida, l'app ho **avisa en ambre** a l'accés docent i al Taulell.
- **Idiomes:** `ca` **complet** (190 claus); `es` i `en` amb paritat de claus (190/190) però **parcials** (navegació i pantalla principal) — la traducció integral arriba a la `v1.1`.
- **PWA offline real** (~2,8 MB de `dist/`): service worker propi generat al build (`dist/sw.js`, font a `src/shared/utils/swSource.ts`), precache de tot el bundle amb **`'/'`** (mai `'/index.html'`, que Cloudflare redirigeix), navegació SPA *network-first* amb fallback a la còpia local de `'/'` (reconstruint respostes redirigides), `/assets/*` *cache-first*, neteja de cachés antigues `odonto-sim-*`, `public/_headers` amb `no-cache` per a `sw.js` i `index.html` i avís de «nova versió disponible» / «sense connexió» (sense recarregar a la primera visita).
- **Sostenibilitat `[OIA-09]`**: tot és local (sense servidor, sense telemetria, sense crides al núvol); el bundle es descarrega una sola vegada i després funciona offline. **Cap petició externa**: les tipografies són del sistema (Google Fonts es va retirar a la v2) i les 3 fotografies il·lustratives de la portada són WebP local (~143 kB, generades amb IA i etiquetades com a tals).
- **Escena 3D procedural (v2):** gabinet, butaca, unitat de raigs X, operador i pacient amb geometria i textures **Canvas 2D** generades en temps d'execució (`clinicalTextures.ts`), entorn PBR local amb `RoomEnvironment` + `PMREMGenerator` (cap `.hdr` extern), mapa de radiació dispersa amb llei inversa del quadrat i ombra de la mampara (2 mm Pb), posicionador **XCP** codificat per colors i `darkMode: 'class'`.
- **Informe PDF (v2):** `jsPDF` en un chunk propi (`vendor-pdf`), generat al navegador, amb **pseudonimització per defecte** (pacient com a «Pacient simulat», alumne com a «Codi: …»).
- **FMX i odontograma (v2):** 18 caselles FMX (`fmxConfig.ts`), odontograma FDI sincronitzat amb `patient.teeth` i síntesi de plaques de referència amb el mateix motor Beer-Lambert.

---

## Requisits

- **Node.js `>= 20.19`** (recomanat **`>= 22.12 LTS`**) — vegeu `engines` a `package.json`.
- Navegador modern amb IndexedDB, Service Worker i Canvas 2D (Chrome, Edge, Firefox, Safari recents).

No cal cap servidor ni cap base de dades: **tot és client-side**.

---

## Instal·lació i execució

```bash
git clone https://github.com/jmonta23-okf/odonto-sim.git
cd odonto-sim
npm ci

# desenvolupament (http://localhost:5174)
npm run dev

# comprovacions (Definition of Done)
npx tsc -b
npm run lint
npm test
npm run build

# previsualitzar el build de producció (PWA inclosa)
npm run preview
```

L'ordre de comprovacions és el mateix que executa la CI (`.github/workflows/ci.yml`, Node 22).

---

## Desplegament a Cloudflare Pages

| Paràmetre | Valor |
|---|---|
| Repositori | `jmonta23-okf/odonto-sim` |
| Comanda de build | `npm run build` |
| Directori de sortida | `dist` |
| Versió de Node | `22` |
| SPA fallback | Cloudflare Pages ja reescriu les rutes desconegudes a `/index.html`; el service worker també ho fa offline |

> `vite.config.ts` té `base: '/'` **a propòsit**: un `base: './'` trencaria les rutes de `BrowserRouter` com `/teacher/*` o `/debriefing/:id` en un hosting amb subrutes. El bundle apunta a `/assets/...` i `/sw.js` absolutament.

---

## Variables d'entorn

Vegeu `.env.example` (el `.env` real no es versiona):

| Variable | Per defecte | Ús |
|---|---|---|
| `VITE_DEV_MODE` | `false` | `true` mostra el panell de desenvolupador (`DevPanel`). **En producció sempre `false`**. |
| `VITE_DEFAULT_LANGUAGE` | `ca` | Idioma inicial (català = idioma complet). |
| `VITE_DEFAULT_SIMULATION_MODE` | `tutorial` | Mode inicial (`tutorial` / `exam` / `free`). |
| `VITE_DB_NAME` | `OdontoSimDB` | Nom de la base IndexedDB local. |
| `VITE_APP_VERSION` | `1.0.4` | Versió mostrada a la UI. |
| `VITE_DEV_ANALYTICS` | `false` | Instruments de desenvolupament. |
| `VITE_TEACHER_PIN` | `1234` | PIN d'accés al Taulell Docent (**bloqueig d'UX client-side**, no seguretat). |

---

## Privadesa i RGPD (resum)

- **Zero telemetria** i cap backend: les dades viuen a l'IndexedDB del navegador (`OdontoSimDB`, `OdontoSimTeacherDB`).
- **DNI/NIE mai en text pla**: el CSV del SAGA es valida en memòria i només es persisteix la versió ofuscada (`****1234`); per exportar notes només cal el **NIA**.
- **Pseudonimització per defecte** (codi o àlies d'alumne; pacient = «Pacient simulat»). El codi es valida de manera estricta (`studentCode.ts`): es rebutgen DNI/NIE, telèfons i noms amb punts o espais.
- **El NIA és dada personal identificativa**: el CSV del SAGA (NIA + cognoms i nom) s'ha de quedar als canals del centre. Les cel·les del CSV es protegeixen contra fórmules (`csvCell`) i el parser del SAGA és RFC-4180 *quote-aware*.
- **«Pànic RGPD»** en dos àmbits (alumne / global) amb confirmació; preserva la caché app-shell del Service Worker.
- **No pugeu CSV del SAGA ni JSON identificables d'alumnes a eines d'IA externes**: processeu-los sempre localment `[OIA-03]` `[OIA-37]`. Els avisos són a les pantalles d'importació/exportació.
- Detall complet a [`NOTICE.md`](./NOTICE.md).

---

## Estructura del projecte

```text
ODONTO-SIM/
├── index.html                 # entrada Vite (manifest PWA, favicon; sense fonts externes)
├── vite.config.ts             # base '/' + plugin PWA propi (genera dist/sw.js)
├── public/
│   ├── _headers               # Cloudflare Pages: no-cache per a sw.js i index.html
│   ├── favicon.svg
│   ├── icon-192.png · icon-512.png · icon-maskable-*.png  # icones PWA (Pillow)
│   └── manifest.json          # manifest PWA
├── src/
│   ├── app/                   # Dashboard, PreparationPage, SimulationLayout, Debriefing
│   ├── data/                  # database.ts (Dexie v2), studentProgress.ts, patientGenerator.ts
│   ├── i18n/                  # config.ts (ca 190 claus · es/en 190) + test de paritat
│   ├── modules/
│   │   ├── anamnesis/         # història clínica, justificació, biologia, normativa
│   │   ├── environment/       # gabinet 3D, textures Canvas 2D (clinicalTextures), operador, armilla, mapa de radiació dispersa
│   │   ├── fmx/               # sèrie FMX de 18 plaques (fmxConfig), negatoscopi i odontograma FDI
│   │   ├── xray-engine/       # física Beer-Lambert (CPU), OPTIMAL_ANGULATIONS, Canvas 2D, LUT/histograma
│   │   ├── positioning/       # angulacions, centratge, receptor, XCP
│   │   ├── exposure-control/  # kV/mA/s, dosi estimada, dispar
│   │   ├── radioprotection/   # armilla, collar, zona segura
│   │   ├── patient-avatar/    # pacient 3D, perfil visual (patientAppearance), posicionador XCP
│   │   └── evaluation/        # visor diagnòstic (ImageViewer), histograma, comparativa, autoavaluació
│   ├── assets/images/        # 3 fotografies il·lustratives de portada (.webp, generades amb IA)
│   ├── shared/
│   │   ├── components/        # SafetyBanner, PanicRgpdButton, PwaNotice, DevPanel, Dialogs, LanguageSwitcher…
│   │   ├── hooks/             # useSimulationStore (Zustand), SimulationProvider, ThemeProvider/useTheme
│   │   └── utils/             # scoring.ts, badges.ts, exportMetrics.ts, exportPdf.ts (jsPDF), panicRgpd.ts, csvSafety.ts, studentCode.ts, swSource.ts, urlSafety.ts, ClinicalAudio.ts
│   ├── teacher/               # Taulell Docent (SAGA, cohorts, JSONs, llibreria, SAGA CSV, errorTrends)
│   └── types/                 # tipus i enums clínics (FDI, errors, escenaris, analytics)
├── docs/
│   ├── PRD.md                 # especificació + «Estat real v1.0.0 vs especificació inicial»
│   ├── MANUAL_DOCENT.md       # manual del professorat
│   ├── GUIA_RAPIDA_DOCENT.md  # guia d'una pàgina
│   └── SESSION_LOG.md         # registre dels Sprints 0–4
├── AGENTS.md                  # handoff per a agents d'IA (arquitectura, DoD, flux de branques)
├── NOTICE.md                  # IA (art. 50 RIA), privadesa, llicències, canals públics
├── LICENSE                    # GPL-3.0 íntegra (text oficial)
├── LICENSE-CONTENT.md         # CC BY-SA 4.0 (continguts)
└── .github/workflows/ci.yml   # tsc · lint · test · build (Node 22)
```

---

## Marc normatiu de referència

- **RD 769/2014**, de 12 de setembre — Títol de Tècnic/a Superior en Higiene Bucodental (Mòdul 0732).
- **RD 601/2019**, de 18 d'octubre — Justificació i optimització (ALARA) de les exposicions mèdiques.
- **RD 1085/2009**, de 3 de juliol — Instal·lació i utilització d'aparells de raigs X amb fins de diagnòstic mèdic (modificat pel RD 1029/2022).
- **RD 1029/2022**, de 20 de desembre — Protecció de la salut contra els riscos derivats de les radiacions ionitzants (transposa la Directiva 2013/59/EURATOM i deroga el RD 783/2001).
- **RD 1976/1999**, de 23 de desembre — Criteris de qualitat en radiodiagnòstic.
- **CSN** — Guia de Seguretat **GS 5.11** (instal·lacions mèdiques de raigs X) i Instrucció **IS-17** (acreditació del personal).
- **ICRP 103** i criteris de la **SEPR**.

---

## Tests i qualitat

| Comanda | Què comprova |
|---|---|
| `npx tsc -b` | 0 errors de tipus |
| `npm run lint` | ESLint 9 (flat config) — 0 errors |
| `npm test` | **23 fitxers / 284 tests** (Vitest): integritat normativa, SAGA sense DNI en clar, Pànic RGPD (alumne/global), exportMetrics i pseudonimització, XRayEngine, síntesi radiogràfica, scoring, badges, csvExporter, paritat i18n, Service Worker, codi d'alumne, geometria 3D, FMX 18 plaques, utils diagnòstiques, errorTrends, perfil del pacient i física de la radiació dispersa |
| `npm run build` | `tsc -b && vite build` + generació de `dist/sw.js` (precache real) |

---

## Limitacions conegudes i full de ruta

**v1.1**
- Traducció integral `es`/`en` (ara paritat de claus però textos parcials).
- Auditoria formal d'accessibilitat amb axe/Lighthouse.
- Guies docents ampliades i rúbriques exportables.

**v2.0**
- **15 missions** (5+5+5) i **10 patologies ocultes** al motor.
- Motor de física amb shaders WebGL/GLSL (*ray tracing* complet) mantenint el fallback CPU.
- Analítica de cohort avançada (tendències per alumne ja a la v2) i rúbriques exportables.

> Tot el que hi ha sota `docs/PRD.md` s'ha contrastat amb el codi: el quadre «Estat real v1.0.0 vs especificació inicial» del PRD separa què està fet i què queda per a les versions següents.

---

*ODONTO-SIM v1.0.0 · Josep Montañà Piqué · 2026 · GPL-3.0-or-later (codi) i CC BY-SA 4.0 (continguts) · Entorn 100 % simulat, sense radiació real.*
