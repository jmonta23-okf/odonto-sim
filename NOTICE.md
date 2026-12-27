# NOTICE · ODONTO-SIM v1.0.0

**Projecte:** ODONTO-SIM · Simulador de Radiodiagnòstic Dental
**Autoria:** Josep Montañà Piqué
**Any:** 2026
**Llicència:** GNU GPL-3.0-or-later (programari, `LICENSE`) · CC BY-NC-SA 4.0 (continguts, `LICENSE-CONTENT.md`)

Aquest document declara **com s'ha fet el projecte**, **què fa i què no fa el programari** i **quins drets i deures** té qui el fa servir.

---

## 1. Declaració d'ús de la intel·ligència artificial (art. 50 RIA)

### 1.1. Sense IA en temps d'execució

**ODONTO-SIM no executa cap sistema d'intel·ligència artificial en temps d'execució.** No hi ha models, no hi ha crides al núvol i no hi ha telemetria. Tot el càlcul és codi determinista que corre al navegador:

- el motor de física radiològica (atenuació per Beer-Lambert, generació procedural de la imatge en CPU i pintat en Canvas 2D),
- el motor de puntuació (`45 % pre-clínica + 55 % simulació`, `Apte ≥ 50`),
- les insígnies (6) i la persistència local (IndexedDB amb Dexie),
- l'exportació (JSON/CSV) i el Taulell Docent.

Per tant, el programari **no és un «sistema d'IA»** d'acord amb el Reglament (UE) 2024/1689 d'intel·ligència artificial (RIA): no fa perfilat de persones, no fa biometria i no pren decisions automatitzades sobre l'alumnat. Els resultats els interpreta sempre un docent humà.

Aquesta situació compleix el **requisit de transparència de l'art. 50 RIA**, aplicable a partir del **2 d'agost de 2026**: les persones que interactuen amb el sistema saben que no parlen amb una IA i que la nota la decideix el professorat a partir de la rúbrica.

### 1.2. Eines d'IA usades en desenvolupament

| Eina / agent | Ús concret | Supervisió |
|---|---|---|
| **Google Antigravity** (assistent de programació) | Generació inicial assistida del projecte (primera versió dels mòduls i de les dades sintètiques simulades) | Supervisió humana des del primer moment |
| **Hermes Agent / Kai** (agent d'IA al contenidor de treball) | Desenvolupament i refactorització per sprints (Sprints 0–4), auditoria tècnica, testos (`vitest`), correcció de cites normatives, documentació tècnica i rodatge de la PWA | *Human-in-the-loop* `[OIA-08]` `[OIA-10]`: cada canvi es comprova amb `tsc -b`, `npm run lint`, `npm test` i `npm run build`, i l'autor valida el resultat |
| **Revisió externa assistida per IA** | Contrast normatiu i clínic (RD 769/2014, RD 601/2019, RD 1029/2022, RD 1085/2009, RD 1976/1999, guies CSN GS 5.11 i IS-17, ICRP 103) | Contrast amb fonts oficials primàries (BOE, CSN); l'autor decideix què s'accepta `[OIA-29]` |

- Les eines d'IA **no s'han fet servir mai amb dades reals d'alumnat**: tots els pacients, imatges i registres són sintètics o anònims (codi d'alumne).
- Cap agent d'IA no ha executat `git push` ni ha publicat contingut sense ordre explícita de l'autor.

### 1.3. Què assumeix l'autor humà

**Josep Montañà Piqué** assumeix la responsabilitat final de la qualitat pedagògica, clínica i normativa:

- disseny curricular del Mòdul 0732 (Exploració de la cavitat oral) del CFGS d'Higiene Bucodental (Títol: RD 769/2014),
- definició dels escenaris clínics, les 9 missions, les 6 insígnies i el sistema d'avaluació,
- revisió de la terminologia radiològica i de la conformitat normativa,
- decisió final sobre qualsevol canvi proposat per una eina d'IA.

---

## 2. Privadesa, SAGA i RGPD

- **Zero telemetria.** L'aplicació no envia cap dada fora del dispositiu: no hi ha analítica, ni cookies de tercers, ni peticions a servidors propis o aliens (l'única petició externa és la tipografia de Google Fonts, que el navegador pot cachejar).
- **Dades 100 % locals.** El progrés es desa a l'IndexedDB del navegador (`OdontoSimDB`, `OdontoSimTeacherDB`). No hi ha backend.
- **DNI/NIE mai en text pla.** La importació del CSV del SAGA valida el format i detecta duplicats de document en memòria, però **només persisteix la versió ofuscada** (`****1234`). Per exportar notes al SAGA només s'utilitza el **NIA**.
- **Exportació anonimitzada per defecte.** El JSON de mètriques surt sense nom de l'alumne (només el codi/àlies sanititzat) i amb el pacient com a «Pacient simulat». El commutador per incloure el nom és explícit i desactivat per defecte.
- **«Pànic RGPD» real.** Un botó accessible (confirmació en 2 passos amb la paraula `ESBORRAR`) esborra de debò totes les bases IndexedDB de l'app, `localStorage`, `sessionStorage` (inclosa la sessió docent) i les cachés del navegador (`caches`).
- **Docent ≠ seguretat de servidor.** El PIN docent (`VITE_TEACHER_PIN`) és un **bloqueig pedagògic d'UX** al navegador, per evitar accessos accidentals de l'alumnat en ordinadors d'aula compartits; no és seguretat criptogràfica.
- **Prohibició expressa de pujar dades sensibles a IA externa** `[OIA-03]` `[OIA-37]`: **no pugeu CSV del SAGA ni JSON identificables d'alumnes a eines d'IA externes**; processeu-los sempre localment. L'app ho recorda amb un avís a les pantalles d'importació/exportació del Taulell Docent.

