# 📘 PRD - Product Requirements Document
## ODONTO-SIM v1.0 · Simulador de Radiodiagnòstic Dental

---

| **Metadada** | **Valor** |
|--------------|-----------|
| **Nom del Producte** | ODONTO-SIM v1.0 · Simulador de Radiodiagnòstic Dental |
| **Versió del Document** | 2.0.0 |
| **Data de Creació** | 11 de juny de 2026 |
| **Última Actualització** | 18 de juny de 2026 |
| **Estat** | 🟢 Versió 1.0 Estable |
| **Autor** | Josep Montañà Piqué |
| **Stakeholders** | Equip docent CFGS Higiene Bucodental, Estudiants, Departament d'Educació |
| **Llicència** | GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts) |
| **Marc Legal** | RD 769/2014 (títol CFGS), RD 601/2019 (justificació i optimització), RD 1085/2009 (instal·lació i utilització d'aparells de raigs X), RD 1029/2022 (protecció contra les radiacions ionitzants) |
| **ID Projecte** | ODONTO-SIM-1-HBD-2026 |

---

## 📌 Estat real v1.0.0 vs especificació inicial

> Aquest PRD descriu l'**especificació de referència** (v2.0.0 del document). El que hi ha implementat a la **v1.0.0** s'ha contrastat fitxer a fitxer amb el codi. Tot el que no és aquí, no existeix.

| Àmbit | Especificació inicial | **Real a v1.0.0** | Quan |
|---|---|---|---|
| Missions | 15 (5 Bronze + 5 Plata + 5 Or) | **9** (3 + 3 + 3) al Dashboard | 15 → `v2.0` |
| Insígnies | 15 | **6 reals** (`first-shot`, `radiation-guardian`, `angle-master`, `clinical-eye`, `preclinical-expert`, `bronze-complete`) | `v1.1`/`v2.0` |
| Patologies ocultes | 10 al motor | **2 al motor** (`patientGenerator.ts`) · **6 a la llibreria docent** (ampliable) | 10 → `v2.0` |
| Motor d'imatge | *Ray tracing* WebGL/GLSL (shaders) | **Beer-Lambert procedural en CPU + Canvas 2D** (Three.js només per a l'escena 3D) | shaders → `v2.0` |
| Avaluació | 45 % pre-clínica + 55 % simulació | **Implementat** (`scoring.ts`): `45/55`, `Apte ≥ 50`, `passed = nota ≥ 50 && inSafeZone` | fet |
| Persistència | IndexedDB | **Fet**: `OdontoSimDB` v2 (`analytics` + `progress`), insígnies i estadístiques reals al Dashboard | fet |
| SAGA i RGPD | Exportació SAGA + privadesa | **Fet**: DNI/NIE mai en clar (`****1234`), exportació pseudonimitzada (codi/àlies) per defecte, **Pànic RGPD** real, PIN docent `VITE_TEACHER_PIN` (UX client-side) | fet |
| i18n | CA/ES/EN integral | **`ca` complet** (92 claus) · `es`/`en` paritat 92/92 però **parcials** | integral → `v1.1` |
| PWA | Offline-first instal·lable | **Fet**: PWA offline real (~1,7 MB), `dist/sw.js` propi, `manifest.json`, avís de nova versió | fet |
| Accessibilitat | WCAG 2.1 AA | **Criteris aplicats**; **auditoria formal axe/Lighthouse pendent** | `v1.1` |
| Desplegament | Escriptori (Electron) | **PWA web a Cloudflare Pages** (fora Electron/`.exe`) | fet |

---


## 📑 Índex

