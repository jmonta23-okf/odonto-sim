# ODONTO-SIM · Registre de sessions

> Registre cronològic del desenvolupament d'ODONTO-SIM (de més nou a més antic).
> Entorn de treball: Node Linux `v26.12.1` (`export PATH=/opt/hermes/tools/node-26.12.1-linux-arm64/bin:$PATH`).
> DoD de cada sprint: `tsc -b` 0 · `npm run lint` 0 errors · `npm test` 100 % verd · `npm run build` OK.

---

## Template de sessió

```markdown
### Sprint N — <Què s'ha fet> (<data>)
- <Canvis, fitxer a fitxer>
- **Decisions:** <per què>
- **Bug fix:** <si n'hi ha>

#### Verificació
- `tsc -b` · `lint` · `test` · `build`

#### Per al proper agent
1. <Primera tasca prioritària>
```

---

## v1.0.3 — Fixos universals de `sanitat-sim-template v1.3.2` (SW Cloudflare, Pànic alumne/global, CSV segur, codis estrictes, RIA 2026/1744) — 2026-12-27

- **Service Worker Cloudflare-safe:** font extreta a `src/shared/utils/swSource.ts` (`buildServiceWorkerSource`), usada per `odontoSimServiceWorker()`; precache amb **`'/'`** (mai `'/index.html'`), fallback de navegació SPA a `caches.match('/')` amb reconstrucció si `hit.redirected`, cache-first per a `/assets/*` i xarxa de reserva per a la resta. `public/_headers` amb `Cache-Control: no-cache, no-store, must-revalidate` per a `/sw.js` i `/index.html`. Nou `serviceWorker.test.ts` (generador + `dist/sw.js`).
- **Icones PWA PNG** generades amb Pillow (aproximació de `favicon.svg`; el contenidor no té cap rasteritzador SVG): `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`; `manifest.json` i `apple-touch-icon` actualitzats. El precache passa de 9 a **13 fitxers** (el generador exclou `_headers`, `_redirects`, `wrangler.json` i `.assetsignore`: Cloudflare no els serveix per HTTP i un 404 faria fallar `cache.addAll()`).
- **`PwaNotice`:** guard `hadController` — `controllerchange` no recarrega la pàgina a la primera visita; només amb «Actualitza» o si un controlador previ ha estat substituït.
- **Pànic RGPD en dos àmbits:** `panicRgpd.ts` amb `PanicEnv`, `deleteIndexedDbSafe(errors)`, `clearCachesSafe(errors)` (només cachés `odonto-sim-user-data*`, **preserva l'app-shell `odonto-sim-*`**), `defaultPanicEnv` que propaga `errors[]` i llança si alguna part falla; nou `executeStudentPanic(studentId)` / `defaultStudentPanicEnv(studentId)` (només files d'aquest alumne a `analytics`/`progress` insensible a majúscules, el seu `odontosim_student_name` i les seves exportacions; **no toca** `OdontoSimTeacherDB` ni altres alumnes). `PanicRgpdButton` amb `variant` (`student` al Dashboard, `global` a TeacherSettings), focus trap (Tab/Shift+Tab), `Escape`, retorn del focus i autofocus al camp `ESBORRAR`.
- **CSV segur:** `src/shared/utils/csvSafety.ts` amb `csvCell()` (neutralitza `= + - @`, tabulador i `
`, quoting RFC-4180) aplicat a totes les cel·les de `csvExporter.ts`; sense dades → `—` (mai zeros falsos); el parser del SAGA és *quote-aware* i s'ha afegit test de `;` dins de cometes i `""` escapat.
- **Codis d'alumne estrictes:** `src/shared/utils/studentCode.ts` (2–12 alfanumèrics amb ≥ 1 dígit; rebutja DNI/NIE, telèfons i noms amb punts/espais/accents) integrat a `StudentRegistrationModal` amb `role="alert"`.
- **Terminologia:** «anonimitzat» → **«pseudonimitzat (codi/àlies)»** a `Debriefing`, `StudentRegistrationModal`, `documentationContent`, `NOTICE.md` i `README.md`; avís explícit que el **NIA és dada personal identificativa** a `ExportSAGA` i a la capçalera de `csvExporter.ts`.
- **PIN d'exemple:** `DefaultPinWarning` (ambre) a `TeacherLogin` i `TeacherLayout` quan `VITE_TEACHER_PIN` no està definit (`src/teacher/utils/pinConfig.ts`).
- **URLs segures:** `src/shared/utils/urlSafety.ts` (`isSafeHttpUrl`) filtra els enllaços de `DocumentationModal` i `LegalFramework`.
- **`NOTICE.md`:** Reglament (UE) **2026/1744** amb calendari (art. 4 i 5: 2/02/2025 + nova redacció de l'art. 4: 27/07/2026; art. 50: 2/08/2026; art. 5(1)(ba)–(bb) i fi de la pròrroga de l'art. 111(4): 2/12/2026; Annex III: 2/12/2027; Annex I: 2/08/2028); separació **art. 13 TRLPI** (exclusió de normes) vs **art. 32 TRLPI** (cita i il·lustració docent); cita completa de les *Orientacions IA 2026* (setembre 2026, CC BY 4.0); Pànic i pseudonimització descrits; Service Worker i `_headers` documentats.
- **Contrast:** `text-[10px]`/`text-[11px]` fora dels fitxers tocats; `text-slate-500` sobre fons clar passat a `text-slate-600`.
- **Versió 1.0.3** a `package.json`, `package-lock.json`, `.env` i `.env.example`.

#### Verificació
- `npx tsc -b` 0 · `npm run lint` 0 errors (19 avisos) · `npm test` **18 fitxers / 208 tests** · `npm run build` OK (`dist/` 1,80 MB, `dist/sw.js` regenerat: 13 fitxers precachejats, 1.834 kB; `'/'`, 0 `'/index.html'` i 0 `'/_headers'`).

---

## Sprint 5.1 — Radiografia dental realista (`XRayEngine`) + proporcions del pacient 3D — 2026-12-27

**Causa arrel del «gris pla» (Fase D amb APTE 92 %):**
- `rayIntersectsTooth()` calculava la distància dent–raig incloent la **z del focus** (`z = -20 cm`): `distance ≈ 20 cm` sempre superava `toothRadius * 3` (≤ 1,5 cm) → **cap dent no atenuava mai**. Tot el que quedava era una constant (`2 × 0,15 × 1,5` de teixit tou + `0,40 × 1,5` d'os = 1,05) → `pixel = 0,35 × 255 = 89` a tots els píxels (i la mateixa xifra a tot l'escenari), de manera que la imatge era un rectangle gris uniforme amb nota de qualitat 92 (la nota surt dels errors geomètrics, no del contingut).
- A més, el mapa d'escriptura era intensitat `I₀·e^(-μx)` (radiopac = fosc) mentre el visor espera radiopac = blanc, i el contrast es mapejava amb `WL 128 / WW 255` sobre un valor constant.