> Aquesta política és coherent amb les *Orientacions per a l'ús de la intel·ligència artificial als centres educatius* (Departament d'Educació i Formació Professional, 2026), marcadors `[OIA-03]`, `[OIA-08]`, `[OIA-10]`, `[OIA-29]` i `[OIA-37]`.

---

## 3. Propietat intel·lectual i cita de fonts (art. 32 TRLPI)

- Els textos normatius i les dades oficials que es citen (reials decrets, guies del CSN, ICRP 103, documents del Departament d'Educació) es fan servir amb **finalitat docent i il·lustrativa**, amb cita i enllaç a la font original, d'acord amb l'**article 32 del Reial Decret Legislatiu 1/1996, de 12 d'abril (Text Refós de la Llei de Propietat Intel·lectual)**.
- El **codi** és programari lliure sota **GNU GPL-3.0-or-later** (`LICENSE`, text íntegre oficial).
- Els **continguts educatius** (textos, escenaris, documentació) són **CC BY-NC-SA 4.0** (`LICENSE-CONTENT.md`).
- Les dades dels pacients, les radiografies digitals i els registres de pràctiques són **100 % simulats**: no corresponen a cap persona ni a cap exploració real.
- La marca i el nom d'ODONTO-SIM pertanyen al seu autor. Els noms de tercers (React, Vite, Three.js, Dexie, Zustand, i18next, Lucide…) pertanyen als seus respectius titulars i es fan servir amb les seves llicències.

### 3.1. Actius 3D del gabinet (v1.0.3 / Sprint 5)

- **Aquest repositori no inclou cap model 3D de tercers.** Tot el gabinet, la butaca dental, la prestatgeria, l'armari de radioprotècnia, la mampara i el fantoma del pacient estan **modelats proceduralment** amb primitives de Three.js (`RoundedBox`, cilindres, càpsules, tors) i materials PBR propis, dins `src/modules/environment/`, `src/modules/patient-avatar/` i `src/modules/xray-engine/`.
- La carpeta `public/models/` està reservada per a `.glb` **CC0 1.0 Universal** (domini públic) que el docent vulgui afegir (butaca amb llum operatòria, unitat mòbil de raigs X i prestatgeria). El codi els detecta automàticament (`src/modules/environment/modelSlots.tsx`) i substitueix el mobiliari procedural; el service worker els precacheja com qualsevol altre actiu de `dist/`.
- Si s'hi afegeix qualsevol model que **no** sigui CC0, caldrà documentar-ne aquí l'autoria, la llicència i la font.
- El feix de raigs X, les zones calenta/segura i els rètols són geometria i llum generades en temps d'execució: no són imatges ni vídeos de tercers.

---

## 4. Canals públics

Aquest projecte no té adreça de correu personal per a incidències. Feu servir els canals públics del repositori:

- **Incidències / errors:** https://github.com/jmonta23-okf/odonto-sim/issues
- **Preguntes i debat:** https://github.com/jmonta23-okf/odonto-sim/discussions

---

## 5. Accessibilitat (WCAG)

L'interfície s'ha dissenyat amb **criteris d'accessibilitat** (contrasts, etiquetes `aria`, diàlegs amb `Escape` i focus gestionat, text alternatiu, navegació per teclat als diàlegs). **L'auditoria formal amb axe/Lighthouse està pendent** i es farà abans de la v1.1; no es pot afirmar encara una conformitat WCAG 2.1 AA completa.

---

## 6. Limitacions conegudes (honestedat)

- **Idiomes:** el català és l'idioma complet (92 claus, tota la UI); `es` i `en` tenen paritat de claus (92/92) però la revisió lingüística integral es farà a la `v1.1`.
- **Motor radiogràfic:** la imatge es genera **proceduralment en CPU** (síntesi anatòmica 2D amb Beer-Lambert per capes: esmalt, dentina, polpa, os trabecular/cortical, PDL, si maxil·lar i conducte mandibular) i es pinta en **Canvas 2D** amb finestra de contrast (Nivell/Amplada); no és *ray tracing* WebGL/GLSL ni una radiografia real (previst a la `v2.0`).
- **Patologies ocultes:** el motor inclou **2 patologies ocultes** en escenaris; la llibreria docent en té **6** ampliables.
- **Missions:** 9 missions reals (3 Bronze, 3 Plata, 3 Or); les 15 del PRD inicial són objectiu de la `v2.0`.
- **Documentació:** el plànol tècnic (arquitectura de dades, rutes, fórmules) és a `AGENTS.md`; l'especificació de referència és a `docs/PRD.md`.
- **Models 3D externs:** el gabinet i el fantoma són procedureals (sense `.glb` de tercers). Els models CC0 de `public/models/` són opcionals i, si no hi són, l'app funciona igual; `public/models/README.md` en documenta les convencions d'ancoratge.
- **Render 3D:** Three.js amb Canvas de React Three Fiber, sense *ray tracing* ni postprocessat (previst a la `v2.0`).

---

*ODONTO-SIM v1.0.0 · Josep Montañà Piqué · 2026 · GPL-3.0-or-later (codi) i CC BY-NC-SA 4.0 (continguts) · Entorn 100 % simulat, sense radiació real.*
