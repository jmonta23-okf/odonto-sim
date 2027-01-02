# 📘 Guia Ràpida del Taulell Docent
**ODONTO-SIM v1.0 · Simulador de Radiodiagnòstic Dental**  
**Autor:** Josep Montañà Piqué · © 2026  
**Mòdul:** 0732 · Exploració de la cavitat oral (RA4, RA5 i RA6)  
**Versió:** 2.0.0

---

## 🚀 Accés al Taulell Docent

1. Inicia el servidor de desenvolupament:
   ```bash
   npm run dev
   ```

2. Obre el navegador a:
   ```
   http://localhost:5174/teacher
   ```
   > 💡 Si el port 5174 està ocupat, Vite triarà el següent disponible (5175, 5176...). La terminal mostra el port exacte.

3. Inicia sessió amb el **PIN docent** (accés únic de professorat: no hi ha selector de rol ni permisos diferents; tothom qui hi entra té accés a tot el taulell):

   | Camp | Valor |
   |------|-------|
   | PIN | El que hagis definit a `VITE_TEACHER_PIN` (per defecte `1234`) |

   > 🔒 És un bloqueig pedagògic d'UX al navegador (client-side), no seguretat de servidor. La sessió es desa a `sessionStorage` i es tanca en tancar la pestanya.

---

## 📋 Flux de treball típic (7 passos)

### 🆕 Novetat: Flux complet amb Fase Pre-Clínica

A partir d'ara, els alumnes **NO van directament al gabinet 3D**. El flux complet és:

```
Dashboard → Fase Pre-Clínica (6 tabs) → Gabinet 3D → Debriefing → JSON
```

La **Fase Pre-Clínica** avalua els RA4, RA5.6, RA6.1 i RA6.2 abans de permetre l'accés al simulador 3D.

### 0️⃣ **Importar el llistat d'alumnes del SAGA (al principi del curs)**

- Al Taulell, ves a **"Alumnes SAGA"** (📊 al sidebar).
- Descarrega la plantilla de mostra o arrossega el CSV exportat del SAGA.
- Format esperat: `#;"ALUMNE";"DOCUMENT IDENTITAT"` (separador `;`).
- Confirma la importació. Els alumnes es guarden a IndexedDB.
- Això permetrà **vincular automàticament** les sessions amb el **NIA real** de cada alumne.