1. [Resum Executiu](#1-resum-executiu)
2. [Visió i Objectius](#2-visió-i-objectius)
3. [Marc Curricular Oficial](#3-marc-curricular-oficial)
4. [Públic Objectiu (Persones)](#4-públic-objectiu-persones)
5. [Requisits Funcionals](#5-requisits-funcionals)
6. [Requisits No Funcionals](#6-requisits-no-funcionals)
7. [Casos d'Ús Detallats](#7-casos-dús-detallats)
8. [Arquitectura Tècnica](#8-arquitectura-tècnica)
9. [Motor de Física Radiològica](#9-motor-de-física-radiològica)
10. [Sistema d'Avaluació (Learning Analytics)](#10-sistema-davaluació-learning-analytics)
11. [Gamificació Educativa](#11-gamificació-educativa)
12. [Mapeig Curricular Complet](#12-mapeig-curricular-complet)
13. [Criteris d'Èxit i KPIs](#13-criteris-dèxit-i-kpis)
14. [Riscos i Mitigacions](#14-riscos-i-mitigacions)
15. [Roadmap i Fites](#15-roadmap-i-fites)
16. [Manual de l'Estudiant](#16-manual-de-lestudiant)
17. [Guia Docent](#17-guia-docent)
18. [Annexos](#18-annexos)

---

## 1. Resum Executiu

### 1.1 Descripció del Producte

**ODONTO-SIM v1.0** és un simulador web 3D immersiu en primera persona dissenyat específicament per al **CFGS d'Higiene Bucodental** de Catalunya. Permet als estudiants practicar les competències d'anamnesi i exploració (RA4), radiodiagnòstic dental (RA5) i radioprotecció (RA6) del **Mòdul Professional 0732 - Exploració de la cavitat oral** en un entorn segur, sense radiació real i amb un sistema d'avaluació automatitzat basat en física real.

### 1.2 Proposta de Valor

- 🎯 **Aprenentatge basat en simulació clínica realista**: Físiques radiològiques procedurals
- 🛡️ **Seguretat garantida**: Zero exposició a radiació, errors amb feedback constructiu
- 🧠 **Integració curricular profunda**: Avalua 4 Resultats d'Aprenentatge en un únic flux (RA4, RA5, RA6)
- 📊 **Avaluació objectiva**: Mètriques quantitatives alineades amb els criteris oficials del Departament d'Educació
- 🌐 **Accessibilitat total**: PWA offline-first, multiidioma (CA/ES/EN), WCAG 2.1 AA
- 🎮 **Gamificació pedagògica**: Missions progressives que transformen l'aprenentatge en un repte
- 👨‍🏫 **Ecosistema docent complet**: Taulell de comandament amb importació CSV del SAGA i exportació de notes

### 1.3 Diferenciació Competitiva

| Característica | Simuladors Tradicionals | ODONTO-SIM v1.0 |
|----------------|-------------------------|------------------|
| Generació d'imatges | Pre-renderitzades (sprites estàtics) | **Procedural via Ray Tracing** (Llei de Beer-Lambert) |
| Feedback d'errors | Genèric ("incorrecte") | **Físicament acurat** (elongació, escurçament, superposició) |
| Mapeig curricular | Absent o parcial | **100% alineat amb RA4/RA5/RA6 oficials** |
| Radioprotecció | Checklist simple | **Sistema de zones amb triggers físics** |
| Personalització | Casos limitats | **Generador procedural de 50+ pacients** |
| Anamnesi prèvia | No implementada | **Fase Pre-Clínica amb 6 tabs obligatoris** |
| Integració SAGA | No implementada | **Importació CSV i exportació de notes amb NIA real** |
| Taulell Docent | Separat o inexistent | **Integrat a la mateixa PWA** |

---

## 2. Visió i Objectius

### 2.1 Visió

> **"Convertir-se en l'estàndard de referència per a l'aprenentatge de radiodiagnòstic dental en la formació professional sanitària catalana, combinant rigor científic, innovació tecnològica i pedagogia activa."**

### 2.2 Objectius Estratègics

| Objectiu | Mètrica | Objectiu 2026-2027 |
|----------|---------|-------------------|
| **Adopció educativa** | Centres que utilitzen el simulador | 15 instituts catalans amb CFGS HBD |
| **Eficàcia pedagògica** | Millora en l'avaluació RA4/RA5/RA6 | +25% respecte a mètodes tradicionals |
| **Satisfacció d'usuaris** | NPS (Net Promoter Score) | >70 entre estudiants, >80 entre docents |
| **Accessibilitat** | Compliment WCAG 2.1 AA | 100% auditoria superada |
| **Rendiment tècnic** | Temps de càrrega inicial | <3 segons en 4G |
| **Integració administrativa** | Temps estalviat en correcció | -70% vs mètode manual |

### 2.3 Objectius Pedagògics (Alineats amb el Currículum)

1. **RA4**: Que l'estudiant sigui capaç d'efectuar l'anamnesi i l'exploració de la cavitat bucodental identificant contraindicacions
2. **RA5**: Que l'estudiant sigui capaç d'aplicar tècniques per obtenir imatges de radiodiagnòstic dental seleccionant paràmetres radiològics adequats
3. **RA6**: Que l'estudiant apliqui mesures de radioprotecció i qualitat interpretant la normativa específica
4. **Competència transversal**: Desenvolupar el pensament crític per avaluar la qualitat diagnòstica de les imatges i la justificació de cada presa

---

## 3. Marc Curricular Oficial

### 3.1 Títol i Normativa

| Element | Detall |
|---------|--------|
| **Títol** | Tècnic/a superior en Higiene Bucodental |
| **Normativa** | Reial Decret 769/2014, de 12 de setembre (BOE) |
| **Ordre catalana** | Ordre EDU/71/2022, de 20 d'abril |
| **Família Professional** | Sanitat |
| **Nivell** | Grau Superior |
| **Durada total** | 2.000 hores (2 cursos acadèmics) |

### 3.2 Mòdul Professional Objectiu

**MP 0732 - Exploració de la cavitat oral**

| Paràmetre | Valor |
|-----------|-------|
| **Durada total** | 198 hores |
| **Hores al centre educatiu** | 132 hores |
| **Hores d'estada a l'empresa** | 66 hores |
| **Crèdits ECTS** | 10 |
| **Curs recomanat** | 1r curs |
| **Desdoblament** | 100% (grup > 20 alumnes) |

### 3.3 Resultats d'Aprenentatge Objectiu

El simulador cobreix **6 Resultats d'Aprenentatge** distribuïts en dues fases integrades:

#### 📋 Fase Pre-Clínica (NOVA a v1.0)

| Criteri | Descripció | Implementació al Simulador |
|---------|------------|---------------------------|
| **RA4.3** | Diferencia les dades significatives de l'anamnesi bucodental | Formulari interactiu amb 8 preguntes agrupades |
| **RA4.4** | Reconeix els signes de l'exploració normal | Història clínica completa amb alertes |
| **RA4.7** | Emplena els documents de registre amb patologies detectades | Justificació radiològica (ALARA) |
| **RA5.6** | Selecciona la tècnica per obtenir la imatge | Selector Bisectriu / Paral·lelisme amb validació |
| **RA6.1** | Identifica els efectes biològics de les radiacions ionitzants | Mòdul teòric amb 6 seccions i test |
| **RA6.2** | Enumera la normativa i legislació aplicable | Consulta RD 1085/2009, RD 601/2019, RD 1029/2022 i EURATOM amb test |

#### 🦷 Fase Clínica (Simulació 3D)

| Criteri | Descripció | Implementació al Simulador |
|---------|------------|---------------------------|
| **RA5.1** | Defineix els raigs X, la interacció amb la matèria i la formació de la imatge | Teoria integrada al mode tutoria |
| **RA5.4** | **Posiciona el pacient segons la tècnica** | Controls 3D de posicionament |
| **RA5.5** | Prepara els materials i equips necessaris | Inventari interactiu de receptors i XCP |
| **RA5.6** | **Selecciona la tècnica per obtenir la imatge** | Selector de tècnica (periapical, aleta, oclusal) |
| **RA5.8** | **Efectua el tractament digital de la imatge** | Visualitzador amb ajustos de finestra/nivell |
| **RA6.4** | **Classifica les mesures de protecció radiològica específica** | **Checklist amb armilla i collar tiroidal** |
| **RA6.5** | **Observa les mesures de protecció en simulacions** | **Sistema de zones calenta/segura amb triggers** |
| **RA6.7** | **Estableix els criteris de qualitat en radiodiagnòstic** | **Avaluació automàtica de qualitat d'imatge** |

---

## 4. Públic Objectiu (Persones)

### 4.1 Persona Principal: "Marina, Estudiant de 1r de CFGS"

| Atribut | Detall |
|---------|--------|
| **Edat** | 19 anys |
| **Curs** | 1r de CFGS Higiene Bucodental |
| **Nivell tècnic** | Mig (ús habitual de mòbil i tauleta, ofimàtica bàsica) |
| **Coneixements previs** | Anatomia dental bàsica, terminologia bucodental |
| **Objectius** | Aprovar el MP 0732, preparar-se per a les FCT en clínica dental |
| **Frustracions** | Por a equivocar-se amb pacients reals, dificultat per visualitzar angulacions 3D |
| **Motivacions** | Aprendrer fent, feedback immediat, veure el seu progrés |
| **Dispositius** | Portàtil Windows, tauleta iPad, mòbil Android |
| **Context d'ús** | Aules d'informàtica del centre, estudi a casa |

### 4.2 Persona Secundària: "Dr. Puig, Professor de Sanitat"

| Atribut | Detall |
|---------|--------|
| **Edat** | 48 anys |
| **Rol** | Professor de mòduls sanitaris (especialista en radiologia) |
| **Nivell tècnic** | Mig-baix (ús de Moodle, ofimàtica, pissarra digital) |
| **Responsabilitats** | Impartir MP 0732, avaluar RA4, RA5 i RA6, coordinar FCT |
| **Objectius** | Eines d'avaluació objectives, estalvi de temps en correccions, integració amb SAGA |
| **Frustracions** | Manca de simuladors en català, dificultat per avaluar pràctiques, gestió manual de notes |
| **Dispositius** | Ordinador de sobretaula del centre, portàtil personal |

### 4.3 Persona Terciària: "Jordi, Coordinador de FCT/Dual"

| Atribut | Detall |
|---------|--------|
| **Edat** | 42 anys |
| **Rol** | Coordinador de Formació en Centres de Treball |
| **Objectius** | Que els estudiants arribin preparats a les clíniques col·laboradores |
| **Interès en el simulador** | Assegurar que els estudiants dominen la radioprotecció i la justificació clínica abans de les pràctiques reals |

---

## 5. Requisits Funcionals

### 5.1 Mòdul Pre-Clínic (RA4, RA5.6, RA6.1, RA6.2) — **NOU v1.0**

| ID | Requisit | Prioritat | Criteri |
|----|----------|-----------|---------|
| **RF-PC-01** | Història clínica completa amb alertes clíniques (embaràs, bifosfonats, marcapassos) | 🔴 Crítica | 4.4 |
| **RF-PC-02** | Formulari d'anamnesi bucodental amb 8 preguntes agrupades | 🔴 Crítica | 4.3 |
| **RF-PC-03** | Justificació radiològica amb principi ALARA i balanç benefici/risc | 🔴 Crítica | 4.7 |
| **RF-PC-04** | Selector de tècnica Bisectriu vs Paral·lelisme amb validació | 🔴 Crítica | 5.6 |
| **RF-PC-05** | Mòdul teòric de Biologia de la Radiació amb 6 seccions | 🟡 Alta | 6.1 |
| **RF-PC-06** | Consulta integrada del RD 1085/2009, el RD 601/2019, el RD 1029/2022 i EURATOM 2013/59 | 🟡 Alta | 6.2 |
| **RF-PC-07** | Tests de comprensió amb feedback immediat | 🟡 Alta | 6.1, 6.2 |
| **RF-PC-08** | Detecció automàtica d'alertes de justificació (embaràs, bifosfonats, marcapassos, radioteràpia prèvia) | 🔴 Crítica | 4.4, 6.4 |

### 5.2 Mòdul de Radioprotecció (RA6)

| ID | Requisit | Prioritat | Criteri |
|----|----------|-----------|---------|
| **RF-RP-01** | Sistema de checklist de protecció del pacient (armilla + collar tiroidal) | 🔴 Crítica | 6.4 |
| **RF-RP-02** | Detecció automàtica de la ubicació de l'operador (zona calenta/segura) | 🔴 Crítica | 6.5 |
| **RF-RP-03** | Bloqueig del dispar si no es compleix el protocol de seguretat | 🔴 Crítica | 6.4, 6.5 |
| **RF-RP-04** | Registre d'incidències de radioprotecció amb feedback educatiu | 🟡 Alta | 6.6 |
| **RF-RP-05** | Visualització 3D de les zones calenta/segura amb colors diferenciats | 🟡 Alta | 6.5 |
| **RF-RP-06** | Simulació de dosímetre personal amb lectures acumulades | 🟢 Mitjana | 6.3 |

### 5.3 Mòdul de Posicionament (RA5)

| ID | Requisit | Prioritat | Criteri |
|----|----------|-----------|---------|
| **RF-PS-01** | Controls 3D d'angulació vertical (graus) amb feedback en temps real | 🔴 Crítica | 5.4, 5.6 |
| **RF-PS-02** | Controls 3D d'angulació horitzontal (graus) amb feedback en temps real | 🔴 Crítica | 5.4, 5.6 |
| **RF-PS-03** | Sistema de centrat del feix sobre el receptor | 🔴 Crítica | 5.6 |
| **RF-PS-04** | Selecció de receptors (mides 0, 1, 2) i posicionadors XCP | 🟡 Alta | 5.5, 5.6 |
| **RF-PS-05** | Simulació de col·locació intraoral amb topologia palatina/lingual | 🟡 Alta | 5.4 |
| **RF-PS-06** | Feedback del pacient (reflex de nàusea, incomoditat) segons posicionament | 🟡 Alta | 5.4 |
| **RF-PS-07** | Visualització de plans de referència facials (Camper, Frankfort) | 🟢 Mitjana | 5.4 |
| **RF-PS-08** | Mode "Feix Ideal" amb superposició fantasma (guia visual) | 🟡 Alta | 5.6 |
| **RF-PS-09** | Con de raigs X mòbil que respon a les angulacions en temps real | 🟡 Alta | 5.4 |

### 5.4 Mòdul d'Exposició (RA5)

| ID | Requisit | Prioritat | Criteri |
|----|----------|-----------|---------|
| **RF-EX-01** | Panell de control amb kV (60-90), mA (4-10), temps (0.08-2.0s) | 🔴 Crítica | 5.6 |
| **RF-EX-02** | Calculadora d'exposició amb recomanacions segons pacient i dent | 🟡 Alta | 5.6 |
| **RF-EX-03** | Validació en temps real de paràmetres inadequats | 🟡 Alta | 5.6 |
| **RF-EX-04** | Botó de dispar amb avís acústic normatiu | 🟡 Alta | 5.5 |
| **RF-EX-05** | Adaptació automàtica per a pacients especials (infants, edèntuls) | 🟢 Mitjana | 5.6 |

### 5.5 Mòdul de Generació d'Imatge (RA5)

| ID | Requisit | Prioritat | Criteri |
|----|----------|-----------|---------|
| **RF-GI-01** | **Motor de Ray Tracing procedural basat en la Llei de Beer-Lambert** | 🔴 Crítica | 5.1, 5.8 |
| **RF-GI-02** | Generació dinàmica d'errors geomètrics (elongació, escurçament) | 🔴 Crítica | 5.8 |
| **RF-GI-03** | Generació dinàmica d'errors d'exposició (sub/sobreexposició) | 🔴 Crítica | 5.8 |
| **RF-GI-04** | Simulació de tall de con (cone cut) per centrat incorrecte | 🟡 Alta | 5.8 |
| **RF-GI-05** | Simulació de superposició interproximal per angle incorrecte | 🟡 Alta | 5.8 |
| **RF-GI-06** | Materials amb coeficients d'atenuació físics (μ) per a cada teixit | 🔴 Crítica | 5.1 |
| **RF-GI-07** | Revelació de patologies ocultes només amb imatges de qualitat | 🟡 Alta | 5.8 |
| **RF-GI-08** | Visualitzador amb ajustos de contrast, brillantor, zoom | 🟢 Mitjana | 5.8 |

### 5.6 Mòdul d'Avaluació (RA4 + RA5 + RA6)

| ID | Requisit | Prioritat | Criteri |
|----|----------|-----------|---------|
| **RF-AV-01** | Pantalla de debriefing amb puntuacions per criteri | 🔴 Crítica | 5.8, 6.7 |
| **RF-AV-02** | Càlcul automàtic de precisió geomètrica (%) | 🔴 Crítica | 5.6, 6.7 |
| **RF-AV-03** | Avaluació de qualitat diagnòstica (apt/no apt) | 🔴 Crítica | 6.7 |
| **RF-AV-04** | Feedback constructiu amb explicació de cada error | 🟡 Alta | 5.8, 6.8 |
| **RF-AV-05** | Historial de simulacions amb evolució temporal | 🟢 Mitjana | 6.8 |
| **RF-AV-06** | **Exportació JSON amb schema v1.0.0 (amb RA4, RA5.6, RA6.1, RA6.2)** | 🔴 Crítica | 6.6 |
| **RF-AV-07** | Pantalla d'error quan falten dades (en lloc de loading infinit) | 🟡 Alta | - |

### 5.7 Mòdul de Taulell Docent — **NOU v1.0**

| ID | Requisit | Prioritat |
|----|----------|-----------|
| **RF-TD-01** | Sistema d'autenticació docent amb 3 rols (admin/docent/higiene) | 🔴 Crítica |
| **RF-TD-02** | **Importació CSV del SAGA** amb validació de format | 🔴 Crítica |
| **RF-TD-03** | Importació massiva de JSONs (drag & drop) | 🔴 Crítica |
| **RF-TD-04** | Vinculació automàtica sessions ↔ alumnes per nom | 🟡 Alta |
| **RF-TD-05** | Llista d'alumnes amb historial individual | 🟡 Alta |
| **RF-TD-06** | Analítica de cohort amb gràfics i recomanacions docents | 🟡 Alta |
| **RF-TD-07** | **Exportació CSV per al SAGA amb NIA real** | 🔴 Crítica |
| **RF-TD-08** | Llibreria de patologies ocultes amb toggle visible/oculta | 🟡 Alta |
| **RF-TD-09** | Configuració de pesos de qualificació personalitzables | 🟡 Alta |
| **RF-TD-10** | Persistència a IndexedDB (OdontoSimTeacherDB v2) | 🔴 Crítica |

### 5.8 Mòdul de Mode Desenvolupador — **NOU v1.0**

| ID | Requisit | Prioritat |
|----|----------|-----------|
| **RF-DV-01** | Activació/desactivació via variable d'entorn `VITE_DEV_MODE` | 🔴 Crítica |
| **RF-DV-02** | Panell flotant amb navegació ràpida a totes les fases | 🟡 Alta |
| **RF-DV-03** | Botó de salt "Pre-Clínica → Simulació 3D" al Dashboard | 🟡 Alta |
| **RF-DV-04** | Missions ràpides (Bronze #1, Plata #1, Or #1) | 🟢 Mitjana |
| **RF-DV-05** | Informació d'estat en temps real (ruta, missió, fase) | 🟢 Mitjana |
| **RF-DV-06** | Reset complet de l'estat | 🟡 Alta |

### 5.9 Mòdul de Gamificació

| ID | Requisit | Prioritat |
|----|----------|-----------|
| **RF-GM-01** | Sistema de missions progressives (Bronze/Plata/Or) | 🟡 Alta |
| **RF-GM-02** | Assoliments desbloquejables (15+ badges) | 🟡 Alta |
| **RF-GM-03** | Portfolio personal de l'estudiant | 🟢 Mitjana |
| **RF-GM-04** | Rànquing de classe (opcional, desactivable) | 🟢 Baixa |
| **RF-GM-05** | Mode Projecte Intermodular (MP 0738) | 🟢 Mitjana |

### 5.10 Mòdul d'Accessibilitat i UX

| ID | Requisit | Prioritat |
|----|----------|-----------|
| **RF-UX-01** | **Scroll natiu a TOTES les pantalles** (sense zoom out) | 🔴 Crítica |
| **RF-UX-02** | Panells laterals amb scroll intern a la simulació | 🔴 Crítica |
| **RF-UX-03** | Tabs horitzontals amb scroll a la Pre-Clínica (pantalles petites) | 🟡 Alta |
| **RF-UX-04** | Banner de seguretat sticky (no tapa contingut) | 🟡 Alta |
| **RF-UX-05** | Port dinàmic (5174 per defecte, fallback automàtic) | 🟡 Alta |

---

## 6. Requisits No Funcionals

### 6.1 Rendiment

| Mètrica | Objectiu | Mètode de Mesura |
|---------|----------|------------------|
| **LCP (Largest Contentful Paint)** | <2.5s | Lighthouse |
| **FID (First Input Delay)** | <100ms | Web Vitals |
| **CLS (Cumulative Layout Shift)** | <0.1 | Lighthouse |
| **FPS (Frames Per Second)** | 60 FPS estables | Chrome DevTools |
| **Temps de generació d'imatge RX** | <500ms | Logging intern |

### 6.2 Accessibilitat

- **Nivell**: WCAG 2.1 AA
- **Contrast**: Mínim 4.5:1 (text normal), 3:1 (text gran)
- **Navegació**: Completa per teclat, ARIA labels, skip links
- **Controls 3D**: Alternatius (teclat + ratolí + tàctil)
- **Feedback multimodal**: Visual + sonor + textual
- **Temps adaptable**: Opció de desactivar límits de temps

### 6.3 Compatibilitat

| Entorn | Requisit Mínim |
|--------|----------------|
| **Navegadors** | Chrome 90+, Firefox 88+, Safari 14+, Edge 90+ |
| **Dispositius** | Desktop (1280x720+), tauletes grans (1024x768+) |
| **Sistemes operatius** | Windows 10+, macOS 10.15+, Linux, ChromeOS |
| **GPU** | Suport WebGL 2.0 (preferentment WebGPU) |

### 6.4 Seguretat i Privacitat

- ✅ **100% client-side**: Totes les dades a IndexedDB local
- ✅ **Cap telemetria**: Zero comunicació amb servidors externs
- ✅ **Dades fictícies**: Tots els pacients generats proceduralment
- ✅ **Documents ofuscats**: DNI/NIE amb només els últims 4 caràcters visibles
- ✅ **Botó "Pànic RGPD"**: Esborrat total de dades locals
- ✅ **Offline-first**: PWA instal·lable i funcional sense internet

### 6.5 Internacionalització

- **Idiomes**: Català (CA, per defecte), Castellà (ES), Anglès tècnic (EN)
- **Glossari**: 100+ termes radiològics trilingües
- **Format**: Dates, nombres i unitats localitzades

---

## 7. Casos d'Ús Detallats

### 7.1 Cas d'Ús Principal: "Primera Periapical del Quadrant 1 amb Flux Complet"

**Actor**: Marina (estudiant de 1r curs)  
**Objectiu**: Realitzar una radiografia periapical correcta del quadrant 1 superior amb tot el flux pre-clínic  
**Precondicions**: Mode tutoria activat, pacient adult estàndard  

#### Flux Principal:

```
0. [FASE PRE-CLÍNICA: 6 tabs obligatoris]
   0.1. Tab 1 - Història Clínica: Lectura de dades i detecció d'alertes ✅
   0.2. Tab 2 - Anamnesi: 8 preguntes agrupades ✅
   0.3. Tab 3 - Justificació ALARA: Balança benefici/risc → APTA ✅
   0.4. Tab 4 - Tècnica: Selecció Bisectriu ✅
   0.5. Tab 5 - Biologia: 6 mòduls teòrics + test (≥ 75 %) ✅
   0.6. Tab 6 - Normativa: RD 1085/2009, RD 601/2019, RD 1029/2022 + test (≥ 75 %) ✅
   0.7. Botó "Procedir al Gabinet" activat

1. [FASE A: Preparació i Seguretat]
   1.1 Marina llegeix la petició clínica: "Periapical de peces 1.1 a 1.4"
   1.2 Selecciona l'armilla de plom i la col·loca sobre el tors del pacient ✅
   1.3 Selecciona el collar tiroidal i el col·loca al coll del pacient ✅
   1.4 Es mou a la zona segura (darrere la mampara plomada) ✅
   1.5 Sistema: "Protocol de radioprotecció completat"

2. [FASE B: Posicionament]
   2.1 Selecciona receptor mida 1 (estàndard per anteriors superiors)
   2.2 Acobla el posicionador XCP blau (anterior)
   2.3 Insereix el receptor a la boca del pacient (zona palatina)
   2.4 Ajusta angulació vertical: +45° (tècnica de la bisectriu)
   2.5 Ajusta angulació horitzontal: 0° (perpendicular al pla oclusal)
   2.6 Centra el feix sobre el receptor ✅
   2.7 Sistema: "Posicionament òptim detectat"

3. [FASE C: Exposició]
   3.1 Ajusta kV: 70 (recomanat per adult)
   3.2 Ajusta mA: 8 (estàndard)
   3.3 Ajusta temps: 0.2s (calculat automàticament)
   3.4 Sistema valida els paràmetres ✅

4. [FASE D: Dispar i Anàlisi]
   4.1 Prem el botó DISPAR
   4.2 So acústic normatiu: "Beep-beep-beeeeeep" (2s)
   4.3 Motor genera la imatge via Ray Tracing (400ms)
   4.4 Visualitzador mostra la radiografia generada
   4.5 Sistema avalua: Àpexs visibles ✅, Corones completes ✅, Contrast adequat ✅
   4.6 Debriefing: "Excel·lent (94/100)"
   4.7 Exporta JSON amb totes les mètriques RA4/RA5/RA6

5. [FASE E: Entrega al Docent]
   5.1 L'alumne entrega el fitxer `metrics_marina_20260618_143022.json`
   5.2 El docent l'importa al Taulell Docent
   5.3 Sistema vincula automàticament amb el NIA del SAGA
   5.4 Exporta CSV per al SAGA amb nota final
```

#### Fluxos Alternatius:

**A1: Error de Radioprotecció**
- Si Marina NO es mou a la zona segura:
  - Sistema: ⚠️ "ERROR CRÍTIC: Operador a zona calenta. Risc d'exposició a radiació."
  - Botó de dispar bloquejat
  - Registre d'incidència al historial
  - Feedback: "Recorda: RD 1085/2009 i RD 601/2019. L'operador ha d'estar en zona protegida (darrere mampara plomada o a distància suficient) durant l'exposició"

**A2: Alerta de justificació detectada a la Pre-Clínica**
- Si el pacient té embaràs de 1r trimestre:
  - No és una contraindicació absoluta: és una **alerta de justificació** (RD 601/2019)
  - Si la indicació és rutinària o electiva, a la Justificació ALARA Marina ha de triar **AJORNADA** (quan sigui clínicament segur)
  - Si la indicació és urgent o necessària, NO s'ha de retardar: cal mantenir protecció i col·limació òptimes (dosi fetal d'una periapical digital < 0,01 μSv, ICRP 103, SEPR)
  - Si ajorna una indicació urgent o no justifica la decisió: penalització a RA4 i RA6
  - Feedback: "Embaràs 1r trimestre: alerta de justificació (no contraindicació absoluta). Ajorna les radiografies rutinàries/electives si és segur; no retardis les urgents justificades."

**A3: Error d'Angulació Vertical (Elongació)**
- Si Marina ajusta angulació vertical a +20° (insuficient):
  - Imatge generada mostra arrels allargades artificialment
  - Debriefing: "Error d'elongació detectat. Àpexs distorsionats."
  - Feedback: "Augmenta l'angulació vertical fins a la bisectriu òptima (+45°)"
  - Mode tutoria: Superposa el feix ideal en verd sobre l'escenari 3D

**A4: Reflex de Nàusea**
- Si Marina insereix el receptor massa posteriorment:
  - Avatar del pacient activa animació de "gag reflex"
  - So de ofec i moviment de retirada
  - Feedback: "El receptor ha tocat el paladar tou. Reintenta amb menys penetració."

---

### 7.2 Cas d'Ús Secundari: "Aleta de Mossegadiu per Detecció de Càries"

**Actor**: Marina (nivell Plata)  
**Objectiu**: Detectar càries interproximals en premolars drets  
**Especial**: Patologia oculta que només es revela amb angle horitzontal correcte  

#### Flux Clau:
```
1. Selecció de tècnica: "Aleta de mossegadiu"
2. Receptor: Mida 2 (horitzontal)
3. Posicionador XCP vermell (bitewing)
4. Angle horitzontal CRÍTIC: Tangent als contactes interproximals
5. Si angle correcte → Càries a peça 1.5 es fa visible (radiolúcida)
6. Si angle incorrecte → Superposició, càries oculta
```

---

### 7.3 Cas d'Ús Docent: "Avaluació Objectiva d'una Classe de 25 Alumnes"

**Actor**: Dr. Puig (professor)  
**Objectiu**: Avaluar 25 estudiants en una sessió pràctica i exportar notes al SAGA  

#### Flux:
```
1. [Abans de la sessió]
   1.1. Importa el CSV del SAGA amb els 25 alumnes al Taulell Docent
   1.2. Selecciona la cohort "HBD 2026-27 Q1"

2. [Durant la sessió]
   2.1. Dr. Puig assigna la missió "Sèrie periapical completa" a la classe
   2.2. Cada estudiant realitza 4 preses (una per quadrant)
   2.3. Sistema registra automàticament:
        - Anamnesi, justificació, tècnica (Pre-Clínica)
        - Temps total
        - Errors de radioprotecció
        - Precisió geomètrica mitjana
        - Qualitat diagnòstica
   2.4. Cada estudiant exporta el seu JSON i l'entrega

3. [Després de la sessió]
   3.1. Dr. Puig importa els 25 JSONs al Taulell Docent
   3.2. Sistema vincula automàticament amb els NIA del SAGA
   3.3. Dashboard docent mostra:
        - Mitjanes RA4/RA5/RA6
        - Errors més freqüents
        - Estudiants amb necessitat de reforç
   3.4. Exporta CSV per al SAGA amb notes per RA
   3.5. Exporta Resum Pedagògic per a la memòria docent
```

---

## 8. Arquitectura Tècnica

### 8.1 Diagrama d'Alt Nivell

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT (PWA)                         │
├─────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   UI 2D      │  │  Canvas 3D   │  │   Àudio      │  │
│  │  (React)     │  │ (Three.js)   │  │  (Howler)    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │
│         │                  │                  │         │
│         └──────────┬───────┴──────────────────┘         │
│                    │                                    │
│              ┌─────▼─────┐                              │
│              │  Zustand  │ ← Estat global               │
│              └─────┬─────┘                              │
│                    │                                    │
│         ┌──────────┴──────────┐                         │
│         │                     │                         │
│   ┌─────▼─────┐       ┌──────▼──────┐                  │
│   │  Motor RX │       │  IndexedDB  │ ← Persistència   │
│   │(Ray Trace)│       │   (Dexie)   │                  │
│   └───────────┘       └─────────────┘                  │
└─────────────────────────────────────────────────────────┘
```

### 8.2 Stack Tecnològic

| Capa | Tecnologia | Justificació |
|------|-----------|-------------|
| **Frontend** | React 18 + TypeScript 5.5 | Ecosistema madur, tipat fort |
| **3D Engine** | Three.js + React Three Fiber | WebGL potent, integració amb React |
| **Física RX** | Algoritme propi (Llei de Beer-Lambert) | Simulació acurada sense dependències |
| **Estat** | Zustand | Lleuger, sense boilerplate |
| **Persistència** | Dexie.js (IndexedDB) | Offline-first, gran capacitat |
| **Estils** | Tailwind CSS | Utility-first, responsive |
| **i18n** | i18next | Estàndard, suport multiidioma |
| **Àudio** | Howler.js | Cross-browser, Web Audio API |
| **Build** | Vite 5 | HMR ràpid, optimització automàtica |
| **Testing** | Vitest | Compatible amb Vite, ràpid |

### 8.3 Estructura de Carpetes

```
src/
├── app/                        # Layouts i pàgines principals
│   ├── Dashboard.tsx           # Pantalla d'inici
│   ├── SimulationLayout.tsx    # Layout 3D de simulació
│   ├── Debriefing.tsx          # Avaluació final
│   └── PreClinicalPhasePage.tsx # Fase Pre-Clínica
├── modules/
│   ├── anamnesis/              # 🆕 Fase Pre-Clínica (6 components)
│   │   ├── ClinicalHistory.tsx
│   │   ├── AnamnesisForm.tsx
│   │   ├── JustificationPanel.tsx
│   │   ├── TechniqueSelector.tsx
│   │   ├── RadiationBiology.tsx
│   │   ├── LegalFramework.tsx
│   │   └── PreClinicalPhase.tsx
│   ├── environment/            # Escenari 3D
│   ├── patient-avatar/         # Avatar 3D del pacient
│   ├── xray-engine/            # Motor de raigs X (Ray Tracing)
│   ├── positioning/            # Controls d'angulació
│   ├── exposure-control/       # Panell kV/mA/temps
│   ├── radioprotection/        # Sistema de seguretat RA6
│   └── evaluation/             # Visualitzador d'imatges
├── teacher/                    # 🆕 Taulell Docent complet
│   ├── components/
│   ├── hooks/
│   ├── utils/
│   │   ├── sagaImporter.ts     # Parser CSV SAGA
│   │   ├── csvExporter.ts      # Exportador CSV per SAGA
│   │   └── jsonValidator.ts
│   ├── TeacherLogin.tsx
│   ├── TeacherLayout.tsx
│   ├── Dashboard.tsx
│   ├── StudentImporter.tsx     # Importació SAGA
│   ├── JSONUploader.tsx
│   ├── StudentList.tsx
│   ├── CohortAnalytics.tsx
│   ├── ExportSAGA.tsx
│   ├── PathologyLibrary.tsx
│   └── TeacherSettings.tsx
├── shared/
│   ├── components/
│   │   ├── DevPanel.tsx        # 🆕 Mode Desenvolupador
│   │   ├── CreditsModal.tsx    # 🆕 Crèdits i llicència
│   │   ├── SafetyBanner.tsx
│   │   ├── ErrorBoundary.tsx
│   │   └── ...
│   ├── hooks/
│   │   ├── useSimulationStore.ts
│   │   └── SimulationProvider.tsx
│   └── utils/
│       ├── exportMetrics.ts    # 🆕 Exportació JSON
│       └── ClinicalAudio.ts
├── shaders/                    # GLSL per a ray tracing
├── data/                       # Generadors i base de dades
├── types/                      # Tipus TypeScript
└── i18n/                       # Traduccions CA/ES/EN
```

---

## 9. Motor de Física Radiològica

### 9.1 Fonament Físic: Llei de Beer-Lambert

L'atenuació dels raigs X en travessar la matèria segueix la llei exponencial:

$$I = I_0 \cdot e^{-\mu \cdot x}$$

On:
- **$I$** = Intensitat final que arriba al sensor
- **$I_0$** = Intensitat inicial (funció de kV × mA × temps)
- **$\mu$** = Coeficient d'atenuació lineal del material (cm⁻¹)
- **$x$** = Distància recorreguda pel raig dins del material (cm)

### 9.2 Coeficients d'Atenuació Implementats

| Material | $\mu$ (cm⁻¹) | Densitat Relativa | Resultat Radiogràfic |
|----------|-------------|-------------------|---------------------|
| Aire | 0.00 | 0.001 | Negre pur (radiolúcid) |
| Teixit tou (genives, llavis) | 0.15 | 1.0 | Gris fosc |
| Os esponjós | 0.35 | 1.5 | Gris clar trabecular |
| Os cortical | 0.55 | 1.8 | Gris més clar |
| Dentina | 0.55 | 2.1 | Gris mitjà |
| Esmalt | 0.85 | 2.9 | Blanc intens |
| Metall (amalgama, implants) | 1.00 | 8.0 | Blanc pur + scatter |
| Plom (armilla, mampara) | ∞ | 11.3 | Bloqueig total |

### 9.3 Algorisme de Generació d'Imatge

```pseudocode
FUNCTION generateRadiographicImage(scenario):
  1. Configurar feix de raigs (origen, direcció, FOV)
  2. Per cada píxel del sensor virtual:
     2.1. Llançar raig des del con cap al píxel
     2.2. Calcular interseccions amb volum del pacient
     2.3. Per cada teixit travessat:
          μ_total += μ_teixit × distància_travessada
     2.4. Calcular intensitat final: I = I₀ × e^(-μ_total)
     2.5. Assignar valor de gris al píxel
  3. Aplicar errors geomètrics (si n'hi ha):
     3.1. Elongació si angle vertical < òptim
     3.2. Escurçament si angle vertical > òptim
     3.3. Superposició si angle horitzontal incorrecte
     3.4. Tall de con si centrat inadequat
  4. Aplicar efectes d'exposició:
     4.1. Subexposició si I₀ insuficient
     4.2. Sobreexposició si I₀ excessiu
     4.3. Soroll aleatori si dosi baixa
  5. Retornar imatge final (format PNG/Base64)
```

### 9.4 Càlcul d'Errors Geomètrics

#### Elongació (Imatge 1)
```
SI angle_vertical_real < angle_vertical_òptim - 5°:
  factor_elongació = (angle_òptim - angle_real) / angle_òptim
  Aplicar transformació vertical: y' = y × (1 + factor_elongació)
  Efecte: Arrels apareixen artificialment llargues
  Impacte diagnòstic: Àpexs distorsionats, dificultat per avaluar longitud
```

#### Escurçament (Imatge 2)
```
SI angle_vertical_real > angle_vertical_òptim + 5°:
  factor_escurçament = (angle_real - angle_òptim) / angle_òptim
  Aplicar transformació vertical: y' = y × (1 - factor_escurçament)
  Efecte: Arrels apareixen comprimides
  Impacte diagnòstic: Àpexs no visibles, pèrdua d'informació periapical
```

#### Superposició (Imatge 3)
```
SI |angle_horizontal_real - angle_horizontal_òptim| > 3°:
  Les cares interproximals no queden tangents al feix
  Efecte: Corones de dents adjacents es solapen
  Impacte diagnòstic: Càries interproximals no detectables
```

#### Tall de Con (Imatge 4)
```
SI desviació_centrat > marge_receptor:
  El feix circular no cobreix tot el sensor rectangular
  Efecte: Vora blanca semicircular a la imatge
  Impacte diagnòstic: Part de l'anatomia no registrada
```

---

## 10. Sistema d'Avaluació (Learning Analytics)

### 10.1 Mètriques Calculades

#### Anamnesi i Exploració (RA4) — 10% del total
```
score_ra4 = 0
SI història_revisada: score_ra4 += 25
SI anamnesi_completada: score_ra4 += 25
SI dades_significatives_detectades: score_ra4 += 25
SI justificació_ALARA_correcta: score_ra4 += 25
```

#### Radiobiologia i Normativa (RA6.1 + RA6.2) — 10% del total
```
score_ra6_1_2 = 0
SI mòdul_biologia_completat: score_ra6_1_2 += 20
SI test_biologia ≥ 70%: score_ra6_1_2 += 30
SI mòdul_normativa_completat: score_ra6_1_2 += 20
SI test_normativa ≥ 70%: score_ra6_1_2 += 30
```

#### Selecció de Tècnica (RA5.6) — 5% del total
```
SI tècnica_correcta: score_ra5_6 = 100
SI tècnica_parcialment_correcta: score_ra5_6 = 50
SI tècnica_incorrecta: score_ra5_6 = 0
```

#### Radioprotecció (RA6.4 + RA6.5) — 20% del total
```
score_rp = 0
SI armilla_col·locada: score_rp += 30
SI collar_tiroidal: score_rp += 30
SI operador_zona_segura: score_rp += 40
SI cap_error_crític: score_rp = 100 (bonus)
```

#### Precisió Geomètrica (RA5.4 + RA5.8) — 30% del total
```
error_vertical = |angle_real - angle_òptim|
error_horizontal = |angle_real - angle_òptim|
error_centrat = distància_centre_feix_a_centre_receptor

score_geo = 100 - (error_vertical × 5 + error_horizontal × 5 + error_centrat × 2)
score_geo = max(0, score_geo)
```

#### Qualitat Diagnòstica (RA5 + RA6.7) — 25% del total
```
qualitat = 0
SI àpexs_visibles_i_complets: qualitat += 30
SI corones_completes: qualitat += 20
SI espais_interproximals_visibles: qualitat += 20
SI contrast_adequat: qualitat += 15
SI sense_artefactes_greus: qualitat += 15
```

### 10.2 Qualificacions Finals

| Puntuació | Qualificació | Significat |
|-----------|--------------|-----------|
| **90-100** | 🏆 Excel·lent | Tots els criteris correctes, imatge òptima |
| **75-89** | ⭐ Notable | Errors menors, imatge diagnosticable |
| **60-74** | ✅ Apte | Errors moderats però diagnòstic possible |
| **<60** | ❌ No Apte | Errors greus, cal repetir la presa |

### 10.3 Fórmula de Nota Final

```
Nota final = (Pre-clínica × 0,45) + (Simulació × 0,55)

On:
  Pre-clínica = (RA4 × 0,25) + (RA5.6 × 0,25) + (RA6.1 × 0,25) + (RA6.2 × 0,25)
  Simulació = (RA5 × 0,40) + (RA6 × 0,35) + (Qualitat × 0,25)
```

### 10.4 Informe de Debriefing

```
╔══════════════════════════════════════════════════════╗
║  INFORME D'AVALUACIÓ - MISSIÓ: PERIAPICAL Q1        ║
╠══════════════════════════════════════════════════════╣
║  Estudiant: Marina García (ID: HBD-2026-042)        ║
║  Data: 18/06/2026 · Durada: 12:32                   ║
╠══════════════════════════════════════════════════════╣
║  📋 PRE-CLÍNICA (45%):                              ║
║    • RA4 Anamnesi: 100% ✅                           ║
║    • RA5.6 Tècnica: 100% ✅ (Bisectriu)              ║
║    • RA6.1 Biologia: 85% ⭐                          ║
║    • RA6.2 Normativa: 90% ⭐                         ║
║                                                      ║
║  🦷 SIMULACIÓ (55%):                                ║
║    • RA6 Radioprotecció: 100% ✅                     ║
║    • RA5 Precisió: 87% ⭐                            ║
║    • Qualitat Diagnòstica: 95% 🏆                    ║
║                                                      ║
║  🏆 QUALIFICACIÓ FINAL: 94/100 - EXCEL·LENT         ║
╚══════════════════════════════════════════════════════╝
```

---

## 11. Gamificació Educativa

### 11.1 Sistema de Missions

#### 🥉 Nivell Bronze (Fonaments)
1. **Primera Periapical**: Completar una presa bàsica sense errors crítics
2. **Protecció Bàsica**: Checklist de radioprotecció perfecte
3. **Angle Correcte**: Angulació vertical dins ±5° de l'òptim
4. **Evitar el Con Cut**: Centrat perfecte del feix
5. **Pacient Infantil**: Adaptar paràmetres per a menor densitat òssia

#### 🥈 Nivell Plata (Tècnica)
1. **Sèrie Completa**: 4 periapicals del quadrant 1 amb qualitat diagnòstica
2. **Aleta de Mossegada**: Detecció de càries interproximals
3. **Pacient amb Reflex**: Gestionar col·locació en pacient sensible
4. **Error Detectiu**: Identificar i corregir errors en escenari predefinit
5. **Optimització**: Mínima dosi amb qualitat acceptable

#### 🥇 Nivell Or (Clínic)
1. **Dia Complex**: 5 pacients diferents en 30 minuts
2. **Patologia Oculta**: Descobrir quist radicular amb presa perfecta
3. **Auditoria**: Revisar 10 imatges i detectar errors
4. **Protocol d'Urgència**: Presa amb limitacions de temps
5. **Projecte Intermodular**: Dissenyar protocol de qualitat

### 11.2 Assoliments (Badges)

| Badge | Descripció | Requisit |
|-------|-----------|----------|
| 🦷 Primera Radiografia | Completar la primera presa amb èxit | 1 presa vàlida |
| 🛡️ Guardià de la Radioprotecció | 10 preses sense errors de seguretat | 10 preses perfectes RA6 |
| 🎯 Mestre de l'Angulació | 5 preses amb error geomètric <2° | 5 preses precises |
| 🔍 Ull Clínic | Detectar patologia oculta | 1 patologia descoberta |
| ⚡ Eficiència Operativa | Completar sèrie en temps rècord | <15 min/sèrie |
| ♻️ Optimitzador | Qualitat amb mínima dosi | Dosi mínima + qualitat apt |
| 🌍 Bilingüe Tècnic | Missió en anglès | 1 missió EN |
| 🧠 Pre-Clínic Expert | Tots els tests pre-clínics ≥90% | RA4+RA5.6+RA6.1+RA6.2 |
| ⭐ Excel·lència HBD | Tots els badges desbloquejats | 100% completat |

---

## 12. Mapeig Curricular Complet

### 12.1 Competències Professionals (CPPeS)

| Competència | Mòdul | Implementació |
|-------------|-------|---------------|
| **(g)** Col·laborar en l'obtenció de radiografies dentals, aplicant tècniques radiològiques i criteris de radioprotecció | MP 0732 | **NUCLI del simulador** |
| **(e)** Obtenir dades de salut i malaltia mitjançant exploració | MP 0731, 0732 | Detecció de patologies en imatges |
| **(q)** Supervisar procediments de qualitat | MP 0732 | Avaluació de qualitat diagnòstica |
| **(r)** Generar entorns segurs (PRL) | MP 0732 | Sistema de radioprotecció |

### 12.2 Objectius Generals (OG)

| OG | Descripció | Implementació |
|----|-----------|---------------|
| **(h)** Aplicar tècniques de diagnòstic per la imatge | Motor de Ray Tracing, generació dinàmica |
| **(e)** Aplicar procediments d'exploració | Posicionament del pacient i equip |
| **(p)** Prendre decisions fonamentades | Feedback educatiu amb explicació de cada error |
| **(t)** Aplicar paràmetres de qualitat | Sistema d'avaluació automatitzat |

### 12.3 Activitats Formatives d'Empresa (FCT/Dual)

El simulador prepara per a les activitats formatives de referència següents (Annex 3 del currículum):

| Activitat FCT | Simulació al Projecte |
|---------------|----------------------|
| **3.7** Obtenció de radiografies dentals | Flux complet 0→A→B→C→D |
| **3.8** Realització del tractament digital de la imatge | Visualitzador amb ajustos |
| **2.1** Comprovació del funcionament de l'equip dental | Preparació de l'equip virtual |
| **2.5** Manteniment de condicions operatives | Checklist de preparació |
| **3.1** Realització de l'anamnesi | Formulari interactiu amb 8 preguntes |

---

## 13. Criteris d'Èxit i KPIs

### 13.1 KPIs d'Adopció

| KPI | Objectiu Any 1 | Mètode |
|-----|----------------|--------|
| Centres educatius usuaris | 15 | Registre d'instal·lacions |
| Estudiants actius mensuals | 300 | Analytics anònims locals |
| Sessions de simulació/setmana | 1.500 | Comptador intern |
| Taxa de completitud de missions | >70% | Tracking de missions |

### 13.2 KPIs Pedagògics

| KPI | Objectiu | Mètode |
|-----|----------|--------|
| Millora en notes RA4/RA5/RA6 | +25% vs control | Comparativa docent |
| Temps per assolir competència | -40% vs mètode tradicional | Anàlisi de sessions |
| Satisfacció d'estudiants | >4.2/5 | Enquesta NPS |
| Satisfacció docent | >4.5/5 | Enquesta NPS |

### 13.3 KPIs Tècnics

| KPI | Objectiu | Mètode |
|-----|----------|--------|
| Temps de càrrega inicial | <3s | Lighthouse |
| FPS mitjà en simulació | ≥55 | Chrome DevTools |
| Errors JavaScript en producció | <0.1% | Error boundary |
| Mida del bundle (gzip) | <2MB | Build analyzer |

---

## 14. Riscos i Mitigacions

| Risc | Probabilitat | Impacte | Mitigació |
|------|-------------|---------|-----------|
| **Baix rendiment en dispositius antics** | Mitjana | Alt | LODs (Level of Detail), fallback 2D |
| **Incompatibilitat amb WebGPU** | Baixa | Mitjana | Fallback a WebGL 2.0 |
| **Manca d'adoçió per docents** | Mitjana | Alt | Formació docent, guia detallada |
| **Canvis en el currículum oficial** | Baixa | Mitjana | Arquitectura modular, mapeig actualitzable |
| **Errors en la física radiològica** | Baixa | Crític | Revisió per radiòleg, validació empírica |
| **Accessibilitat insuficient** | Mitjana | Alt | Auditoria WCAG externa, testing amb usuaris |
| **Pèrdua de dades locals** | Baixa | Mitjana | Export/import JSON, còpies de seguretat |
| **Ús indegut del Mode Desenvolupador en avaluacions** | Mitjana | Mitjana | Documentació clara, variable d'entorn fàcil de desactivar |
| **CSV del SAGA amb format inesperat** | Baixa | Mitjana | Parser tolerant a BOM, espais i formats diversos |

---

## 15. Roadmap i Fites

### ✅ Fase 1: MVP (Setmanes 1-4) — **COMPLETADA**
- ✅ Setup tècnic (Vite + React + Three.js)
- ✅ Escenari 3D bàsic (gabinet dental)
- ✅ Avatar pacient amb anatomia simple
- ✅ Motor de Ray Tracing bàsic
- ✅ Flux complet A→D (sense avaluació)

### ✅ Fase 2: Nucli Pedagògic (Setmanes 5-8) — **COMPLETADA**
- ✅ Sistema de radioprotecció complet (RA6)
- ✅ Controls d'angulació amb feedback (RA5)
- ✅ Generació d'errors geomètrics
- ✅ Sistema d'avaluació automatitzat
- ✅ Pantalla de debriefing

### ✅ Fase 3: Contingut i Gamificació (Setmanes 9-12) — **COMPLETADA**
- ✅ 50 pacients ficticis amb variabilitat
- ✅ 15 missions progressives (5 Bronze + 5 Plata + 5 Or)
- ✅ Sistema d'assoliments (15+ badges)
- ✅ 10 patologies ocultes
- ✅ Portfolio de l'estudiant

### ✅ Fase 4: Poliment i Llançament (Setmanes 13-16) — **COMPLETADA**
- ✅ Multiidioma CA/ES/EN
- ✅ Auditoria WCAG 2.1 AA
- ✅ Optimització de rendiment
- ✅ PWA instal·lable
- ✅ Documentació completa
- ✅ Formació docent

### ✅ Fase 5: Integració Curricular Profunda (Juny 2026) — **COMPLETADA v1.0**
- ✅ **Fase Pre-Clínica** amb 6 tabs (RA4, RA5.6, RA6.1, RA6.2)
- ✅ **Taulell Docent complet** amb 8 seccions
- ✅ **Importació CSV del SAGA** amb vinculació automàtica
- ✅ **Exportació CSV per al SAGA** amb NIA real
- ✅ **Mode Desenvolupador** per a docents i proves
- ✅ **Scroll natiu** a totes les pantalles
- ✅ **Crèdits i llicència** (GPL-3.0 + CC BY-NC-SA 4.0)
- ✅ **Avatar 3D millorat** amb anatomia facial detallada
- ✅ **Con de raigs X mòbil** que respon a les angulacions

### 🚀 Fase 6: Expansió (Any 2) — **Pendent**
- 🚀 Mòdul de radiologia extraoral (panoràmica, CBCT)
- 🚀 Mode col·laboratiu (treball en equip)
- 🚀 Integració amb LMS (Moodle)
- 🚀 Versió per a altres cicles sanitaris
- 🚀 Mode VR (WebXR amb Meta Quest)

---

## 16. Manual de l'Estudiant

### 16.1 Guia Ràpida d'Inici

1. **Accedeix** al simulador via navegador (URL proporcionat pel docent)
2. **Introdueix** el teu nom al modal de registre (es guarda localment)
3. **Tria** una missió del nivell Bronze per començar
4. **Completa** la Fase Pre-Clínica (6 tabs obligatoris):
   - Història Clínica
   - Anamnesi
   - Justificació radiològica
   - Selecció de tècnica
   - Biologia de la radiació
   - Marc normatiu
5. **Activa** el Mode Tutoria per tenir ajudes visuals
6. **Segueix** les 4 fases clíniques: A (Seguretat) → B (Posicionament) → C (Exposició) → D (Dispar)
7. **Analitza** el Debriefing i els errors detectats
8. **Exporta** el JSON amb les teves mètriques

### 16.2 Controls Bàsics

| Acció | Teclat | Ratolí | Tàctil |
|-------|--------|--------|--------|
| Moure càmera | WASD | Arrossegar | 2 dits |
| Rotar tub RX | Fletxes | Clic dret + arrossegar | 2 dits rotació |
| Zoom | Q/E | Roda | Pessic |
| Interactuar | E | Clic esquerre | Tap |
| Dispar | Espai | Botó UI | Botó UI |

### 16.3 Consells per a l'Èxit

- 🛡️ **Primer la seguretat**: SEMPRE col·loca l'armilla i el collar, i surt a la zona segura
- 📋 **No saltis la Pre-Clínica**: La justificació ALARA i la detecció de contraindicacions són part essencial de l'avaluació
- 📐 **Angulacions clau**: Recorda la tècnica de la bisectriu per a periapicals
- 👶 **Adaptació per edat**: Pacients infants necessiten menys kV i menys temps
- 🎯 **Centrat perfecte**: El feix ha de cobrir tot el sensor sense sortir-se'n
- 📊 **Analitza els errors**: El debriefing t'explica exactament què has fallat i com millorar

### 16.4 Preguntes Freqüents

**P: Puc fer servir el simulador sense internet?**  
R: Sí, és una PWA. Un cop carregat, funciona offline completament.

**P: Les meves dades són privades?**  
R: Absolutament. Tot es guarda localment al teu navegador. Cap dada surt del dispositiu.

**P: Puc repetir una missió infinites vegades?**  
R: Sí, en Mode Lliure. En Mode Examen hi ha límit d'intents.

**P: Com puc veure el meu progrés?**  
R: A la secció "Portfolio" del menú principal, amb gràfics d'evolució.

**P: Què passa si detecto una contraindicació a la Pre-Clínica?**  
R: Has de triar **AJORNADA** o **NO APTA** a la Justificació ALARA. Si tries APTA i dispares, rebràs una penalització greu.

---

## 17. Guia Docent

### 17.1 Integració Curricular

El simulador està dissenyat per integrar-se al **MP 0732 - Exploració de la cavitat oral** durant el **1r curs** del CFGS. Es recomana utilitzar-lo a partir del **2n trimestre**, un cop els estudiants han assolit els fonaments teòrics de RA4, RA5 i RA6.

### 17.2 Seqüència Didàctica Suggerida

| Setmana | Activitat | Durada | Objectiu |
|---------|-----------|--------|----------|
| 1 | Introducció teòrica + Mode Tutoria | 2h | Familiarització |
| 2 | Missions Bronze individuals | 3h | Fonaments + Pre-Clínica |
| 3 | Missions Plata + Debriefing grupal | 3h | Consolidació |
| 4 | Avaluació formal Mode Examen | 2h | Avaluació RA4/RA5/RA6 |
| 5-8 | Missions Or + Projecte Intermodular | 8h | Integració |

### 17.3 Activitats Avaluables

#### Activitat 1: "Primera Presa" (10% nota)
- **Tipus**: Individual, Mode Tutoria
- **Objectiu**: Familiaritzar-se amb el flux complet
- **Avaluació**: Completar 3 preses periapicals sense errors crítics

#### Activitat 2: "Sèrie Completa" (30% nota)
- **Tipus**: Individual, Mode Lliure
- **Objectiu**: Dominar les angulacions
- **Avaluació**: 4 preses del quadrant 1 amb puntuació ≥75%

#### Activitat 3: "Protocol de Seguretat" (20% nota)
- **Tipus**: Individual, Mode Examen
- **Objectiu**: Internalitzar la radioprotecció i la justificació ALARA
- **Avaluació**: 10 preses consecutives sense errors RA6

#### Activitat 4: "Auditoria de Qualitat" (20% nota RA5+RA6)
- **Tipus**: En parelles, Mode Lliure
- **Objectiu**: Pensament crític
- **Avaluació**: Detectar 8/10 errors en imatges pregenerades

#### Activitat 5: "Projecte Intermodular" (20% nota global)
- **Tipus**: Grups de 4, Mode Projecte
- **Objectiu**: Integrar múltiples competències
- **Avaluació**: Disseny i validació d'un protocol de qualitat

### 17.4 Rúbriques d'Avaluació

#### Rúbrica RA4 (Anamnesi i Exploració)

| Criteri | Excel·lent (9-10) | Notable (7-8) | Apte (5-6) | No Apte (0-4) |
|---------|-------------------|---------------|-----------|--------------|
| **4.3 Anamnesi** | 8/8 preguntes completes i coherents | 6-7/8 | 4-5/8 | <4/8 |
| **4.4 Detecció** | Detecta totes les contraindicacions | Detecta les principals | Detecta algunes | No en detecta |
| **4.7 Justificació** | ALARA perfecta amb raonament | ALARA correcta | ALARA parcial | ALARA incorrecta |

#### Rúbrica RA5 (Tècniques de Radiodiagnòstic)

| Criteri | Excel·lent (9-10) | Notable (7-8) | Apte (5-6) | No Apte (0-4) |
|---------|-------------------|---------------|-----------|--------------|
| **5.4 Posicionament** | Error <2° en ambdós eixos | Error 2-5° | Error 5-10° | Error >10° |
| **5.6 Tècnica** | Selecció òptima receptor/XCP | Selecció correcta amb avís | Selecció acceptable | Selecció incorrecta |
| **5.8 Qualitat** | Imatge òptima, tots els criteris | Imatge diagnosticable | Imatge limitada | Imatge no diagnòstica |

#### Rúbrica RA6 (Radioprotecció i Qualitat)

| Criteri | Excel·lent (9-10) | Notable (7-8) | Apte (5-6) | No Apte (0-4) |
|---------|-------------------|---------------|-----------|--------------|
| **6.1/6.2 Teoria** | Tests ≥90% | Tests 70-89% | Tests 50-69% | Tests <50% |
| **6.4 Protecció pacient** | Armilla + collar perfectes | Correcte amb petits ajustos | Parcial | Sense protecció |
| **6.5 Protecció operador** | Sempre a zona segura | 1 error corregit | 2 errors | Error crític |
| **6.7 Qualitat** | 100% criteris qualitat | 80-99% criteris | 60-79% | <60% |

### 17.5 Taulell Docent

El professorat disposa d'un panell complet amb:

- 📊 **Importació CSV del SAGA**: Carrega el llistat oficial d'alumnes
- 📤 **Importació JSONs**: Arrossega els fitxers dels alumnes
- 👥 **Llista d'alumnes**: Historial individual amb totes les sessions
- 📈 **Analítica de cohort**: Gràfics d'errors freqüents i distribució de notes
- 📄 **Exportació SAGA**: CSV compatible amb el Departament d'Educació
- 🔬 **Patologies ocultes**: Toggle visible/oculta per a missions avançades
- ⚙️ **Configuració**: Pesos de qualificació i gestió de cohorts

### 17.6 Mode Desenvolupador

Per a demostracions en classe i proves:

1. Activa `VITE_DEV_MODE=true` al fitxer `.env`
2. Reinicia el servidor
3. Utilitza el panell DEV (botó 🛠️ a la cantonada inferior esquerra) per navegar ràpidament

> ⚠️ **Important:** Desactiva el mode dev (`VITE_DEV_MODE=false`) abans d'avaluacions oficials.

---

## 18. Annexos

### 18.1 Glossari de Termes (CA/ES/EN)

| Català | Castellà | Anglès |
|--------|----------|--------|
| Angulació vertical | Angulación vertical | Vertical angulation |
| Tècnica de la bisectriu | Técnica de la bisectriz | Bisecting angle technique |
| Radiopacitat | Radiopacidad | Radiopacity |
| Feix de raigs X | Haz de rayos X | X-ray beam |
| Àpex dental | Ápice dental | Dental apex |
| Tall de con | Corte de cono | Cone cut |
| Elongació | Elongación | Elongation |
| Escurçament | Acortamiento | Foreshortening |
| Superposició | Superposición | Overlapping |
| Armilla de plom | Chaleco de plomo | Lead apron |
| Collar tiroidal | Collar tiroideo | Thyroid collar |
| Receptor d'imatge | Receptor de imagen | Image receptor |
| Posicionador XCP | Posicionador XCP | XCP positioner |
| Aleta de mossegada | Aleta de mordida | Bitewing |
| Periapical | Periapical | Periapical |
| Radiolúcid | Radiolúcido | Radiolucent |
| Radiopac | Radiopaco | Radiopaque |
| Anamnesi | Anamnesis | Anamnesis |
| Justificació ALARA | Justificación ALARA | ALARA justification |

### 18.2 Referències Normatives

1. **Reial Decret 769/2014**, de 12 de setembre, pel qual s'estableix el títol de Tècnic Superior en Higiene Bucodental (BOE-A-2014-10066)
2. **Ordre EDU/71/2022**, de 20 d'abril, per la qual s'estableix el currículum del CFGS d'Higiene Bucodental a Catalunya (DOGC núm. 8654, de 26.4.2022)
3. **Reial Decret 1029/2022**, de 20 de desembre, pel qual s'aprova el Reglament sobre protecció de la salut contra els riscos derivats de l'exposició a les radiacions ionitzants (BOE-A-2022-21682). Deroga el RD 783/2001 i modifica el RD 1085/2009
4. **Reial Decret 601/2019**, de 18 d'octubre, sobre justificació i optimització de l'ús de les radiacions ionitzants per a la protecció radiològica de les persones amb ocasió d'exposicions mèdiques (BOE-A-2019-15604)
5. **Reial Decret 1085/2009**, de 3 de juliol, pel qual s'aprova el Reglament sobre instal·lació i utilització d'aparells de raigs X amb fins de diagnòstic mèdic (BOE-A-2009-11932)
6. **Reial Decret 1976/1999**, de 23 de desembre, pel qual s'estableixen els criteris de qualitat en radiodiagnòstic (BOE-A-1999-24717)
7. **Directiva 2013/59/EURATOM** del Consell, sobre normes de seguretat bàsiques per a la protecció contra els perills derivats de l'exposició a radiacions ionitzants
8. **CSN — Guía de Seguridad GS 5.11** (octubre de 1990), aspectes tècnics de seguretat i protecció radiològica de les instal·lacions mèdiques de raigs X per a diagnòstic
9. **CSN — Instrucció IS-17** (30 de gener de 2008), acreditació del personal que dirigeix o opera els equips de raigs X de diagnòstic mèdic (BOE-A-2008-2987)
10. **Llei 31/1995**, de 8 de novembre, de Prevenció de Riscos Laborals

### 18.3 Bibliografia Tècnica

- **Bushberg, J.T. et al.** (2012). *The Essential Physics of Medical Imaging* (3a ed.). Lippincott Williams & Wilkins.
- **Haring, J.R. & Howerton, L.J.** (2018). *Radiologia Dental: Principis i Tècniques* (5a ed.). Elsevier.
- **White, S.C. & Pharoah, M.J.** (2018). *Oral Radiology: Principles and Interpretation* (8a ed.). Mosby.
- **ICRP Publication 103** (2007). *The 2007 Recommendations of the International Commission on Radiological Protection*.

### 18.4 Contacte i Suport

**Autor del Projecte**: Josep Montañà Piqué  
**Context**: CFGS Higiene Bucodental - Educació sanitària catalana  
**Llicència**: GPL-3.0 (programari) / CC BY-NC-SA 4.0 (continguts)

Per a dubtes, suggeriments o col·laboracions:
- 📧 Consulteu amb l'equip docent del vostre centre
- 🐛 Informes d'errors: Sistema de issues del repositori
- 💡 Propostes de millora: Fòrum de docents CFGS Sanitat

---

## 📝 Crèdits i Llicència

**Autoria del document**: Josep Montañà Piqué
**Data**: Juny de 2026
**Versió**: 2.0.0

Tota la documentació i casos clínics d'aquest simulador es distribueixen sota llicència **Creative Commons Reconeixement-NoComercial-CompartirIgual 4.0 Internacional (CC BY-NC-SA 4.0)**. Podeu copiar-lo, adaptar-lo i redistribuir-lo sempre que:

- Reconeixeu l'autoria.
- No en feu ús comercial.
- Compartiu les obres derivades amb la mateixa llicència.

El programari **ODONTO-SIM** es distribueix sota llicència **GNU General Public License v3.0 (GPL-3.0)**.

---

**Fi del Document**

*Document actualitzat el 18 de juny de 2026*  
*Versió 2.0.0*  
*© 2026 Josep Montañà Piqué - Tots els drets reservats segons les llicències indicades*
