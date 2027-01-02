# 📘 MANUAL DOCENT
## Simulador de Radiodiagnòstic Dental — ODONTO-SIM v1.0

**Versió:** 2.0.0
**Data:** Juny de 2026
**Autor:** Josep Montañà Piqué
**Destinataris:** Professorat del CFGS d'Higiene Bucodental
**Marc legal:** Reial Decret 769/2014 · Ordre EDU/71/2022 · RD 601/2019 (justificació i optimització) · RD 1085/2009 (instal·lació i utilització d'aparells de raigs X) · RD 1029/2022 (protecció contra les radiacions ionitzants)

---

## 📑 Índex

1. [Presentació del simulador](#1-presentació-del-simulador)
2. [Marc curricular oficial](#2-marc-curricular-oficial)
3. [Requisits tècnics i instal·lació](#3-requisits-tècnics-i-instal·lació)
4. [Primers passos a l'aula](#4-primers-passos-a-laula)
5. [Seqüència didàctica recomanada](#5-seqüència-didàctica-recomanada)
6. [Activitats avaluables](#6-activitats-avaluables)
7. [Taulell Docent i gestió de dades](#7-taulell-docent-i-gestió-de-dades)
8. [Importació d'alumnes des del SAGA](#8-importació-dalumnes-des-del-saga)
9. [Guia de missions disponibles](#9-guia-de-missions-disponibles)
10. [Rúbriques d'avaluació (RA4, RA5, RA6)](#10-rúbriques-davaluació-ra4-ra5-ra6)
11. [Mode Desenvolupador](#11-mode-desenvolupador)
12. [Resolució de problemes](#12-resolució-de-problemes)
13. [Annexos](#13-annexos)

---

## 1. Presentació del simulador

### 1.1 Què és ODONTO-SIM v1.0?

**ODONTO-SIM v1.0** és un simulador 3D immersiu en primera persona, dissenyat específicament per a l'aprenentatge pràctic de les tècniques de **radiodiagnòstic dental intraoral** i els protocols de **radioprotecció**. Reprodueix fidelment un gabinet dental real amb dues zones diferenciades:

- **Zona calenta** (gabinet): butaca, equip de raigs X articulat, receptors, posicionadors XCP i elements de protecció (armilla i collar de plom).
- **Zona segura** (control): darrere la mampara plomada, amb el panell de control digital i el disparador.

### 1.2 Per què un simulador?

| Avantatge pedagògic | Explicació |
|---------------------|-----------|
| 🛡️ **Seguretat** | L'alumne pot equivocar-se sense exposar ningú a radiació ionitzant. |
| 🔁 **Rejugabilitat** | Pot repetir la presa fins a assolir la qualitat diagnòstica. |
| 📊 **Mètriques objectives** | Cada acció es mesura i es pot comparar amb l'òptim teòric. |
| 💰 **Estalvi de consumibles** | Elimina el cost de sensors, plaques i revelats durant la fase d'aprenentatge. |
| 🎯 **Feedback immediat** | El sistema explica el *per què* de cada error (elongació, con cut, etc.). |
| 🧠 **Integració curricular profunda** | Avalua 4 Resultats d'Aprenentatge del MP 0732 en un únic flux. |

### 1.3 Diferenciació respecte a altres eines

A diferència dels simuladors comercials que utilitzen imatges pre-renderitzades, **ODONTO-SIM v1.0 genera cada radiografia de manera procedural** mitjançant un motor de *Ray Tracing* ortogonal que aplica la **Llei d'Atenuació de Beer-Lambert** (`I = I₀ · e^(-μx)`) sobre els volums interns de l'avatar del pacient. Això vol dir que:

- Cada imatge és **única** i reflecteix exactament el posicionament i els paràmetres introduïts.
- Els errors (elongació, escurçament, superposició, *cone cut*, sub/sobreexposició) són **conseqüència física real** de les decisions de l'alumne.
- Les patologies ocultes (càries interproximals, quists radiculars) **només es fan visibles** si la presa és tècnicament correcta.

---

## 2. Marc curricular oficial

El simulador cobreix **sis Resultats d'Aprenentatge** del **Mòdul Professional 0732 — Exploració de la cavitat oral** (198 h, 10 ECTS), distribuïts en dues fases didàctiques integrades:

### 📋 Fase Pre-Clínica (6 tabs obligatoris)

| Resultat d'Aprenentatge | Criteris d'avaluació | Component didàctic |
|-------------------------|---------------------|-------------------|
| **RA4** — Efectua l'anamnesi i l'exploració de la cavitat bucodental | 4.3, 4.4, 4.7 | Història clínica + Anamnesi + Justificació |
| **RA5.6** — Selecciona la tècnica per obtenir la imatge | 5.6 | Selector Bisectriu / Paral·lelisme |
| **RA6.1** — Identifica els efectes biològics de les radiacions ionitzants | 6.1 | Mòdul Biologia de la Radiació |
| **RA6.2** — Enumera la normativa i legislació aplicable | 6.2 | Marc normatiu (RD 1085/2009, RD 601/2019, RD 1029/2022, EURATOM) |

### 🦷 Fase Clínica (Simulació 3D)

| Resultat d'Aprenentatge | Criteris d'avaluació | Component didàctic |
|-------------------------|---------------------|-------------------|
| **RA5** — Aplica tècniques per obtenir imatges de radiodiagnòstic dental | 5.4, 5.6, 5.8 | Gabinet 3D + posicionament + exposició |
| **RA6** — Aplica mesures de radioprotecció i qualitat | 6.4, 6.5, 6.7 | Checklist de radioprotecció + imatge |

### 📸 RA5 — Aplicar tècniques per obtenir imatges de radiodiagnòstic dental

| Criteri d'avaluació | Com es treballa al simulador |
|---------------------|-----------------------------|
| **5.1** Defineix els raigs X, la interacció amb la matèria i la formació de la imatge | Mode tutoria amb tooltips que expliquen la Llei de Beer-Lambert i els materials radiològics. |
| **5.4** Posiciona el/la pacient segons la tècnica | Avatar 3D amb plans facials de referència (Camper, Frankfort) i indicadors visuals. |
| **5.5** Prepara els materials i equips | Inventari interactiu de receptors (mides 0/1/2), posicionadors XCP (blau/groc/vermell) i armilles de plom. |
| **5.6** Selecciona la tècnica | Selector de tècnica (bisectriu / paral·lelisme / aleta de mossegada). |
| **5.8** Efectua el tractament digital de la imatge | Visualitzador amb controls de finestra/nivell, zoom i anotacions. |

### 🛡️ RA6 — Aplicar mesures de radioprotecció i qualitat

| Criteri d'avaluació | Com es treballa al simulador |
|---------------------|-----------------------------|
| **6.1** Identifica els efectes biològics | Mòdul interactiu amb radiòlisi de l'aigua, dany a l'ADN, efectes deterministes/estocàstics. |
| **6.2** Enumera la normativa | Consulta integrada del RD 1085/2009, el RD 601/2019 i el RD 1029/2022 amb test de comprensió. |
| **6.3** Defineix la protecció radiològica bàsica | Checklist interactiu amb explicacions normatives. |
| **6.4** Classifica les mesures de protecció específica | Sistema de *triggers* de zones (calenta/segura) amb error crític si l'operador no surt. |
| **6.5** Observa les mesures de protecció en simulacions | Registre automàtic de compliment/no compliment a cada sessió. |
| **6.7** Estableix els criteris de qualitat | Score automàtic de qualitat diagnòstica (APTE / LIMITAT / NO APTE). |

### 🔗 Connexió amb altres mòduls

- **MP 0731** — Estudi de la cavitat oral: anatomia dental visible a l'avatar.
- **MP 0738** — Projecte Intermodular: l'alumne pot utilitzar el simulador com a banc de proves per al seu projecte final.
- **MP 1665** — Digitalització: el simulador és un exemple real de transformació digital aplicada al sector sanitari.
- **MP 1708** — Sostenibilitat: estalvi de consumibles (sensors, pel·lícules) respecte a pràctiques reals.

---

## 3. Requisits tècnics i instal·lació

### 3.1 Maquinari mínim

| Component | Mínim | Recomanat |
|-----------|-------|-----------|
| **CPU** | Intel i5 / AMD Ryzen 5 (4 nuclis) | Intel i7 / AMD Ryzen 7 |
| **RAM** | 8 GB | 16 GB |
| **GPU** | Intel UHD 620 / AMD Vega 8 | NVIDIA GTX 1050 / AMD RX 560 |
| **Emmagatzematge** | 500 MB lliures | SSD amb 1 GB lliures |
| **Pantalla** | 1366×768 | 1920×1080 (Full HD) |
| **Ratolí** | Sí (imprescindible) | Amb roda i botons laterals |
| **Connexió** | No cal internet (offline-first) | Recomanada per actualitzacions |

### 3.2 Programari

- **Sistema operatiu:** Windows 10/11, macOS 11+, Linux (Ubuntu 20.04+)
- **Navegador:** Chrome 110+, Edge 110+, Firefox 115+, Safari 16.4+
- **No cal** instal·lar cap software addicional

### 3.3 Instal·lació a l'aula

#### Opció A — Desplegament local (recomanat per a aules sense internet)

```bash
# 1. Copia la carpeta del projecte a cada ordinador
# 2. Obre la terminal dins la carpeta i executa:
npm install
npm run dev

# 3. Obre el navegador a:
http://localhost:5174
```

> 💡 **Nota:** El port per defecte és el **5174**. Si està ocupat, Vite triarà automàticament el següent disponible (5175, 5176...). La terminal mostrarà el port exacte.

#### Opció B — Servidor central de l'aula

```bash
# Al servidor de l'aula:
npm install
npm run build
npx serve dist
```
Els alumnes accedeixen des de qualsevol ordinador de l'aula via IP local.

#### Opció C — PWA (instal·lable a tauletes)

1. Accedeix al simulador des del navegador.
2. Clica la icona d'instal·lació (⊕) a la barra d'adreces.
3. L'app queda instal·lada com a aplicació nativa i funciona **offline**.

### 3.4 Comandes de desenvolupament

| Comanda | Port | Descripció |
|---------|------|-----------|
| `npm run dev` | 5174 (auto) | Servidor de desenvolupament |
| `npm run dev:alt` | 3001 | Port alternatiu |
| `npm run dev:3002` | 3002 | Port 3002 |
| `npm run dev:8080` | 8080 | Port 8080 |
| `npm run dev -- --port 4000` | 4000 | Port personalitzat |

---

## 4. Primers passos a l'aula

### 4.1 Sessió 0 — Presentació (30 minuts)

1. **Projecta el simulador** a la pissarra digital.
2. Explica el **flux de treball** complet: **Fase 0 (Pre-Clínica) → Fase A (Radioprotecció) → Fase B (Posicionament) → Fase C (Exposició) → Fase D (Imatge)**.
3. Fes una **demostració en viu** amb una periapical del quadrant 1.
4. Mostra el **Debriefing** final i explica les mètriques RA4, RA5 i RA6.

### 4.2 Sessió 1 — Primera presa (60 minuts)

1. Cada alumne obre el simulador.
2. **Modal de registre:** introdueixen el seu nom (es guarda al navegador).
3. Seleccionen la missió **"Primera Periapical"** (nivell Bronze).
4. Completen la **Fase Pre-Clínica** (6 tabs: Història, Anamnesi, Justificació, Tècnica, Biologia, Normativa).
5. Accedeixen al gabinet 3D i completen les fases A, B, C, D.
6. Mode **Tutoria** activat (guies visuals i tooltips).
7. Arriben al Debriefing.
8. **Entreguen el fitxer JSON** generat al docent (via Moodle, USB o xarxa).

### 4.3 Gestió del nom de l'alumne

- El nom es demana **només la primera vegada** que s'obre el simulador.
- Es guarda a `localStorage` del navegador (clau `odontosim_student_name`).
- L'alumne pot canviar-lo clicant la icona de perfil al Dashboard.
- El nom s'inclou automàticament a tots els JSONs d'avaluació.

---

## 5. Seqüència didàctica recomanada

### Unitat 1 — Fonaments de radiologia i pre-clínica (1a setmana)

| Sessió | Contingut teòric | Pràctica al simulador |
|--------|-----------------|----------------------|
| 1 | Física dels raigs X, formació de la imatge | Exploració lliure del gabinet 3D + Biologia de la radiació |
| 2 | Materials radiològics (radiopacs vs radiolúcids) | Observar com cada teixit atenua els raigs |
| 3 | Normativa de radioprotecció (RD 1085/2009, RD 601/2019, RD 1029/2022) | Missió "Protecció Bàsica" + Test de normativa |
| 4 | Tècnica de la bisectriu vs paral·lelisme | Missió "Angle Correcte" + Selector de tècnica |

### Unitat 2 — Tècniques intraorals (2a setmana)

| Sessió | Contingut teòric | Pràctica al simulador |
|--------|-----------------|----------------------|
| 5 | Periapicals: indicacions i tècnica | Missió "Primera Periapical" (flux complet) |
| 6 | Aletes de mossegada: detecció de càries | Missió "Aleta de Mossegada" |
| 7 | Oclusals: tècnica i usos | Missió "Pacient Sensible" |
| 8 | Errors radiogràfics: identificació i correcció | Missió "Error Detectiu" |

### Unitat 3 — Casos complexos (3a setmana)

| Sessió | Contingut teòric | Pràctica al simulador |
|--------|-----------------|----------------------|
| 9 | Sèries periapicals completes | Missió "Sèrie Completa Q1" |
| 10 | Pacients especials (infants, edèntuls, embarassades) | Missió "Dia Complex" |
| 11 | Patologies ocultes i diagnòstic | Missió "Patologia Oculta" |
| 12 | Auditoria de qualitat | Missió "Auditoria de Qualitat" |

### Unitat 4 — Projecte integrador (4a setmana)

- **Projecte Intermodular (MP 0738):** els alumnes dissenyen un protocol de qualitat radiològica utilitzant el simulador com a banc de proves.
- Entrega: JSON de 5 preses + informe PDF de millores proposades.

---

## 6. Activitats avaluables

### 🎯 Activitat 1 — Periapical individual amb pre-clínica (20% de la nota pràctica)

**Objectiu:** Obtenir una periapical del quadrant 1 amb qualitat diagnòstica, completant tot el flux pre-clínic.

**Criteris d'èxit:**
- ✅ **RA4:** Anamnesi completa i detecció de contraindicacions
- ✅ **RA6.1/6.2:** Tests de biologia i normativa superats (≥70%)
- ✅ **RA5.6:** Selecció correcta de la tècnica (bisectriu)
- ✅ **RA6:** Radioprotecció completa (armilla + collar + zona segura)
- ✅ **RA5:** Angulació vertical dins de ±3° de l'òptim
- ✅ Qualitat d'imatge: APTE (àpexs visibles, sense errors greus)

**Temps límit:** 15 minuts

**Entrega:** Fitxer JSON `metrics_[nom]_[data]_[hora].json`

### 🎯 Activitat 2 — Aleta de mossegada amb patologia oculta (25%)

**Objectiu:** Detectar una càries interproximal mitjançant una aleta de mossegada correcta.

**Criteris d'èxit:**
- ✅ Angulació horitzontal que eviti superposició de contactes
- ✅ Contrast adequat per visualitzar l'esmalt
- ✅ Descobriment de la patologia oculta

**Temps límit:** 12 minuts

### 🎯 Activitat 3 — Sèrie periapical completa (30%)

**Objectiu:** Realitzar 4 periapicals d'un quadrant amb qualitat diagnòstica.

**Criteris d'èxit:**
- ✅ Les 4 imatges APTE
- ✅ Temps total < 25 minuts
- ✅ Sense errors crítics de radioprotecció

**Entrega:** 4 fitxers JSON

### 🎯 Activitat 4 — Auditoria de qualitat (25%)

**Objectiu:** Analitzar 5 radiografies amb errors i corregir-les al simulador.

**Criteris d'èxit:**
- ✅ Identificació correcta dels errors (elongació, con cut, etc.)
- ✅ Correcció efectiva al simulador
- ✅ Informe escrit amb proposta de millora

---

## 7. Taulell Docent i gestió de dades

El projecte inclou un **Taulell Docent complet** accessible a la ruta `/teacher`.

### 7.1 Accés al Taulell Docent

1. Inicia el servidor: `npm run dev`
2. Obre el navegador a: `http://localhost:5174/teacher`
3. Inicia sessió amb el **PIN docent** (accés únic de professorat: no hi ha selector de rol ni permisos diferents; tothom qui hi entra té accés a tot el taulell):

| Camp | Valor |
|------|-------|
| PIN | El que hagis definit a `VITE_TEACHER_PIN` (per defecte `1234`) |

> 🔒 És un bloqueig pedagògic d'UX al navegador (client-side), no seguretat de servidor. La sessió es desa a `sessionStorage` i es tanca en tancar la pestanya.

### 7.2 Seccions del Taulell

| Secció | Funció principal |
|--------|------------------|
| 🏠 **Escriptori** | Vista general amb KPIs i accions ràpides |
| 📊 **Alumnes SAGA** | Importa el llistat oficial d'alumnes des del SAGA |
| 📤 **Importar JSONs** | Carrega els fitxers exportats pels alumnes |
| 👥 **Sessions** | Llista amb historial individual de cada alumne |
| 📈 **Analítica** | Gràfics d'errors, distribució de notes i recomanacions |
| 📄 **Exportar SAGA** | Genera CSV compatible amb el Departament d'Educació |
| 🔬 **Patologies** | Gestiona les patologies ocultes dels pacients 3D |
| ⚙️ **Configuració** | Pesos de qualificació, cohorts, preferències |

### 7.3 Estructura del JSON d'avaluació (schema v1.0.0)

Cada sessió genera un fitxer amb aquestes seccions:

```json
{
  "schemaVersion": "1.0.0",
  "metadata": {
    "studentName": "Maria Garcia",
    "sessionId": "uuid",
    "scenario": "Primera Periapical",
    "timestamp": "2026-06-18T14:30:22Z"
  },
  "curriculum": {
    "royalDecree": "RD 769/2014",
    "module": "0732",
    "learningResults": ["RA4", "RA5", "RA6"]
  },
  "anamnesisAndExploration": {
    "historyReviewed": true,
    "anamnesisCompleted": true,
    "significantDataDetected": true,
    "score": 100,
    "criteriaEvaluated": { "4.3": "PASS", "4.4": "PASS", "4.7": "PASS" }
  },
  "radiobiologyAndLaw": {
    "biologyModuleCompleted": true,
    "legalModuleCompleted": true,
    "justificationDecision": "apta",
    "techniqueSelected": "bisectriu",
    "techniqueAppropriate": true,
    "criteriaEvaluated": { "6.1": "PASS", "6.2": "PASS", "5.6": "PASS" }
  },
  "radioprotection": {
    "leadApronPlaced": true,
    "thyroidCollarPlaced": true,
    "operatorInSafeZone": true,
    "score": 100,
    "criteriaEvaluated": { "6.4": "PASS", "6.5": "PASS" }
  },
  "geometricAccuracy": {
    "verticalAngulation": { "actual": 18, "optimal": 20, "error": 2 },
    "horizontalAngulation": { "actual": -2, "optimal": 0, "error": 2 },
    "overallScore": 92,
    "criterionEvaluated": { "5.8": "PASS" }
  },
  "imageQuality": {
    "apexVisibility": true,
    "crownVisibility": true,
    "diagnosticAdequacy": "APTE",
    "score": 88,
    "criteriaEvaluated": { "6.7": "PASS" }
  },
  "scoring": {
    "overallScore": 93,
    "grade": "Excel·lent",
    "passed": true
  },
  "integrity": {
    "hash": "sha256...",
    "generatedBy": "ODONTO-SIM v1.0"
  }
}
```

### 7.4 Recollida de JSONs a l'aula

**Mètodes recomanats:**

1. **Carpeta compartida de xarxa:** cada alumne copia el seu JSON a `\\servidor\entregues\higiene\`.
2. **Moodle / Classroom:** pujada com a tasca.
3. **USB directe:** per a aules sense xarxa.
4. **Email:** els alumnes envien el JSON al correu del docent.

### 7.5 Processament al Taulell Docent

1. Accedeix a `/teacher` i inicia sessió.
2. Ves a **"Importar JSONs"**.
3. Arrossega els fitxers (o selecciona'ls) a l'àrea de drag&drop.
4. El sistema valida l'schema v1.0.0 i registra les sessions a la cohort activa.
5. 💡 *També pots carregar **5 sessions de mostra** per provar el taulell sense dades reals.*
6. Revisa les **analítiques** (errors freqüents, distribució de notes, recomanacions).
7. Exporta el **CSV per al SAGA** des de la secció "Exportar SAGA".

---

## 8. Importació d'alumnes des del SAGA

El Taulell Docent pot importar el llistat oficial d'alumnes exportat des del SAGA del Departament d'Educació, permetent **vincular automàticament** les sessions JSON amb el **NIA real** de cada alumne.

### 8.1 Format del CSV del SAGA

El CSV ha de seguir aquest format (separador `;`, cometes dobles):

```csv
#;"ALUMNE";"DOCUMENT IDENTITAT"
12345678;"GARCIA PUIG, MARIA";"12345678A"
23456789;"MARTINEZ LOPEZ, JOAN";"23456789B"
34567890;"FERNANDEZ RIERA, ANNA";"34567890C"
```

**Característiques tècniques:**
- Separador: punt i coma (`;`)
- Qualificador de text: cometes dobles (`"`)
- Codificació: UTF-8 (amb o sense BOM)
- Primera línia: capçalera amb `#`, `ALUMNE`, `DOCUMENT IDENTITAT`
- Format de nom: `COGNOM1 COGNOM2, NOM`

### 8.2 Procés d'importació

1. Accedeix al Taulell Docent.
2. Ves a la secció **"Alumnes SAGA"** (icona 📊 al sidebar).
3. Descarrega la **plantilla de mostra** (opcional, per proves).
4. Arrossega el CSV exportat del SAGA a la zona de drop.
5. Revisa el **preview** amb els alumnes detectats (documents ofuscats per privacitat).
6. Confirma la importació.
7. Els alumnes es guarden a **IndexedDB** (base de dades `OdontoSimTeacherDB` v2).

### 8.3 Vinculació automàtica sessions ↔ alumnes

Quan un alumne importat del SAGA realitza una sessió al simulador, el sistema fa **matching intel·ligent** pel nom:

1. **Coincidència exacta** (nom complet idèntic).
2. **Ordre invers** ("GARCIA PUIG, MARIA" ↔ "MARIA GARCIA PUIG").
3. **Coincidència parcial** (nom de pila + almenys un cognom).

### 8.4 Exportació al SAGA amb NIA real

A l'exportar les notes, el CSV generat utilitza el **NIA real del SAGA** (no el simulat):

```
NIA;COGNOMS_NOM;MODUL;RA4_Anamnesi;RA5.6_Tècnica;RA6.1_Biologia;RA6.2_Normativa;RA5_Precisió;RA6_Radioprotecció;NOTA_GLOBAL;QUALIFICACIO
12345678;Garcia Puig, Maria;0732;95,00;100,00;85,00;90,00;92,00;100,00;94,50;APTE
```

---

## 9. Guia de missions disponibles

### 🥉 Nivell Bronze (Fonaments)

| Missió | Objectiu pedagògic | RAs | Temps |
|--------|-------------------|-----|-------|
| Primera Periapical | Familiaritzar-se amb el flux complet (0→A→B→C→D) | 4, 5, 6 | 15 min |
| Protecció Bàsica | Consolidar RA6 (armilla + collar + zona segura) | 6 | 5 min |
| Angle Correcte | Practicar la tècnica de la bisectriu (±5°) | 5 | 8 min |
| Evitar el *Cone Cut* | Centrat correcte del feix sobre el receptor | 5 | 8 min |
| Pacient Infantil | Adaptar paràmetres a menor densitat òssia | 5, 6 | 10 min |

### 🥈 Nivell Plata (Tècnica)

| Missió | Objectiu pedagògic | RAs | Temps |
|--------|-------------------|-----|-------|
| Aleta de Mossegada | Detectar càries interproximal oculta | 5, 6 | 12 min |
| Sèrie Completa Q1 | 4 periapicals amb qualitat diagnòstica | 5, 6 | 25 min |
| Pacient Sensible | Gestionar reflex de nàusea | 5 | 15 min |
| Error Detectiu | Identificar i corregir un error intencionat | 5, 6 | 15 min |
| Optimització d'Exposició | Mínima dosi amb qualitat acceptable | 5, 6 | 12 min |

### 🥇 Nivell Or (Clínic)

| Missió | Objectiu pedagògic | RAs | Temps |
|--------|-------------------|-----|-------|
| Dia Complex | 5 pacients diferents en 30 min | 4, 5, 6 | 30 min |
| Patologia Oculta | Descobrir quist/càries amb presa perfecta | 5 | 20 min |
| Auditoria de Qualitat | Revisar 10 imatges i detectar errors | 5, 6 | 25 min |
| Protocol d'Urgència | Presa amb temps i recursos limitats | 5, 6 | 15 min |
| Projecte Intermodular | Dissenyar protocol de qualitat | 5, 6, 0738 | 60 min |

---

## 10. Rúbriques d'avaluació (RA4, RA5, RA6)

### 📋 RA4 — Anamnesi i exploració (sobre 10 punts)

| Criteri | Punts | Observacions |
|---------|-------|-------------|
| Història clínica revisada | 2 | Lectura completa de totes les seccions |
| Anamnesi completada | 2 | 8 preguntes del formulari |
| Dades significatives detectades | 3 | Identificació d'alertes (embaràs, bifosfonats, etc.) |
| Justificació radiològica (ALARA) | 3 | Decisió correcta: APTA / AJORNADA / NO APTA |
| **Total** | **10** | |

### 🧬 RA6.1 i RA6.2 — Biologia i normativa (sobre 10 punts)

| Criteri | Punts |
|---------|-------|
| Mòdul de biologia de la radiació completat | 2 |
| Test de biologia (≥70% encerts) | 3 |
| Mòdul de normativa completat | 2 |
| Test de normativa (≥70% encerts) | 3 |
| **Total** | **10** |

### 🎯 RA5.6 — Selecció de la tècnica (sobre 10 punts)

| Criteri | Punts |
|---------|-------|
| Tècnica correcta per al tipus de radiografia | 6 |
| Justificació de l'elecció | 2 |
| Receptor i posicionador coherents | 2 |
| **Total** | **10** |

### 📐 RA5 — Precisió geomètrica (sobre 10 punts)

| Nota | Error vertical | Error horitzontal | *Cone cut* | Qualitat imatge |
|------|---------------|-------------------|-----------|-----------------|
| **10 — Excel·lent** | ≤ 2° | ≤ 2° | Cap | APTE |
| **8 — Notable** | ≤ 5° | ≤ 4° | Cap | APTE |
| **6 — Apte** | ≤ 8° | ≤ 6° | Lleu | LIMITAT |
| **4 — Millorable** | ≤ 12° | ≤ 10° | Moderat | LIMITAT |
| **<4 — No apte** | > 12° | > 10° | Sever | NO APTE |

### 🛡️ RA6 — Radioprotecció (sobre 10 punts)

| Criteri | Punts | Observacions |
|---------|-------|-------------|
| Armilla de plom col·locada | 3 | Ha de cobrir tot el tors |
| Collar tiroidal col·locat | 3 | Ajustat al coll |
| Operador a zona segura | 4 | **Error crític** si no es compleix |
| **Total** | **10** | Menys de 7 = **NO APTE automàtic** |

### 🎯 Qualitat diagnòstica de la imatge (sobre 10 punts)

| Criteri | Punts |
|---------|-------|
| Àpexs complets visibles | 3 |
| Corones completes | 2 |
| Espais interproximals visibles | 2 |
| Contrast adequat | 2 |
| Sense artefactes greus | 1 |

### 📊 Fórmula de nota final

```
Nota final = (Pre-clínica × 45%) + (Simulació × 55%)

On:
  Pre-clínica = (RA4 × 0,25) + (RA5.6 × 0,25) + (RA6.1 × 0,25) + (RA6.2 × 0,25)
  Simulació = (RA5 × 0,40) + (RA6 × 0,35) + (Qualitat × 0,25)
```

**Condicions d'aprovat:**
- RA6 ≥ 7 (radioprotecció és **prerequisit**)
- Cap error crític de radioprotecció
- Justificació ALARA correcta (no disparar en pacients amb contraindicacions)
- Nota final ≥ 5

---

## 11. Mode Desenvolupador

El simulador inclou un **Mode Desenvolupador** que permet navegar lliurement per totes les fases sense complets prerequisits. Ideal per:

- 🧪 Provar ràpidament funcionalitats específiques.
- 🎓 Demostracions en classe sense passar per la Pre-Clínica.
- 🔧 Depuració durant el desenvolupament.

### 11.1 Activació/desactivació

El mode es controla amb la variable d'entorn al fitxer `.env`:

```bash
# ACTIU (desenvolupament i proves docents)
VITE_DEV_MODE=true

# INACTIU (producció / avaluació oficial amb alumnes)
VITE_DEV_MODE=false
```

Després de canviar-ho, cal **reiniciar el servidor** (`npm run dev`).

### 11.2 Panell de navegació ràpida

Quan el mode està actiu, apareix un petit botó **🛠️ DEV** a la cantonada inferior esquerra de totes les pantalles. En clicar-lo s'obre un panell amb:

#### Navegació directa
- 🏠 Dashboard
- 📋 Pre-Clínica (carrega pacient automàticament)
- 🦷 Simulació 3D (salta totes les fases prèvies)
- 📊 Debriefing (amb mètriques de mostra)
- 👨‍🏫 Taulell Docent

#### Missions ràpides
- 🥉 Bronze #1: Primera Periapical
- 🥈 Plata #1: Aleta de Mossegada
- 🥇 Or #1: Dia Complex

#### Accions
- 🔄 Reset complet de l'estat
- ⚡ Forçar nom "Alumne DEV"

#### Informació d'estat en temps real
- Ruta actual
- Nom de l'alumne
- Missió carregada
- Fase actual
- Estat de radioprotecció i exposició

### 11.3 Botó de salt al Dashboard

Al Dashboard, quan el mode dev està actiu, apareix un botó addicional:

**⚡ Saltar Pre-Clínica → Simulació 3D (DEV)**

Aquest botó:
1. Assigna automàticament el nom "Alumne DEV" si no n'hi ha.
2. Carrega un escenari aleatori.
3. Salta directament a la **Simulació 3D** (sense passar per Pre-Clínica).

### 11.4 Desactivació per a l'avaluació oficial

**Abans d'una avaluació amb alumnes reals:**

1. Edita el `.env`: `VITE_DEV_MODE=false`
2. Reinicia el servidor.
3. Verifica que el botó DEV no apareix a cap pantalla.

> ⚠️ **Important:** Mai facis una avaluació oficial amb el mode dev actiu, ja que els alumnes podrien saltar-se fases obligatòries.

---

## 12. Resolució de problemes

### ❓ El navegador no carrega l'escena 3D

**Símptoma:** Pantalla en blanc o error de WebGL.
**Solució:**
1. Verifica que el navegador suporta WebGL 2: [https://webglreport.com](https://webglreport.com)
2. Actualitza els controladors de la targeta gràfica.
3. Prova amb Chrome o Edge (millor compatibilitat que Firefox antic).

### ❓ El simulador va lent (baix FPS)

**Símptoma:** Moviment espasmòdic, menys de 30 FPS.
**Solució:**
1. Tanca altres aplicacions (navegadors, ofimàtica).
2. Redueix la resolució de la finestra.
3. A `vite.config.ts`, afegeix `server.hmr.overlay = false` per reduir càrrega.

### ❓ L'alumne no recorda el seu nom / vol canviar-lo

**Solució:** Clicar la icona de perfil al Dashboard → "Canviar nom".

### ❓ El fitxer JSON no es descarrega

**Símptoma:** El botó no respon.
**Solució:**
1. Verifica que el navegador permet descàrregues.
2. Revisa la carpeta `Descàrregues` del sistema.
3. Els JSONs també es guarden a `localStorage` (clau `odontosim_session_exports`, fins a 50 sessions) i es poden recuperar des de la consola del navegador.

### ❓ Error de compilació `npm install`

**Solució típica:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### ❓ El port està ocupat

**Solució:** Vite tria automàticament el següent port disponible. La terminal mostra el port exacte. Alternativa:

```bash
npm run dev:alt      # Port 3001
npm run dev:8080     # Port 8080
npm run dev -- --port 4000  # Port personalitzat
```

### ❓ El Taulell Docent no carrega les dades

- Revisa la consola del navegador (F12) per veure errors.
- Les dades es guarden a **IndexedDB** (base `OdontoSimTeacherDB` v2). Si esborres la memòria cau, es perdran.

### ❓ Un JSON no es pot importar al Taulell Docent

- Verifica que l'alumne ha exportat des de la pantalla de **Debriefing** (no des del simulador).
- El fitxer ha de tenir l'estructura de l'**schema v1.0.0**.
- Revisa la llista d'errors que mostra el validador.

### ❓ El CSV no s'importa al SAGA

Assegura't que el SAGA està configurat per llegir:
- Separador: `;`
- Decimal: `,`
- Codificació: **UTF-8 amb BOM** (el nostre CSV ja l'inclou)

---

## 13. Annexos

### 📎 Annex A — Glossari trilingüe (CA / ES / EN)

| Català | Castellà | English |
|--------|----------|---------|
| Angulació vertical | Angulación vertical | Vertical angulation |
| Tècnica de la bisectriu | Técnica de la bisectriz | Bisecting angle technique |
| Radiopacitat | Radiopacidad | Radiopacity |
| Feix de raigs X | Haz de rayos X | X-ray beam |
| Àpex dental | Ápice dental | Dental apex |
| Tall de con (*cone cut*) | Corte de cono | Cone cut |
| Elongació | Elongación | Elongation |
| Escurçament | Acortamiento | Foreshortening |
| Armilla de plom | Chaleco de plomo | Lead apron |
| Collar tiroidal | Collar tiroideo | Thyroid collar |
| Aleta de mossegada | Aleta de mordida | Bitewing |
| Periapical | Periapical | Periapical |
| Anamnesi | Anamnesis | Anamnesis |
| Justificació radiològica | Justificación radiológica | Radiological justification |
| Principi ALARA | Principio ALARA | ALARA principle |

### 📎 Annex B — Normativa de referència

- **Reial Decret 769/2014**, de 12 de setembre, pel qual s'estableix el títol de Tècnic Superior en Higiene Bucodental (BOE-A-2014-10066).
- **Ordre EDU/71/2022**, de 20 d'abril, per la qual s'estableix el currículum del CFGS d'Higiene Bucodental a Catalunya (DOGC núm. 8654, de 26.4.2022).
- **Reial Decret 1029/2022**, de 20 de desembre, pel qual s'aprova el Reglament sobre protecció de la salut contra els riscos derivats de l'exposició a les radiacions ionitzants (BOE-A-2022-21682). Deroga el RD 783/2001 i modifica el RD 1085/2009.
- **Reial Decret 601/2019**, de 18 d'octubre, sobre justificació i optimització de l'ús de les radiacions ionitzants en exposicions mèdiques (BOE-A-2019-15604).
- **Reial Decret 1085/2009**, de 3 de juliol, pel qual s'aprova el Reglament sobre instal·lació i utilització d'aparells de raigs X amb fins de diagnòstic mèdic (BOE-A-2009-11932).
- **Reial Decret 1976/1999**, de 23 de desembre, pel qual s'estableixen els criteris de qualitat en radiodiagnòstic (BOE-A-1999-24717).
- **Directiva 2013/59/EURATOM** del Consell, sobre normes de seguretat bàsiques per a la protecció contra els perills derivats de l'exposició a radiacions ionitzants.
- **CSN — Guía de Seguridad GS 5.11** (octubre de 1990), aspectes tècnics de seguretat i protecció radiològica de les instal·lacions mèdiques de raigs X per a diagnòstic.
- **CSN — Instrucció IS-17** (30 de gener de 2008), acreditació del personal que dirigeix o opera els equips de raigs X de diagnòstic mèdic (BOE-A-2008-2987).

### 📎 Annex C — Contacte i suport

- **Autor:** Josep Montañà Piqué
- **Llicència:** GPL-3.0 (programari) / CC BY-SA 4.0 (continguts)
- **Repositori:** Carpeta local `SIMULADOR RADIODIAGNÒSTIC`
- **PRD complet:** [`docs/PRD.md`](./PRD.md)
- **Guia ràpida:** [`GUIA_RAPIDA_DOCENT.md`](./GUIA_RAPIDA_DOCENT.md)

---

## 📝 Crèdits i Llicència

**Autoria del document:** Josep Montañà Piqué
**Data:** Juny de 2026
**Versió:** 2.0.0

Tota la documentació i casos clínics d'aquest simulador es distribueixen sota llicència **Creative Commons Reconeixement-CompartirIgual 4.0 Internacional (CC BY-SA 4.0)**. Podeu copiar-lo, adaptar-lo i redistribuir-lo sempre que:

- Reconeixeu l'autoria.
- No en feu ús comercial.
- Compartiu les obres derivades amb la mateixa llicència.

El programari **ODONTO-SIM** es distribueix sota llicència **GNU General Public License v3.0 (GPL-3.0)**.

---

## 📝 Notes finals per al docent

1. **El simulador NO substitueix la pràctica amb pacients reals**, sinó que la **complementa** i la **prepara**. Els alumnes que han practicat al simulador arriben a la FCT amb una base tècnica molt més sòlida.

2. **Fomenta l'aprenentatge per error.** Anima els alumnes a equivocar-se intencionadament per veure com afecta la imatge (ex: angulació vertical extrema, no posar l'armilla de plom, ignorar contraindicacions). El feedback educatiu està dissenyat per convertir cada error en una lliçó.

3. **Utilitza el mode Examen per a l'avaluació sumativa.** El mode Tutoria és per aprendre; el mode Examen (sense ajudes, amb temps limitat) és per demostrar el que s'ha après. **Assegura't de desactivar el Mode Desenvolupador** (`VITE_DEV_MODE=false`) abans d'una avaluació oficial.

4. **Recull els JSONs sistemàticament.** Tenir l'històric de sessions de cada alumne et permetrà fer un seguiment longitudinal del seu progrés.

5. **Importa el llistat del SAGA al principi del curs.** Això et permetrà generar CSVs de notes amb el NIA real, llestos per a importar al SAGA/Esfera sense manipulació manual.

6. **Comparteix els resultats amb l'equip docent.** Els JSONs contenen evidències objectives que poden servir per a:
   - Sessions de coordinació del cicle.
   - Memòries de qualitat del centre.
   - Informes per a la inspecció educativa.
   - Acreditacions de competències en processos de mobilitat (Erasmus+).

---

*© 2026 Josep Montañà Piqué · Llicència CC BY-SA 4.0 per a aquest document.*
*Ús educatiu permès amb reconeixement de l'autoria.*
