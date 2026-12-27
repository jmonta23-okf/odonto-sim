# ODONTO-SIM · Agent Handoff

> Relleu per a agents d'IA. Versió curta i verificada (Sprint 4, v1.0.0).
> El registre de sessions viu a [`docs/SESSION_LOG.md`](docs/SESSION_LOG.md).
> Regla d'or: si no està escrit aquí o al registre, no existeix.

---

## 📋 Visió general

**ODONTO-SIM** — Simulador de radiodiagnòstic dental per a l'alumnat del **CFGS d'Higiene Bucodental** (Mòdul 0732 · *Exploració de la cavitat oral*, RA5 i RA6; Títol RD 769/2014). **PWA web** desplegable a Cloudflare Pages, 100 % client-side, offline real.

- **Idioma principal:** català normatiu (idioma complet, 92 claus); `es` i `en` amb paritat de claus però parcials (traducció integral a la `v1.1`).
- **Llicència:** GNU GPL-3.0-or-later (codi, `LICENSE` íntegra oficial) + CC BY-NC-SA 4.0 (continguts, `LICENSE-CONTENT.md`). Declaracions a `NOTICE.md`.
- **Entorn:** sense backend. IndexedDB amb Dexie (`OdontoSimDB` per a l'alumne, `OdontoSimTeacherDB` per al docent).
- **Repositori:** `jmonta23-okf/odonto-sim` · branca `main` · CI a `.github/workflows/ci.yml`.
- **Entorn Node Linux del contenidor:** `export PATH=/opt/hermes/tools/node-26.12.1-linux-arm64/bin:$PATH`.

## 🏗️ Stack (versions reals de `package.json`)

React 18.3.1 · Vite 5.3.1 · TypeScript 5.5.2 · Tailwind CSS 3.4.4 · Dexie 4.4.3 · Zustand 4.5.4 · react-router-dom 6.24.0 · i18next 23.11.5 · react-i18next 14.1.2 · Three.js 0.166.1 · @react-three/fiber 8.16.8 · @react-three/drei 9.108.1 · lucide-react 0.400.0 · Vitest 1.6.0 · ESLint 9.6.0 · typescript-eslint 8.61.0.
Requisit: **Node.js `^20.19.0 || >=22.12.0`** (`engines`). No instal·lar `vite-plugin-pwa` ni cap binding de plataforma.

## 🗄️ Base de dades (Dexie `OdontoSimDB`, versió 2)

| Taula | Key | Contingut |
|---|---|---|
| `analytics` | `id` | **`CompletedSessionRecord`** (`src/data/studentProgress.ts`): `studentId` sanititzat, `scenarioId`, `missionId` (sense sufix temporal), `missionTier`, `timestamp`, `overallScore`, `preClinicalCompleted/Score`, `ra4/ra56/ra61/ra62Score`, `simulationScore`, `ra5Score`, `ra6Score`, `imageQuality`, `maxGeoErrorDeg`, `pathologyDetected`, `pathologiesDiscovered`, `passed`, `inSafeZone`, `attempts`, `xp`. Índexs: `id, studentId, missionId, missionTier, timestamp` |
| `progress` | `studentId` | `StudentProgress`: `totalXP`, `level = floor(XP/500)+1`, `completedMissions`, `unlockedAchievements`, `imageGallery`, `sessionHistory` |
| `patients` | `id` | avatars simulats |
| `images` | `id` | imatges radiogràfiques generades |
| `scenarios` / `missions` / `achievements` | `id` | catàlegs (la UI fa servir `SCENARIO_TEMPLATES` i llistes en codi) |

- **`clearAllData()`** (`src/data/database.ts`) buida **les 7 taules** (el fa servir el botó «Pànic RGPD»).
- **`saveCompletedSession()`** és **idempotent** (si `id` existeix retorna `{ saved: false }`): no duplica si es recarrega `/debriefing`.
- XP per sessió: `10 × nota` si aprovada, `5 × nota` si no.

## 🧭 Routing (`src/App.tsx`)

| Ruta | Component | Notes |
|---|---|---|
| `/` | `Dashboard` | estadístiques reals de l'alumne (`loadStudentSummary`), 9 missions, 6 insígnies, selector d'idioma |
| `/preclinical` | `PreClinicalPhasePage` | fase pre-clínica (6 pestanyes) |
| `/preparation` | `PreparationPage` | preparació i seguretat |
| `/simulation` | `SimulationLayout` | posicionament + exposició + imatge |
| `/sandbox` i `/sandbox/:tier` | `SandboxEntry` | **pràctica ràpida 3D**: crea una sessió `startSandboxSession(tier)` (`simulationMode: 'free'`, `preClinicalData: null`, àlies `DEMO3D` si no n'hi ha) i munta `SimulationLayout` directament. Recarregar (F5) o obrir l'URL en una pestanya nova torna a entrar al box. El Dashboard només mostra el botó «⚡ Pràctica ràpida 3D» en mode **Lliure**. |
| `/debriefing` i `/debriefing/:sessionId` | `Debriefing` | informe; **desa la sessió a OdontoSimDB** (`saveCompletedSession`) |
| `/teacher` i `/teacher/*` | `RequireTeacher` → `TeacherApp` | si no hi ha sessió docent mostra `TeacherLogin` |
| `*` | rutes de l'alumne | `BrowserRouter` + `base: '/'` |

`VITE_DEV_MODE=true` (només dev) mostra el `DevPanel`. En producció `false`.

## 🔐 Sessió docent i privadesa

- **Login docent:** selector de rol (`docent`/`admin`/`higiene`) + **PIN** (`import.meta.env.VITE_TEACHER_PIN || '1234'`). Sessió a `sessionStorage` (`odontosim_teacher_session`, `{role, loginAt}`). És un **bloqueig pedagògic d'UX client-side, no seguretat criptogràfica**.
- **SAGA:** el CSV (`#;"ALUMNE";"DOCUMENT IDENTITAT"`, BOM UTF-8) es valida en memòria; el document es desa **ofuscat** (`****1234`) o buit; duplicats de NIA i de document detectats amb `Set` en memòria. Mai text pla persistit.
- **`exportMetrics.ts`:** `{ anonymized = true, reflection }` — per defecte omet `student.name` i posa `patient.name = 'Pacient simulat'`; `reflection` màx. 1.000 caràcters (trim). `sanitizeStudentAlias()`.
- **`panicRgpd.ts`:** `executePanicRgpd()` esborra `OdontoSimDB`, la BD amb el nom històric heretat del generador inicial (cadena literal dins `panicRgpd.ts`), `OdontoSimTeacherDB` i les BD `OdontoSim*` que reporti el navegador; `localStorage`; `sessionStorage`; `caches`. `PanicRgpdButton` = diàleg en 2 passos amb `ESBORRAR` i `Escape` (Dashboard + TeacherSettings).
- **Prohibició `[OIA-03]` `[OIA-37]`:** cap CSV del SAGA ni JSON identificable d'alumnes a eines d'IA externes. Avís ambre a `StudentImporter`, `JSONUploader` i `ExportSAGA`.

## 🩻 Motor radiogràfic (`src/modules/xray-engine/XRayEngine.ts`)

- **Física:** atenuació per material (`RADIOLOGICAL_MATERIALS`: `AIR < SOFT_TISSUE < BONE < DENTIN < ENAMEL < METAL`, `LEAD = Infinity`) combinada amb **`beerLambertIntensity(Σμ·x) = e^(−Σμ·x)`**, generació **procedural en CPU** (256×320 per `ReceptorSize.Size0`, etc.) i pintat en **Canvas 2D**. No és *ray tracing* WebGL/GLSL.
- **`OPTIMAL_ANGULATIONS`**: taula de les **32 dents FDI** (maxil·lar positiu, mandíbula negatiu).
- **Errors:** elongació `vErr < −5°`, escurçament `vErr > +5°`, superposició `|hErr| > 3°`, *cone cut* (desviació > tolerància), subexposició `< 0,5×`, sobreexposició `> 2,0×` (`kV·mA·t` respecte de l'òptim).
- **Qualitat:** `score = 100 − penalitzacions − 2·|vErr| − 2·|hErr|`; `apt ≥ 80`, `limited ≥ 50`, `not_apt < 50`.
- `XRayEngine` s'importa **estàticament** (store i DevPanel); no barrejar `import()` dinàmic i estàtic.

## 🧮 Puntuació (`src/shared/utils/scoring.ts`)

- **Pre-clínica (45 %):** `(RA4 + RA5.6 + RA6.1 + RA6.2) / 4` — RA4 = 50 (història) + 10/resposta d'anamnesi (màx. 50); RA5.6 = tècnica; RA6.1 = biologia; RA6.2 = normativa.
- **Simulació (55 %):** `RA5·0,40 + RA6·0,35 + qualitat·0,25`; RA6 = 25 armilla + 25 collar + 50 zona segura.
- **Sense pre-clínica:** `simulationOnly: true` i nota = simulació (la UI ho avisa).
- **Llindars:** `≥ 90` Excel·lent · `≥ 75` Notable · `≥ 50` Apte · `< 50` No apte. **`passed = overall ≥ 50 && inSafeZone`**.
- Reutilitzat a `Debriefing`, `exportMetrics` i `csvExporter` (`gradeFor`, `PASS_SCORE`).

## 🏅 Insígnies (`src/shared/utils/badges.ts`)

6 insígnies pures avaluades sobre `CompletedSessionRecord[]`: `first-shot` (1 sessió aprovada) · `radiation-guardian` (3 sessions amb `ra6Score === 100`) · `angle-master` (`maxGeoErrorDeg ≤ 2`) · `clinical-eye` (`pathologyDetected`) · `preclinical-expert` (`preClinicalScore ≥ 90`) · `bronze-complete` (3 `missionId` Bronze aprovades). El Dashboard mostra desbloquejades/pendents.

## 📚 Docs i normes

- `NOTICE.md` — IA (art. 50 RIA): **sense IA en temps d'execució**; eines de desenvolupament (generador inicial assistit, Hermes Agent / Kai, revisió externa assistida — detall a `NOTICE.md`); privadesa/RGPD; art. 32 TRLPI; canals públics; WCAG pendent d'auditoria.
- `docs/PRD.md` — especificació + quadre «Estat real v1.0.0 vs especificació inicial».
- `docs/MANUAL_DOCENT.md`, `docs/GUIA_RAPIDA_DOCENT.md`, `docs/SESSION_LOG.md`.
- Marc legal: **RD 769/2014**, **RD 601/2019**, **RD 1085/2009**, **RD 1029/2022**, **RD 1976/1999**, **CSN GS 5.11** i **IS-17**, ICRP 103. *Mai* les quatre cites errònies del Sprint 0 (decret inexistent de 2018, títol d'Acuicultura, instrucció del CSN de centrals nuclears i enllaç BOE erroni); el test de regressió les vigila.
- Tests de regressió: `src/modules/anamnesis/__tests__/normativeIntegrity.test.ts` (les cadenes prohibides es construeixen per concatenació).

## ⚡ Pràctica ràpida 3D (`/sandbox`)

- `startSandboxSession(tier = 'bronze')` (Zustand) → `createSandboxScenario(tier)` (`src/data/sandboxScenario.ts`): reutilitza `generateRandomScenario`, id `sandbox_<tier>_<timestamp>` (no compta com a missió perquè `normalizeMissionId` el deixa com a `sandbox_bronze`), `simulationMode: 'free'`, `currentPhase: 'preparation'` (Fase A del box), `exposureAttempts: 0`, `preClinicalData: null` (la nota surt amb `simulationOnly: true`).
- Si no hi ha `studentName`, assigna l'àlies **`DEMO3D`** (no apareix el modal de registre).
- A `SimulationLayout` hi ha una cinta verda discreta en flux (no tapa els controls) quan `simulationMode === 'free'` i no hi ha `preClinicalData`: «Mode pràctica ràpida 3D · Fase pre-clínica omesa (no avalua RA4/RA6.1/RA6.2)» + «Tornar a l'inici».
- `DevPanel` continua **només** amb `VITE_DEV_MODE=true` (en producció `false`).

## ✅ Definition of Done (obligatòria abans de tancar qualsevol tasca)

```bash
export PATH=/opt/hermes/tools/node-26.12.1-linux-arm64/bin:$PATH
npx tsc -b        # 0 errors
npm run lint      # 0 errors (queden avisos no bloquejants: no-explicit-any i react-refresh)
npm test          # 9 fitxers / 80 tests, 100 % verd
npm run build     # OK, dist/ < 2 MB, amb dist/sw.js generat (precache real)
```

- Català normatiu a tota la UI i documentació nova o modificada.
- No silenciar errors amb `eslint-disable` ni `as any`.
- Després de tocar codi compartit: actualitzar `docs/SESSION_LOG.md` i aquest `AGENTS.md` si canvia l'arquitectura.

## 🌿 Flux de Git i branques (regla permanent)

- Branques de treball: **`feat/*`** per a funcionalitats i **`fix/*`** per a correccions; integració a **`main`** via PR amb la CI en verd (`.github/workflows/ci.yml`).
- **Mai `push` directe a `main`** sense ordre explícita de l'autor. **Mai** fer servir el repo pare `kai-knowledge.git` per a ODONTO-SIM.
- No fer `git init`, `commit` ni `push` si l'encàrrec no ho demana explícitament.
- Missatges de commit en català, en imperatiu, amb l'abast (`feat(scoring): …`).

## 🤝 Política *human-in-the-loop* (`[OIA-08]` `[OIA-10]` `[OIA-29]`)

- L'agent **proposa, implementa i verifica**; **l'autor humà decideix** què s'accepta i valida la qualitat clínica i normativa.
- Cap canvi de contingut clínic/normatiu sense contrast amb la font oficial (BOE, CSN) i sense passar els tests de regressió.
- Mai tractar dades reals d'alumnat amb eines d'IA externes (`[OIA-03]` `[OIA-37]`).
- Si una font no es pot verificar, dir-ho explícitament i no inventar-ne el contingut.