### 1️⃣ **Preparar la sessió**
- Accedeix al taulell i selecciona la **cohort activa** al sidebar (o crea'n una nova a Configuració).

### 2️⃣ **Demanar als alumnes que exportin els seus JSONs**
- Els alumnes, després de completar una missió al simulador (ruta `/debriefing`), fan clic a **"Descarregar JSON"**.
- Obtenen un fitxer amb el format: `metrics_[nom]_[data]_[hora].json`

### 3️⃣ **Importar els JSONs al taulell**
- Ves a la secció **"Importar JSONs"**.
- Arrossega els fitxers (o selecciona'ls) a l'àrea de drag&drop.
- El sistema valida l'schema v1.0.0 i registra les sessions a la cohort seleccionada.
- 💡 *També pots carregar **5 sessions de mostra** per provar el taulell sense dades reals.*

### 4️⃣ **Analitzar els resultats**
- **Escriptori:** KPIs globals (mitjanes RA4/RA5/RA6, errors freqüents, distribució de notes).
- **Alumnes:** Llista amb historial detallat de cada alumne (sessions, notes, temps).
- **Analítica:** Gràfics pedagògics amb recomanacions docents automàtiques.

### 5️⃣ **Exportar les notes al SAGA/Esfera**
- Ves a **"Exportar SAGA"**.
- Descarrega el CSV oficial amb les notes per RA (amb **NIA real** si has importat el SAGA).
- Descarrega també el **Resum Pedagògic** per a la memòria docent.
- Segueix la guia d'importació al SAGA que es mostra a la pantalla.

### 6️⃣ **Revisar patologies ocultes (opcional)**
- A la secció **"Patologies"**, pots alternar entre **oculta** i **visible** per a cada patologia.
- Les patologies ocultes només es revelen si l'alumne fa una presa de qualitat òptima.

### 7️⃣ **Ajustar pesos de qualificació (opcional)**
- A **Configuració**, pots personalitzar el pes de cada criteri sobre la nota final.
- Els pesos han de sumar **100%** perquè es puguin guardar.

---

## 🎯 Seccions del Taulell

| Secció | Funció principal |
|--------|------------------|
| 🏠 **Escriptori** | Vista general amb KPIs i accions ràpides |
| 📊 **Alumnes SAGA** | Importa el llistat oficial des del SAGA |
| 📤 **Importar JSONs** | Carrega fitxers exportats pels alumnes |
| 👥 **Sessions** | Llista amb historial individual de sessions |
| 📈 **Analítica** | Gràfics d'errors, distribució de notes i recomanacions |
| 📄 **Exportar SAGA** | Genera CSV compatible amb el Departament d'Educació |
| 🔬 **Patologies** | Gestiona les patologies ocultes dels pacients 3D |
| ⚙️ **Configuració** | Pesos de qualificació, cohorts, preferències |

---

## 📐 Configuració de pesos de qualificació

A **Configuració**, pots personalitzar el pes de cada criteri sobre la nota final:

| Criteri | Descripció | Pes per defecte |
|---------|-----------|-----------------|
| **Pre-Clínica (RA4/5.6/6.1/6.2)** | Anamnesi, tècnica, biologia, normativa | 45% |
| **Radioprotecció (RA6)** | Armilla, collar, zona segura | 20% |
| **Precisió geomètrica (RA5)** | Angulacions i centrat | 20% |
| **Qualitat d'imatge (RA5/RA6)** | Àpexs, contrast, diagnòstic | 15% |

Els pesos han de sumar **100%** perquè es puguin guardar.

---

## 🔬 Patologies ocultes

La **Llibreria de Patologies** permet "amagar" patologies als pacients 3D que els alumnes només descobriran si fan la radiografia amb qualitat diagnòstica òptima:

- 🦷 **Càries interproximals** (visibles només amb aleta de mossegada correcta)
- 🎈 **Quists radiculars** (requereixen periapical amb àpex visible)
- ⚙️ **Implants** (amb artefactes de dispersió)
- 📉 **Reabsorcions** i 💥 **Fractures**

Pots alternar entre **oculta** i **visible** amb un clic.

---

## 📤 Format del CSV per al SAGA

El CSV exportat conté aquestes columnes (format Catalunya: separador `;`, decimal `,`):

```
NIA;COGNOMS_NOM;MODUL;RA4_Anamnesi;RA5.6_Tècnica;RA6.1_Biologia;RA6.2_Normativa;RA5_Precisió;RA6_Radioprotecció;NOTA_GLOBAL;QUALIFICACIO;SESSIONS;DATA_EXPORTACIO;OBSERVACIONS
```

### Exemple de fila:
```
12345678;García López, Maria;0732 - Exploració de la cavitat oral;95,00;100,00;85,00;90,00;92,00;100,00;94,50;APTE;3;18/06/2026;Excel·lent domini de la tècnica radiològica
```

---

## 🛠️ Mode Desenvolupador (per al docent)

El simulador inclou un **Mode Desenvolupador** que permet navegar lliurement per totes les fases sense complets prerequisits. Ideal per:

- 🧪 Provar ràpidament funcionalitats específiques.
- 🎓 Demostracions en classe sense passar per la Pre-Clínica.

### Activació/desactivació

Al fitxer `.env`:
```bash
# ACTIU (desenvolupament i proves docents)
VITE_DEV_MODE=true

# INACTIU (producció / avaluació oficial amb alumnes)
VITE_DEV_MODE=false
```

Després de canviar-ho, cal **reiniciar el servidor** (`npm run dev`).

### Panell DEV

Quan el mode està actiu, apareix un petit botó **🛠️ DEV** a la cantonada inferior esquerra de totes les pantalles amb:

- Navegació directa a qualsevol fase (Dashboard, Pre-Clínica, Simulació, Debriefing, Taulell)
- Missions ràpides (Bronze #1, Plata #1, Or #1)
- Reset complet de l'estat
- Informació d'estat en temps real

> ⚠️ **Important:** Mai facis una avaluació oficial amb el mode dev actiu.

---

## 🆘 Resolució de problemes

### ❓ El taulell no carrega les dades
- Revisa la consola del navegador (F12) per veure errors.
- Les dades es guarden a **IndexedDB** (base `OdontoSimTeacherDB` v2). Si esborres la memòria cau, es perdran.

### ❓ Un JSON no es pot importar
- Verifica que l'alumne ha exportat des de la pantalla de **Debriefing** (no des del simulador).
- El fitxer ha de tenir l'estructura de l'**schema v1.0.0**.
- Revisa la llista d'errors que mostra el validador.

### ❓ El CSV no s'importa al SAGA
- Assegura't que el SAGA està configurat per llegir:
  - Separador: `;`
  - Decimal: `,`
  - Codificació: **UTF-8 amb BOM** (el nostre CSV ja l'inclou)

### ❓ El port està ocupat
- Vite tria automàticament el següent port disponible.
- Alternativa: `npm run dev:alt` (port 3001), `npm run dev:8080` (port 8080).

### ❓ Vull canviar les contrasenyes
- Les contrasenyes estan definides al fitxer `src/teacher/hooks/useTeacherStore.ts`.
- En una futura versió, es podran gestionar des de la UI.

---

## 📚 Documentació relacionada

- 📘 **Manual docent complet:** [`MANUAL_DOCENT.md`](./MANUAL_DOCENT.md)
- 📗 **PRD (especificació del producte):** [`./PRD.md`](./PRD.md)
- 📜 **Llicència programari:** [`../LICENSE`](../LICENSE) (GPL-3.0)
- 📜 **Llicència continguts:** [`../LICENSE-CONTENT.md`](../LICENSE-CONTENT.md) (CC BY-SA 4.0)

---

## 🤝 Suport i contacte

Per a dubtes, incidències o suggeriments:
- 📧 Contacte: equip docent del CFGS d'Higiene Bucodental
- 📅 Curs acadèmic: 2025-2026

---

## 📝 Crèdits i Llicència

**Autoria del document:** Josep Montañà Piqué
**Data:** Juny de 2026
**Versió:** 2.0.0

Aquest document es distribueix sota llicència **CC BY-SA 4.0**. Podeu copiar-lo, adaptar-lo i redistribuir-lo sempre que reconegueu l'autoria i compartiu les obres derivades amb la mateixa llicència.

---

*Document actualitzat el 18 de juny de 2026 · ODONTO-SIM v1.0 · © 2026 Josep Montañà Piqué*
