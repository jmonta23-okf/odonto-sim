# Models 3D CC0 (opcionals)

Aquesta carpeta és per als `.glb` **CC0 1.0** del mobiliari del gabinet. Si hi
són, `src/modules/environment/modelSlots.tsx` els detecta en temps d'execució
(`HEAD` al fitxer) i substitueix el mobiliari procedural (`RoundedBox` + PBR)
sense tocar codi. Si no hi són, l'app funciona igual amb el procedural.

## Fitxers esperats

| Fitxer | Peça | Mida màx. | Convenció |
|---|---|---|---|
| `dental-chair.glb` | Butaca amb llum operatòria | < 300 KB | `+Z` frontal, seient a `y = 0,61 m`, base a `y = 0` |
| `mobile-xray.glb` | Unitat mòbil de raigs X amb armilles | < 300 KB | base a `y = 0`, columna en `x = 1,05, z = −0,80` |
| `supply-shelf.glb` | Prestatgeria de material | < 300 KB | base a `y = 0`, `+Z` cap a la sala |

## Com pujar-los

1. Copia els `.glb` dins `public/models/` amb aquests noms exactes.
2. `npm run build` — el service worker propi (`odontoSimServiceWorker`) recorre
   `dist/` sencer, o sigui que els `.glb` **queden precachejats** a `dist/sw.js`
   i la PWA continua sent 100 % offline.
3. Comprova a `git status` que els `.glb` entren al commit (no són a `.gitignore`).

Si l'orientació no encaixa, ajusta `position`/`rotation`/`scale` al `ModelSlot`
corresponent de `src/modules/environment/DentalOffice.tsx` (o el punt de muntatge
de l'equip de raigs X).

## Llicència

Només models **CC0 1.0 Universal** (domini públic). Qualsevol fitxer que no sigui
CC0 s'ha de documentar a `NOTICE.md` amb autoria i llicència.