**Solució — `src/modules/xray-engine/RadiographSynthesizer.ts` (nou, ~700 línies, 100 % CPU, 20-100 ms per imatge):**
- Model 2D d'anatomia amb pila de materials per píxel i Beer-Lambert acumulatiu (`μ` per mm): teixit tou, os trabecular amb **textura reticular** (2 octaves de value noise + línies fosques), os cortical de la cresta, esmalt, dentina, polpa, metall.
- **3-4 dents adjacents** segons la dent objectiu FDI, amb morfologia per tipus: incisiva (vora incisal), canina (cúspide única), premolar (2 cúspides, 1-2 arrels), molar (2 cúspides, **2 arrels** a la mandíbula i **3** al maxil·lar), arrels còniques corbades amb conductes radiculars, cambra pulpar, cap d'esmalt brillant, **PDL** (línia fosca) i **làmina dura** (vora blanca).
- Referències: **sòl del si maxil·lar** (molars superiors) i **conducte mandibular** (molars inferiors).
- Patologies i restauracions: càries interproximal en falca, quist periapical (halo fosc a l'àpex) i restauració radiopaca saturada.
- Errors **reals en la imatge**: elongació/escurçament (escala vertical), superposició (contacte encavalcat), tall de con (zona blanca corbada amb vora suau), sub/sobreexposició (guany d'exposició) i **soroll quàntic** dependent de la dosi.
- Corba de to: vel de base 26 + `(A/A_max)^0,9` → negres profunds, grisos rics i blancs nítids; llavor determinista a partir de l'escenari (mateixa presa = mateixa imatge).
- `XRayEngine.generateRadiographicImage` reescrit per cridar el sintetitzador (fora `calculateRayAttenuation`, `rayIntersectsTooth` i `FOCAL_DISTANCE`, que eren codi mort); `ImageViewer` amb finestra inicial **WL 132 / WW 236**.
- Tests: `XRayEngine.test.ts` ampliat a **21 tests** amb contrast real (sd > 45, foscos > 5 %, brillants > 3 %), bandes de corones vs os, morfologia per dent, diferència mesurable amb elongació/escurçament/superposició/càries/quist/restauració/sub-exposició, tall de con amb cantonada blanca, determinisme i temps < 500 ms.

**Pacient 3D (proporcions i estètica de maniquí):**
- `patientGeometry.ts`: coll **curt i ample** (radi 0,058, visible **0,059 m**: abans 0,105), collar tiroidal fi a la base; **perfil únic del cap** (`HEAD_PROFILE` + `headRadiusAtY()`) de mentó a coroneta (fora les esferes de crani/galtes i la boleta del mentó); ulls, celles i nas sobre la superfície real (relleu suau, sense llavis de salsitxa); boca com a **obertura ovalada neta** (cavitat fosca + vora fina) amb arcades nítides a dins.
- `sceneLayout.ts`: `HEAD_CENTER` (1,310 m), `ORAL_TARGET` (1,260 m), `NAPE_POINT` i `HEADREST_POSITION` (1,275 m) — el braç IK continua arribant a tots els extrems dels sliders (1,55 m < 2 × 0,80 m).
- Corretges de l'armilla **recolzades** sobre l'espatlla (tram davant → coll → esquena) amb `Strap` orientat entre dos punts.
- `SimulationLayout.tsx`: botó «Vista anatòmica» a `top-16` (no s'amaga sota la barra superior).

#### Verificació
- `npx tsc -b` 0 · `npm run lint` 0 errors (19 avisos) · `npm test` **14 fitxers / 135 tests** · `npm run build` OK (`dist/` 1,72 MB, `dist/sw.js` regenerat: versió `4d3279088103`, 9 fitxers precachejats, 1.756 kB).

---

## Fix 3D v5.0 — Redisseny anatòmic del pacient: coll, cabell, cara, boca i armilla — 2026-12-27

Només `PatientAvatar3D` (més alçada del reposacaps i `HEAD_CENTER`/`ORAL_TARGET`); `DentalOffice` i `XRayUnit3D` intactes (llevat del reposacaps i l'abast del braç, necessari per seguir apuntant a la boca).

- **`src/modules/patient-avatar/patientGeometry.ts`** (nou): cotes anatòmiques úniques (cap a `y = 0,745`, coll 0,50–0,685 radi 0,048, collar fi 0,04 a `y = 0,545`, boca 0,072 × 0,032, ulls a `y = 0,022`, celles a `y = 0,050`, pivot de mandíbula, casquet de cabell) + `VISIBLE_NECK_HEIGHT` (0,105 m) i `hairMaxZAtY(y)` (Z màxim del cabell a una alçada, per test).
- **Coll real:** el coll cilíndric neix dins del tors i acaba dins del crani; el cap puja 9 cm respecte a la versió anterior. Espatlles amb **càpsula iugular** (fora les dues esferes de globus) i braços en bata recolzats als reposabraços.
- **Cabell:** casquet esfèric `thetaLength = 0,42π` escalat **1,04×** el crani i inclinat `-0,45 rad` cap enrere + floc del clatell (només meitat posterior, `phi ∈ [π, 2π]`). A l'alçada dels ulls (`y = 0,022`) la superfície del cabell és a `z = -0,062` mentre l'ull és a `+0,082` → **14 cm darrere**; a l'alçada de les celles tampoc no arriba a la cara. Crani net (esfera escalada, sense res travessant el cim).
- **Cara:** ulls amb escleròtica, iris, pupil·la, reflex i parpella superior; celles al terç mig; nas integrat (pont + punta + aletes); orelles encastades amb conca.
- **Boca (fora el `torus` de xumet):** cavitat fosca `#3B1D24` ampla (esfera escalada 1,25 × 0,62), **llavis en càpsula horitzontal** (superior 0,0095 × 0,05 i inferior dins `jawRef`), cantonades esfèriques, geniva rosa `#D98C88` i arcades de 8 peces dins l'obertura (superior a `y = -0,029`, inferior a `y = +0,003` dins la mandíbula); la dent objectiu FDI continua destacada amb anell polsant; el mentó queda definit sota el llavi inferior.
- **Armilla de plom:** dos panells fins (`RoundedBox` de 0,028 i 0,026 m de gruix, radi 0,03) al pit i sobre les cuixes + corretges, gris pissarra `#475569`; **collar tiroidal** com a banda fina de 0,04 m cenyida a la base del coll (deixa lliure el coll alt i el mentó).
- **`sceneLayout.ts`:** `HEAD_CENTER` ([0, 1,355, 0,05]), `ORAL_TARGET` ([0,02, 1,305, 0,132]), `NAPE_POINT`, `HEADREST_POSITION` (1,31 m) i `HEADREST_PAD_FRONT_Z`; `XRAY_ARM_LENGTH` 0,72 → **0,80** perquè l'IK arribi també als extrems reals dels sliders (vertical -30..60°, horitzontal -45..45°: pitjor cas 1,525 m < 1,60 m).
- **`DentalOffice.tsx`:** el reposacaps baixa de 1,37 a **1,31 m** i es col·loca amb `HEADREST_POSITION`; el clatell (`NAPE_POINT`) queda a 3,3 cm del coixí.
- **Tests:** nou `src/modules/patient-avatar/__tests__/patientAvatar.test.ts` (13 tests) — coll visible ≥ 0,08 m, coll que no travessa el crani, cap no enfonsat, collar fi sota el mentó, cabell darrere els ulls i les celles, boca > 1,8× més ampla que alta, clatell a ≤ 0,05 m del reposacaps i coherència `HEAD_CENTER`/`ORAL_TARGET`; `sceneLayout.test.ts` ampliat al rang real dels sliders.

#### Verificació
- `npx tsc -b` 0 · `npm run lint` 0 errors (19 avisos) · `npm test` **14 fitxers / 125 tests** · `npm run build` OK (`dist/` 1,72 MB, `dist/sw.js` regenerat: versió `091662f59839`, 9 fitxers precachejats, 1.749 kB).
- Captura visual: pendent de comprovació al navegador del docent (el Chromium headless del contenidor no genera PNG).

---

## Sprint 5 — Redisseny 3D híbrid: mobiliari CC0/procedural + fantoma clínic ancorat (branca `feat/3d-redesign`) — 2026-12-27

**Diagnosi prèvia** (per què hi havia peces flotants):
- `PatientAvatar3D.tsx` muntava el cap a `[0, 0.95, -0.2]` amb el grup del cap a `y + 0.55` (cap a ~1,5 m) però les peces (cabell, front, nas, boca, mandíbula, dents) eren **primitives independents amb desplaçaments en z incoherents** (`-0.15`, `+0.08`, `+0.16`, `+0.12`…) i escales arbitràries: el cabell quedava darrere del crani, la mandíbula penjava sota la barbeta i els llavis/arcades no coincidien amb cap cavitat, així que es veien com a peces soltes. El tors era un cub amb la bata blau (`#4A90E2`) i els braços/cames no coincidien amb la butaca (seient primitiu a 0,92 m).
- El **pal negre amb punta verda** era el **con col·limador** de `XRayUnit3D`: el grup penjava de `[0.8, 2.2, -1.5]` amb el braç a `y + 0.85` (~3,05 m) i la base de paret a `y + 0.8` (~3,0 m), **sense cap suport que arribés a terra**; el con (cilindre fosc) duia un anell emissiu verd/blau a la punta que es veia com una punta verda flotant a la part superior dreta.
- `<Canvas>` amb `position [1.5, 2, 3.5]`, fov 50, `target [0,1.3,0]`, `ambientLight 0.4`, `directionalLight 2048` amb `shadow-camera ±10`, dos `pointLight` i un `spotLight`, `Environment preset="studio"` (HDR remot: trencava l'offline) i `fog` blau fosc.

**Canvis**:
- **`src/modules/environment/sceneLayout.ts`** (nou): coordenades compartides (seient 0,61 m, `PATIENT_ROOT`, `HEAD_CENTER`, `ORAL_TARGET`, `XRAY_MOUNT`/`XRAY_SHOULDER`, longitud de braç, radi del boom, dimensions de l'habitació).
- **`PatientAvatar3D.tsx`** reescrit: arbre únic `patientRoot → torsoGroup → neckGroup → headGroup → jawGroup`; crani + cara + mandíbula encastats; cavitat oral amb llavis al terç inferior; arcades superior i inferior a dins; ulls/iris/pupil·la, celles, orelles, nas i cabell arrapats a la superfície; tors, braços recolzats als reposabraços i cames/peus al reposapeus; armilla de plom i collar tiroidal ajustats; dent objectiu destacada (mapatge FDI); animacions de respiració, parpelleig, tremolor, obertura de mandíbula i `gagReflex`; prop `translucent` amb pell al 30 % i arrels dentals (dent objectiu en verd).
- **`XRayUnit3D.tsx`** reescrit: columna mòbil amb 4 rodes, panell amb pantalla i LED, espatlla, **cinemàtica inversa de 2 trams** (espatlla → colze → forquilla) recalculada cada frame, capçal cilíndric + con col·limador orientats a `ORAL_TARGET` segons `vertical`/`horizontal` i desplaçament de `centering` (mm → m); feix guia suau, feix vermell de dispar i feix ideal verd amb reticle.
- **`DentalOffice.tsx`** reescrit: paleta clínica gris-blau suau, terra amb rajola de 0,5 m, butaca `RoundedBox` (seient a 0,61 m, respatller, reposacaps, reposabraços, reposapeus), llum operatòria articulada amb `pointLight`, safata d'instruments, prestatgeria procedural, armari de radioprotècnia, mampara plomada, taula de control, senyal de radiació amb trèvol, zones calenta/segura i `ContactShadows` sota la butaca.
- **`modelSlots.tsx`** (nou): `MODEL_URLS` + `ModelSlot` amb `useGLTF` i `Suspense`; si els `.glb` CC0 són a `public/models/` substitueixen el mobiliari procedural (comprovació `HEAD`, sense 404). `public/models/README.md` amb convencions d'ancoratge.
- **`SimulationLayout.tsx`**: càmera ¾ `[2.6, 1.75, 3.5]` fov 42, `hemisphereLight` + `directionalLight` 1024 amb ombres + dos `pointLight` de farciment, fons gris-blau, sense `Environment` remot ni `fog`; botó flotant **«Vista anatòmica»** (`aria-pressed`).
- **`NOTICE.md`**: §3.1 d'actius 3D (cap model de tercers inclòs; `.glb` CC0 opcionals) i limitacions actualitzades.
- **Tests**: `src/modules/environment/__tests__/sceneLayout.test.ts` (9 tests) — seient 0,61 m, cavitat oral al terç inferior (ni sota la barbeta), equip a terra, abast de l'arm en tot el rang d'angles i dimensions de l'habitació.
- **Verificació de precache**: amb un `.glb` de prova a `public/models/` el build el va incloure a `dist/sw.js` (`10 fitxers precachejats`); retirat el dummy, `9 fitxers`.

#### Verificació
- `npx tsc -b` 0 · `npm run lint` 0 errors (19 avisos) · `npm test` 13 fitxers / 112 tests · `npm run build` OK (`dist/` 1,72 MB, `dist/sw.js` regenerat: versió `7686ee2efd18`, 9 fitxers precachejats, 1748 kB).
- Captura de `/sandbox` amb Chromium headless: **no s'ha pogut generar** en aquest contenidor (Chromium 145 headless no escriu el PNG ni amb `--screenshot` ni amb el mode antic). Queda pendent de comprovació visual al navegador del docent.

---

## Millora v1.0.2 — Drecera «Pràctica ràpida 3D» (`/sandbox`) — 2026-12-27

- **`src/data/sandboxScenario.ts`** (nou): `createSandboxScenario(tier)` (reutilitza `generateRandomScenario`, id `sandbox_<tier>_<ts>`, `simulationMode: 'free'`), `parseSandboxTier()`, `isSandboxScenario()`, `SANDBOX_ALIAS = 'DEMO3D'`.
- **`useSimulationStore.ts`**: nova acció `startSandboxSession(tier = 'bronze')` — escenari real en mode `free`, `preClinicalData: null` (pre-clínica omesa), `currentPhase: 'preparation'` (Fase A del box), `exposureAttempts: 0`, `sessionId` nou; si no hi ha àlies assigna `DEMO3D` (sense modal de registre).
- **`src/app/SandboxEntry.tsx`** (nou) + rutes `/sandbox` i `/sandbox/:tier` a `App.tsx`: crea la sessió i munta directament `SimulationLayout` (sense passar per `/`, `/preclinical` ni `/preparation`). Recarregar amb F5 o obrir l'URL en una pestanya nova torna a entrar al box.
- **`Dashboard.tsx`**: botó «⚡ Pràctica ràpida 3D» (*«Accés directe al box 3D · sense fase pre-clínica»*) visible **només** en mode Lliure (`SimulationMode.Free`).
- **`SimulationLayout.tsx`**: cinta verda en flux (no tapa controls; els panells laterals ajusten el `top` sticky) «Mode pràctica ràpida 3D · Fase pre-clínica omesa (no avalua RA4/RA6.1/RA6.2)» + «Tornar a l'inici».
- **`Debriefing.tsx`**: text honest «Nota calculada només amb la simulació: no s'ha completat la fase pre-clínica (es descompta el 45 % de RA4/RA5.6/RA6.1/RA6.2)».
- **Tests**: nous `src/data/__tests__/sandbox.test.ts` (6 tests: escenari vàlid en `free`, tiers, id que no col·lisiona amb missions, àlies `DEMO3D`, `computeScore` amb `simulationOnly: true`) i `sandboxStore.test.ts` (1 test: acció `startSandboxSession` real al store). `DevPanel` continua només amb `VITE_DEV_MODE=true`.
- **Docs/versió**: `1.0.2`; `/sandbox` documentat a `README.md` i `AGENTS.md`.

#### Verificació
- `npx tsc -b` 0 · `npm run lint` 0 errors (18 avisos preexistents) · `npm test` **12 fitxers / 103 tests** · `npm run build` OK (`dist/` 1,69 MB, `dist/sw.js` regenerat: versió `dd49a9b487e9`, 8 fitxers precachejats, 1.731 kB).

---

## Fix v1.0.1 — Secció «Documentació» del Dashboard operativa (branca `fix/dashboard-docs`) — 2026-12-27

- **Diagnòstic**: de les 4 targetes de «Documentació» del Dashboard, `PRD Complet` apuntava a `/PRD.md` (404: el PRD viu a `docs/PRD.md` i no es publica a `dist/`) i les altres tres (`Manual Estudiant`, `Guia Docent`, `Glossari CA/ES/EN`) tenien `href="#"` (no feien res).
- **`src/data/documentationContent.ts`** (nou): `glossaryTerms` (19 termes del PRD §18.1 + ALARA, RD 1085/2009, RD 601/2019, RD 1029/2022 i NIA = 24), `normalizeSearchText()`, `filterGlossaryTerms()` (cerca en ca/es/en, insensible a majúscules i accents), `docSections` (PRD, Manual Estudiant, Guia Docent, Glossari) amb contingut fidel a la v1.0.0 (9 missions, 6 insígnies, 2 patologies al motor, Beer-Lambert CPU + Canvas 2D, 45/55 i Apte ≥ 50, i18n ca complet / es-en parcials, PWA offline, Pànic RGPD) i `DOC_LINKS` al repositori.
- **`src/shared/components/DocumentationModal.tsx`** (nou): `role="dialog"` + `aria-modal`, tancament amb `Escape` i clic fora, focus inicial i retorn del focus, 4 pestanyes (`role="tab"`/`tabpanel`), cercador instantani al Glossari amb comptador, taula CA/ES/EN i enllaços externs `target="_blank" rel="noopener noreferrer"`.
- **`src/app/Dashboard.tsx`**: `DocLink` passa de `<a href>` a `<button>` amb `cursor-pointer`, hover i `:focus-visible`; les 4 targetes obren el modal a la pestanya corresponent (`docTab`) i el modal es munta al final del component.
- **Tests**: nou `src/data/__tests__/documentationContent.test.ts` (16 tests) — 4 seccions no buides, ≥ 19 termes amb ca/es/en plens, termes clau i normativa, cap cita prohibida, cap promesa d'Electron/WebGL, cercador (ca/es/en, majúscules, accents, sense resultats).
- **Docs**: corregides les taules de credencials obsoletes (`admin/admin`…) de `docs/GUIA_RAPIDA_DOCENT.md` i `docs/MANUAL_DOCENT.md` → rol + PIN `VITE_TEACHER_PIN` (UX client-side). `package.json`/`.env`/`.env.example` a `1.0.1`.

#### Verificació
- `npx tsc -b` 0 · `npm run lint` 0 errors · `npm test` 10 fitxers / 96 tests · `npm run build` OK (`dist/` 1,7 MB, `dist/sw.js` regenerat).

---

## Sprint 4 — PWA offline, GPL-3.0 íntegra, NOTICE (art. 50 RIA), docs honestos i CI (v1.0.0) — 2026-12-27

- **`vite.config.ts`**: `base: './'` → **`base: '/'`** (obligatori per a `BrowserRouter` amb `/teacher/*` i `/debriefing/:id` a Cloudflare Pages). Nou plugin propi **`odontoSimServiceWorker()`** (mateix patró que FARMA-SIM): al `closeBundle` llegeix `dist/`, ordena els fitxers, calcula un SHA-256 truncat (12 hex) i escriu `dist/sw.js` amb la llista real de `PRECACHE_URLS`. Estratègies: navegació SPA *network-first* amb fallback `/index.html`; `/assets/*` *cache-first*; resta same-origin *network-first*; `activate` neteja les cachés `odonto-sim-*` antigues; `SKIP_WAITING` per missatge.
- **PWA**: `public/manifest.json` (nom, `start_url: '/'`, `display: standalone`, `theme_color: #0066cc`, icones SVG maskable) + `index.html` amb `<link rel="manifest">` i `apple-touch-icon`; `src/main.tsx` registra `/sw.js` **només en producció**; nou `src/shared/components/PwaNotice.tsx` muntat a `App.tsx` (avís «Sense connexió» i «Nova versió disponible» amb botó «Actualitza»).
- **i18n**: `src/i18n/config.ts` reescrit — `es` (4 → 92 claus) i `en` (20 → 92 claus) amb **paritat exacta** amb `ca` (92/92), cap valor buit; nota honesta a la capçalera i títols al selector d'idioma del Dashboard («Català (idioma complet)» / «Castellà (parcial · integral a la v1.1)»). Nou test `src/i18n/__tests__/i18n.test.ts` (4 tests).
- **`LICENSE`**: substituït el text truncat (5,7 KB) per la **GPL-3.0 íntegra** de `/usr/share/common-licenses/GPL-3` (35.126 bytes) amb «ODONTO-SIM · Simulador de Radiodiagnòstic Dental / Copyright (C) 2026 Josep Montañà Piqué» a *How to Apply These Terms*; eliminada la menció residual de la marca del generador inicial a l'àmbit de shaders.
- **`NOTICE.md`** (nou): declaració d'ús de la IA (**art. 50 RIA**, aplicable 02/08/2026: **sense IA en temps d'execució**; eines de desenvolupament: Google Antigravity, Hermes Agent/Kai, revisió externa assistida), privadesa/SAGA/RGPD (`[OIA-03]`, `[OIA-37]`, zero telemetria, DNI/NIE mai en clar, Pànic RGPD real), art. 32 TRLPI, canals públics (Issues/Discussions), WCAG pendent d'auditoria, limitacions conegudes.
- **`README.md`** reescrit de zero amb la realitat verificada: PWA + Cloudflare Pages (fora Electron/`.exe`/`INSTRUCCIONS_EMPAQUETAT.md`), Node `>= 20.19` (recomanat `>= 22.12 LTS`), URL `https://github.com/jmonta23-okf/odonto-sim.git`, 9 missions, 6 insígnies, 2 patologies ocultes al motor / 6 a la llibreria docent, Beer-Lambert en CPU + Canvas 2D, 45/55 i Apte ≥ 50, Pànic RGPD, PIN docent `VITE_TEACHER_PIN`, `ca` complet / `es`-`en` parcials, PWA ~1,7 MB, sostenibilitat `[OIA-09]`, enllaços a `NOTICE.md` i `docs/PRD.md`.
- **`IMPLEMENTATION_SUMMARY.md`**, la guia personal de la docent col·laboradora (fora del repositori) i **`docs/PRD.md`**: fora totes les ocurrències de les cites legals errònies detectades al Sprint 0 (vegeu el test de regressió), la marca del generador inicial i els enllaços trencats a `public/PRD.md` / `INSTRUCCIONS_EMPAQUETAT.md`; quadre nou «Estat real v1.0.0 vs especificació inicial» al capdamunt del PRD (què està fet i què passa a `v1.1`/`v2.0`: 15 missions, WebGL shaders, i18n integral, 10 patologies al motor, auditoria WCAG formal).
- **`AGENTS.md`** (nou) i **`docs/SESSION_LOG.md`** (nou); **`.github/workflows/ci.yml`** (nou): `push`/`pull_request` a `main`, `permissions: contents: read`, Node 22 amb `cache: 'npm'`, `npm ci`, `npx tsc -b`, `npm run lint`, `npm test`, `npm run build`.

#### Verificació
- `npx tsc -b` → 0 errors · `npm run lint` → 0 errors (18 avisos) · `npm test` → **9 fitxers / 80 tests en verd** · `npm run build` → OK, `dist/` 1,7 MB, `dist/sw.js` generat (versió `6859ca416350`, **8 fitxers precachejats, 1.710 kB**).
- Foto del `git init` net simulat (respectant `.gitignore`): **103 fitxers**, **1,23 MB**, el més gran `package-lock.json` (196 kB).

---

## Sprint 3 — Persistència real, avaluació 45/55, insígnies, tests XRayEngine i 0 errors ESLint — 2026-12-27

- **`src/shared/utils/scoring.ts`** (nou): `gradeFor`, `scoreRadioprotection` (25+25+50), `scorePreClinical`, `averagePreClinical`, `scoreSimulation` (40/35/25), `computeScore` (45/55 amb fallback honest `simulationOnly`, `passed = overall ≥ 50 && inSafeZone`). Reutilitzat a `Debriefing`, `exportMetrics` i `csvExporter` (`PASS_SCORE`, `gradeFor`).
- **`attempts` real**: camp `exposureAttempts` a Zustand, incrementat a `fireExposure` i reiniciat per sessió; fora el `attempts: 1 // TODO`.
- **Persistència**: nou `src/data/studentProgress.ts` (`CompletedSessionRecord`, `saveCompletedSession` idempotent, `loadStudentSummary`, `xpForSession`, `levelForXP`, `normalizeMissionId`); `OdontoSimDB` **versió 2** (`analytics: 'id, studentId, missionId, missionTier, timestamp'`). `Debriefing` desa la sessió (amb `useRef` per no repetir). `Dashboard`: fora comptadors falsos (`12`, `78`, `5`, `1250`); estadístiques reals, «X/9 missions completades», targetes «✓ Completada».
- **Insígnies** (`src/shared/utils/badges.ts`): 6 insígnies pures (`first-shot`, `radiation-guardian`, `angle-master`, `clinical-eye`, `preclinical-expert`, `bronze-complete`) + graella al Dashboard.
- **Tests nous**: `XRayEngine.test.ts` (11), `scoring.test.ts` (11), `badges.test.ts` (12), `csvExporter.test.ts` (6) — total 8 fitxers / 76 tests. `XRayEngine` exporta `beerLambertIntensity`.
- **ESLint 35 → 0 errors**: 32 `no-unused-vars`, 3 `no-empty-object-type` (bloc WebGPU eliminat de `vite-env.d.ts`), `exhaustive-deps` del Dashboard; import estàtic de `XRayEngine` a store i `DevPanel` (sense avís de Vite).

#### Verificació
- `tsc -b` 0 · `lint` 0 errors / 18 warnings · `test` 76/76 · `build` OK (1,7 MB).

---

## Sprint 2 — RGPD real, SAGA segur, «Pànic RGPD», anonimització i login docent — 2026-12-27

- **SAGA**: `sagaImporter.ts` valida i detecta duplicats (NIA i document) en memòria (`Set`), però persisteix només `obfuscateDocument()` (`****678A`) o `''`; avisos sense text pla; `obfuscateDocument` idempotent.
- **`panicRgpd.ts`** (nou): `executePanicRgpd()` esborra les BD `OdontoSimDB`, la BD amb el nom històric heretat del generador inicial, `OdontoSimTeacherDB` i les `OdontoSim*` detectades; `localStorage`; `sessionStorage`; `caches`. `clearAllData()` buida les **7** taules. `PanicRgpdButton` (diàleg en 2 passos amb `ESBORRAR`, `Escape`) al Dashboard i a `TeacherSettings`.
- **Anonimització**: `exportMetrics` amb `{ anonymized = true, reflection }`, `sanitizeStudentAlias`, `MAX_REFLECTION_LENGTH = 1000`; commutador i `<textarea>` de reflexió al `Debriefing`; `StudentRegistrationModal` demana **codi o àlies** (rebutja espais); `jsonValidator` accepta JSON anonimitzat i `reflection`; `StudentList` mostra la reflexió en `<details>`; avís ambre `DataSensitivityWarning` a `StudentImporter`, `JSONUploader` i `ExportSAGA`.
- **Login docent**: sense contrasenyes en clar; `login(role, pin)` amb `VITE_TEACHER_PIN`; sessió a `sessionStorage`; `RequireTeacher` protegeix `/teacher*`; `TeacherLogin` amb selector de rol + PIN.
- **Tests nous**: `sagaImporter.test.ts` (8), `panicRgpd.test.ts` (5), `exportMetrics.test.ts` (9).

#### Verificació
- `tsc -b` 0 · `lint` 35 errors / 22 warnings (heretats) · `test` 36/36 · `build` OK (1,7 MB).

---

## Sprint 1 — Rigor normatiu/clínic, fixes TS (8→0), test de Biologia i build lleuger — 2026-12-27

- **Cites normatives**: fora les quatre cites errònies detectades al Sprint 0 (decret inexistent de 2018, títol d'Acuicultura, instrucció del CSN de centrals nuclears i enllaç BOE erroni); per context: `RD 1085/2009` (instal·lació/raigs X), `RD 601/2019` (ALARA), `RD 1976/1999` (qualitat), `RD 1029/2022` (protecció, deroga `RD 783/2001`), `RD 769/2014` (títol), `CSN GS 5.11` i `IS-17`. `LegalFramework` amb 8 documents i test de 4 preguntes (llindar 3/4 = 75 %, reintent).
- **Clínica**: embaràs com a alerta de justificació (no contraindicació absoluta; dosi fetal < 0,01 µSv en periapical digital), marcapassos/DAI (alerta no radiològica), bifosfonats (no contraindicació per a radiografia); `BIOLOGY_QUIZ` amb feedback.
- **Fixes TS** (8 → 0): `PreparationPage`, `PreClinicalPhase`, `ExposurePanel`, `exportMetrics`, `JSONUploader`, `sagaImporter`; esborrat el `RadioprotectionProvider` mort.
- **`vite.config.ts`**: `sourcemap: false`. **Test nou**: `normativeIntegrity.test.ts` (14 tests, cadenes prohibides per concatenació).
- **Docs**: `docs/MANUAL_DOCENT.md`, `docs/GUIA_RAPIDA_DOCENT.md`, `docs/PRD.md` (mogut de `public/`).

#### Verificació
- `tsc -b` 0 · `test` 14/14 · `build` OK (4,28 s, 1,7 MB).

---

## Sprint 0 — Base neta web, entorn Linux, ESLint/build i lectura clínica — 2026-12-27

- **Fora Electron/empaquetat**: esborrats `electron/`, `build/`, `INSTRUCCIONS_EMPAQUETAT.md`, `vite.config.js/.d.ts`, `*.tsbuildinfo`, `src/shaders/` (0 imports). `package.json` sense `electron`, `electron-builder`, `concurrently`, `wait-on`, `cross-env`, `howler`, `@react-three/postprocessing`, `dexie-react-hooks`; nou `@types/node`; scripts `lint`, `lint:fix`, `build: "tsc -b && vite build"`, `test: "vitest run"`; `engines`.
- **`eslint.config.js`** (flat config ESLint 9) + `npm install` (371 paquets). `tsconfig.node.json` amb `emitDeclarationOnly` i sortides a `node_modules/.tmp`.
- **`.gitignore`**, **`.env.example`**, `.env` (`VITE_DEV_MODE=false`, `VITE_DB_NAME=OdontoSimDB`), `public/favicon.svg`, `index.html`, fora la marca del generador inicial.
- **Primera diagnosi**: `tsc` 8 errors · ESLint 45 errors/24 warnings · `build` 6,7 MB (source maps).

#### Verificació
- `npm install` OK · diagnòstic reportat (sense arreglar encara).


---

## v1.0.4 — Unificació de la llicència de continguts a CC BY-SA 4.0 — 2026-12-30

- **Canvi històric de llicència:** els continguts educatius i documentals passen de **CC BY-NC-SA 4.0** (Reconeixement-NoComercial-CompartirIgual) a **CC BY-SA 4.0** (Reconeixement-CompartirIgual), per unificar-los amb la resta de simuladors i el portal, tots sota cultura lliure compatible amb GPL-3.0. El codi continua sota GPL-3.0-or-later.
- **Fitxers actualitzats:** `LICENSE-CONTENT.md` (text legal complet CC BY-SA 4.0, sense clàusula NoComercial i enllaços `by-sa`), `package.json` (metadades `licenses` i versió 1.0.4), `package-lock.json`, `README.md`, `NOTICE.md`, `AGENTS.md`, `IMPLEMENTATION_SUMMARY.md`, `GUIA_MONICA.html`, `docs/PRD.md`, `docs/MANUAL_DOCENT.md`, `docs/GUIA_RAPIDA_DOCENT.md`, `src/data/documentationContent.ts` i capçaleres/peus de components de crèdits.
- **Verificació:** una cerca de la llicència anterior a tot el repositori només troba aquesta menció històrica.

---

## Fase 1 de la fusió AI Studio — FMX 18 plaques, odontograma FDI, visor pro, PDF client i errorTrends (`feat/ai-studio-v2`, `3ab134c`) — 2027-01-01

- **Branca:** `feat/ai-studio-v2` des de `604fa08` (`main` / v1.0.4 intactes). Primera mesura de seguretat: `/vault/ODONTO-SIM-AISTUDIO/` afegit al `.gitignore` de `/opt/data` (no estava trackejat, però sí exposat com a *untracked*).
- **Motor radiogràfic (superset):** `RadiographSynthesizer.ts` (1211 l.: esmalt/dentina/polpa, os trabecular, PDL, implants, endodòncies, blur de moviment, `diagnosticZones`), `ImageRenderer.ts` (+LUT de diagnòstic, `computeAutoWindow`, `computeHistogramStats`, `getReceptorDimensionsMm`), `XRayEngine.ts` (`patientComfort`, error `Motion`). **Calibratge:** `A_MAX` 15,8 → **11,0** perquè l'esmalt superi el llindar 195 de l'histograma i es mantinguin els 3 tests de contrast de `XRayEngine.test.ts` (21/21 en verd). *(Revertit el mateix dia: `A_MAX` restaurat a **15,8** — vegeu l'ajust radiològic de sota.)*
- **Visor i avaluació:** `diagnosticUtils.ts`, `ComparisonView.tsx`, `HistogramPanel.tsx`, `SelfEvaluationCard.tsx` (nous) i `ImageViewer.tsx` (539 → 1617 l.).
- **FMX i odontograma:** `fmxConfig.ts` (18 caselles 7-4-7), `OdontogramModal.tsx`, `FMXMountModal.tsx`, accions `swapFmxSlots` / `shuffleFmxSlots` / `autoOrderFmxSlots` / `checkFmxMounting` / `fillMissingFmxSlots` / `openImageInViewer` / `setActiveTargetTooth` al store, botons a la barra de `SimulationLayout.tsx`.
- **PDF 100 % client:** `exportPdf.ts` amb `jsPDF@4.2.1` (única dependència nova, chunk `vendor-pdf`), integrat a `Debriefing.tsx`; **pseudonimització per defecte** (`Pacient simulat`, `Codi: …`).
- **Analítica docent:** `errorTrends.ts`, `ErrorTrendsChart.tsx`, `StudentStudyGuide.tsx` a `CohortAnalytics.tsx`.
- **i18n:** 41 claus noves × 3 idiomes (92 → **133**); `index.html` sense Google Fonts.
- **Tests nous (51):** `fmxConfig.test.ts` (22), `diagnosticUtils.test.ts` (16), `errorTrends.test.ts` (13).

#### Verificació
- `tsc -b` 0 · `lint` 0 errors / 19 warnings · `test` 21 fitxers / **259** verds · `build` OK (2,8 MB, `vendor-pdf` 390 kB, `sw.js` 17 fitxers precachejats amb `'/'`).

---

## Fase 2 de la fusió AI Studio — escena 3D procedural, `ThemeContext`, Dashboard net i NOTICE — 2027-01-01

- **Escena 3D (100 % procedural, offline):** `clinicalTextures.ts` (textures Canvas 2D), `scatterRadiation.ts` (física pura extreta: llei inversa del quadrat + ombra de mampara 2 mm Pb), `LeadGearRack3D.tsx` (armilla i collar clicables), `OperatorAvatar3D.tsx` (zona calenta ↔ zona segura), `ScatterRadiationMap.tsx`, `patientAppearance.ts` (perfil visual determinista), `XCPPositioner3D.tsx` + `xcpMeta.ts` (posicionador Rinn per colors).
- **Fusionats:** `DentalOffice.tsx`, `PatientAvatar3D.tsx`, `XRayUnit3D.tsx`, `PositioningControls.tsx`, `ExposurePanel.tsx`, `RadioprotectionPanel.tsx`, `patientGenerator.ts` i `SimulationLayout.tsx` amb **`RoomEnvironment` + `PMREMGenerator`** (entorn local, `.dispose()` net), `ACESFilmicToneMapping`, `dpr={[1,2]}` i `CameraRig` amb 4 presets (¾, rostre, boca/con, zona segura). Es conserven Odontograma, FMX (`n/18`), Vista anatòmica i la cinta de `/sandbox`.
- **Tema i idioma:** `tailwind.config.js` amb **`darkMode: 'class'`**; `ThemeProvider.tsx` (proveïdor) + `themeContext.ts` (context i `useTheme`, perquè el fitxer del proveïdor només exporti components) i `LanguageSwitcher.tsx`.
- **Dashboard net:** fora els 3 JPEG amb SynthID; `ClinicalIllustrations.tsx` amb tres SVG en línia (4,8 kB). *(Revisat el mateix dia: les fotografies s'han recuperat optimitzades a WebP — vegeu l'ajust visual de sota.)* `StudentRegistrationModal`, `DocumentationModal` i `PanicRgpdButton` es mantenen intactes (s'adapta la crida a les props de v1.0.4).
- **Rendiment:** `React.lazy` + `Suspense` a `TeacherApp` (App.tsx) i als modals FMX / odontograma.
- **i18n:** 57 claus noves × 3 idiomes (133 → **190**).
- **Docs:** `NOTICE.md` amb **Google AI Studio** a la taula d'eines d'IA (art. 50 RIA, sense IA en execució), `jsPDF` i els actius 3D procedurals; `README.md` i aquest registre.
- **Tests nous (25):** `patientAppearance.test.ts` (11), `scatterRadiation.test.ts` (14).

#### Verificació
- `tsc -b` 0 · `lint` 0 errors / 19 warnings · `test` 23 fitxers / **284** verds · `build` OK.

---

## Ajust visual — recuperació de les 3 fotografies de portada en WebP (`feat/ai-studio-v2`) — 2027-01-01

- Les 3 fotografies d'AI Studio (`hero_dental_suite`, `dental_xray_head`, `radioprotection_gear`) s'han convertit a **WebP** amb Pillow 13 (`quality=86`, `method=6`, ample màx. 1.200 px) i desat a `src/assets/images/`: **143,0 kB en total** (abans 1,9 MB en JPEG).
- Al `Dashboard.tsx` s'importen amb `import` estàtic de Vite (hash a `dist/assets/` i entrada al precache del SW), amb `alt` descriptius en català, `width`/`height` per evitar salt de layout, `loading="eager"` a la portada i `loading="lazy"` a les dues targetes.
- **`ClinicalIllustrations.tsx` eliminat** (quedava mort: només l'usava el Dashboard).
- **Transparència (art. 50 RIA):** `NOTICE.md` declara que les 3 fotografies són contingut generat amb IA (Google AI Studio / Gemini), optimitzat a WebP local i servit offline; la interfície mostra el peu «Imatge il·lustrativa generada amb IA» a la portada i a les dues targetes.
- Revertida la frase de `NOTICE.md` que deia que les imatges generatives no s'incorporaven al repositori.

#### Verificació
- `tsc -b` 0 · `lint` 0 errors / 19 warnings · `test` 23 fitxers / 284 verds · `build` OK (`dist/` 3,0 MB, 23 fitxers precachejats amb els 3 `.webp`).

---

## Ajust radiològic — `A_MAX = 15.8` i contrast esmalt vs amalgama (`feat/ai-studio-v2`) — 2027-01-01

- **`RadiographSynthesizer.ts`:** `A_MAX` restaurat a **15,8** (valor d'AI Studio) amb comentari clínic: el rang radiopac superior (~195–255) queda reservat per a **amalgama, metalls i implants**; l'esmalt (μ≈1,32) es queda a la banda de teixit dur i no se solapa amb la restauració metàl·lica (μ≈5,2). Amb `A_MAX = 11` l'esmalt saturava.
- **`XRayEngine.test.ts`:** els 3 llindars que assumien la saturació de l'esmalt (brightFraction > 0,02 / > 0,03 / > 0,1) s'han substituït per comprovacions fidels a la corba 15,8 — `stats.max > 185`, `s.max ≤ 195` (esmalt mai saturat), `darkFraction > 0,05`, `mean < 150` al tall de con — mantenint `stdDev > 40` com a garantia de contrast real (mai gris pla).
- **Test clínic nou (22è):** presa òptima sense restauració vs la mateixa amb `hasRestoration: true`; la finestra de la zona `restoration` (amalgama 1.6) dona **255** de mitjana, mentre l'esmalt sa a la mateixa finestra dona **163,6** (màx 177): diferència > 60 nivells, `brightFraction` 0 → 0,026 i `max` 195 → 255.
- **Dashboard:** el peu «Imatge il·lustrativa generada amb IA» pujat de 10 px a **`text-xs` (12 px)** amb contrast AA (`text-white/90` al hero, `text-slate-600 dark:text-slate-300` a les targetes).

#### Verificació
- `tsc -b` 0 · `lint` 0 errors / 19 warnings · `test` 23 fitxers / **285** verds · `build` OK (`dist/` 3,0 MB, 23 fitxers precachejats, sense `'/index.html'` ni `'/_headers'`).

---

## Fix — `/teacher` bloquejat: les icones `absolute` dels camps capturaven els clics (`feat/ai-studio-v2`) — 2027-01-02

- **Símptoma reportat:** a `/teacher` es veien els rols (`Docent`, `Administració`, `Higiene Bucodental`) però no es podien seleccionar i el camp del PIN no acceptava `1234`.
- **Diagnòstic (reproduït amb Chrome headless per CDP, `document.elementFromPoint`):** la ruta `/teacher`, `RequireTeacher`, `ThemeProvider` i el `Suspense` de `TeacherApp` són correctes (cap capa `fixed`/`inset-0`, cap `z-index` que tapi, cap `disabled`/`readOnly`, cap bucle de render ni error de consola). El bloqueig és dins del formulari: les icones decoratives `UserCog` (rol) i `KeyRound` (PIN), `absolute left-3 top-1/2 -translate-y-1/2` dins d'un `div.relative`, es pintaven **a sobre** del `<select id="teacher-role">` i de l'`<input id="teacher-pin">` (elements `position: static`) **sense `pointer-events-none`**. La franja x = 12–32 px de tots dos camps (la de la icona) era zona morta: el clic anava a l'`<svg>` i no obria el selector ni enfocava el camp; per tant, escriure-hi `1234` no feia res.
- **Fix mínim (2 línies, `src/teacher/TeacherLogin.tsx`):** `pointer-events-none` + `aria-hidden="true"` a `UserCog` i `KeyRound` (mateix patró que la icona de cerca de `DocumentationModal`). Cap canvi de lògica, de ruta ni de store.
- **Error de consola associat (arreglat):** en entrar al taulell, en dev (StrictMode) `loadAllData()` s'executa dues vegades i `db.cohorts.add('default-2026')` / `db.settings.add('default')` llançaven `ConstraintError: Key already exists`; ara fan servir `put` (idempotent) a `src/teacher/hooks/useTeacherStore.ts`.
- **Proves de regressió:**
  - `src/teacher/__tests__/TeacherLogin.test.tsx` (5 tests, SSR amb `renderToStaticMarkup`): els tres rols i el camp del PIN operatius (no `disabled`/`readOnly`), tota icona `absolute` del formulari amb `pointer-events-none` + `aria-hidden="true"`, i cap `fixed`/`inset-0` dins del login.
  - `scripts/verify-teacher-login.mjs` (CDP pur, sense Playwright: `node scripts/verify-teacher-login.mjs [URL]`): mapa de punts sobre els dos camps (zero zones mortes), clic real a la zona de la icona → enfoca el `<select>` i l'`<input>`, tria el rol **Docent**, escriu `1234`, prem «Accedir al Taulell» i comprova que el Taulell Docent entra operatiu (8 botons de navegació, selector de cohort, «Tancar sessió», contingut a `<main>`, sessió a `sessionStorage` amb `role: docent`, zero errors de pàgina i de consola).
  - **Comprovat que fallen abans del fix:** amb les dues línies revertides, el test SSR falla (1/5) i l'script falla amb 6 comprovacions (zones mortes a 14–30 px, no enfoca cap camp, el PIN es queda buit i no s'entra al taulell).
- **`NOTICE.md` (§2, «Zero telemetria»):** la frase que deia que «les il·lustracions del Dashboard són SVG en línia» ja no era certa des de `862f5a1`; ara diu que les il·lustracions de la portada són les 3 fotografies `.webp` generades amb IA a Google AI Studio / Gemini i empaquetades dins del bundle (coherent amb §6 «Actius visuals»).
- **Mateix patró estès a la resta del projecte:** `src/teacher/StudentList.tsx` (138, 148: cerca i filtre) i `src/shared/components/StudentRegistrationModal.tsx` (94: codi d'alumne) també porten ara `pointer-events-none` + `aria-hidden="true"`. Guarda nova `src/shared/__tests__/fieldIconPointerEvents.test.ts`: cap icona `absolute` amb `left-3`/`right-3` de cap `.tsx` de `src/` sense `pointer-events-none`. (A `DocumentationModal.tsx:152` ja hi era; només li falta `aria-hidden`.)

#### Verificació
- `tsc -b` 0 · `lint` 0 errors / 19 warnings · `test` 25 fitxers / **291** verds (285 + 5 de TeacherLogin + 1 de la guarda d'icones) · `build` OK (`dist/` 3,0 MB, `sw.js` versió `7c26d636fb9a`, 23 fitxers precachejats, 2998 kB) · `scripts/verify-teacher-login.mjs` ✓ en dev (`:5174`) i en preview de producció (`:4173`).

---

## Simplificació — accés únic amb PIN a `/teacher` (fora el selector de 3 rols) (`feat/ai-studio-v2`) — 2027-01-02

- **Comprovació prèvia (`grep` a `src/teacher/`):** els rols `admin`/`docent`/`higiene` només alimentaven `displayName` (i el nom del centre) a `TeacherLayout` i al saludo de `Dashboard`; cap permís, cap pestanya ni cap acció depenia del rol. `login(role, pin)` només comprovava el PIN.
- **`TeacherLogin.tsx`:** fora el `<select id="teacher-role">` i l'estat `role`; queda un únic accés amb PIN (`DOCENT_ROLE = 'docent'`). S'hi afegeix un quadre informatiu «Amb aquest PIN accedeixes a tot el Taulell Docent» (importar JSON/CSV del SAGA, sessions i analítica, exportació SAGA/Esfera i configuració) i l'avís explícit que no hi ha rols ni permisos diferents. Es manté la icona `KeyRound` amb `pointer-events-none` + `aria-hidden="true"`.
- **`useTeacherStore.ts`:** `DOCENT_PROFILE` únic (`displayName: 'Equip docent'`, fora «Dr. Puig»/«Dra. Garcia»/«Administrador»); `VALID_ROLES` accepta els valors llegat `admin`/`higiene` de `sessionStorage` i els normalitza a `docent`; `writeTeacherSession()` desa sempre `{ role: 'docent', loginAt }`. Mateixa clau `odontosim_teacher_session`.
- **`types.ts`:** `TeacherRole` es conserva amb nota que només `docent` és actiu i la resta és llegat de lectura.
- **Proves:** `TeacherLogin.test.tsx` reescrit (6 tests: PIN i botó, sense selector ni noms inventats, text informatiu, camp operatiu, icones `pointer-events-none`, cap `fixed`/`inset-0`); nou `teacherSession.test.ts` (6 tests: login correcte/incorrecte, `sessionStorage` amb `role: 'docent'`, rol llegat normalitzat, logout); `scripts/verify-teacher-login.mjs` actualitzat (sense pas de rol; comprova que no hi ha selector, que el camp no té zona morta, escriu 1234, entra al taulell i valida el perfil «Equip docent»).
- **Documentació:** `AGENTS.md` (§Sessió docent), `docs/GUIA_RAPIDA_DOCENT.md`, `docs/MANUAL_DOCENT.md` i la guia integrada `src/data/documentationContent.ts` ja no parlen de selector de rol. (`docs/PRD.md` i `IMPLEMENTATION_SUMMARY.md` són l'especificació històrica i no es toquen.)

#### Verificació
- `tsc -b` 0 · `lint` 0 errors / 19 warnings · `test` 26 fitxers / **298** verds · `build` OK (`dist/` 3,0 MB, `sw.js` versió `692af4156293`, 23 fitxers precachejats, 2997 kB) · `scripts/verify-teacher-login.mjs` ✓ contra el preview de producció (`:4173`).

---

## Curs acadèmic 2026-2027 + verificació de càrrega en fred a `/teacher` (`feat/ai-studio-v2`) — 2027-01-02

- **Curs per defecte 2025-2026 → 2026-2027:** cohort per defecte de `useTeacherStore.ts` (`name` i `academicYear`), valors per defecte de la targeta de cohort de `src/teacher/Dashboard.tsx`, `ExportSAGA.tsx`, `TeacherSettings.tsx` (formulari de cohort nova) i `docs/GUIA_RAPIDA_DOCENT.md`. Fixtures i expectativa del NIA simulat de `csvExporter.test.ts` (`202620270001`). L'id intern de la cohort es manté `default-2026` perquè `JSONUploader.tsx` i `jsonValidator.ts` hi apunten i per no orfe­nar les sessions ja desades.
- **`TeacherLogin.tsx`:** «SAGA/Esfera» → «SAGA» (títol de la funció i text informatiu). La resta del repo manté «SAGA/Esfera» quan parla del portal.
- **Càrrega en fred (`scripts/verify-teacher-cold-load.mjs`, CDP):** perfil temporal nou (localStorage/sessionStorage/IndexedDB buits), entrada directa a `/teacher` sense passar per `/` i segona pestanya independent. Comprova: cap modal (`StudentRegistrationModal`), cap capa `fixed`/`absolute` clicable, cap zona morta al camp, `activeElement` correcte, escriptura real de `1234`, taulell operatiu amb la cohort `CFGS Higiene Bucodental 2026-2027` i zero errors de pàgina/consola. **Resultat: cap bug real** (24/24 comprovacions en verd a les dues pestanyes), en preview de producció (`:4173`) i en dev (`:5174`).

#### Verificació
- `tsc -b` 0 · `lint` 0 errors / 19 warnings · `test` 26 fitxers / **298** verds · `build` OK (`dist/` 3,0 MB, `sw.js` versió `ea8f7b022d8e`, 23 fitxers precachejats, 2997 kB) · `scripts/verify-teacher-cold-load.mjs` ✓ 24/24 i `scripts/verify-teacher-login.mjs` ✓.
