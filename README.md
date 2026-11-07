# Ladeblok onder knieschot – generator voor werktekeningen

Genereert uit een paar maten: isometrisch overzicht, voor- en zijaanzichten, doorsneden, explosietekeningen,
onderdelentekeningen met gaten, zaaglijst, plaatindeling, stuklijst en montagestappen.

## Gebruik

1. Installeer [Node.js](https://nodejs.org) (versie 18 of nieuwer).
2. Pas `maten.json` aan (alle maten in mm, zie hieronder).
3. Dubbelklik `genereer.cmd`, of draai in een terminal: `node genereer.js`
4. Open `uitvoer/tekeningenboek.html` in een browser. Afdrukken (A3 liggend, geen marges) geeft het hele boek.
   Losse bladen staan als `.svg` in `uitvoer/`; `zaaglijst.csv`, `plaatindeling.csv` en `stuklijst.csv` openen in Excel.

Eigen configuratiebestand of uitvoermap: `node genereer.js mijn-maten.json mijn-uitvoer`

## maten.json

| Veld | Betekenis |
|---|---|
| `inbouwruimte.breedte / hoogte / diepte` | Maten van de ruimte. Diepte is gemeten op de vloer, vanaf de voorkant. |
| `plafond.vlakDiepte` | Hoe ver het plafond vanaf de voorkant recht (horizontaal) naar achteren loopt, daarna schuin naar de vloer. |
| `indeling.hoogteOnderVak` | Hoogte van het onderste laadvak (binnenmaat). Het bovenste vak is de rest. |
| `geleiders.lengteOnder / lengteBoven` | Lengte kogelgeleiders per lade. De bovenste kan door de helling niet langer dan het script toestaat (foutmelding). |
| `geleiders.speling` | Ruimte per zijde tussen ladebak en kast (standaard 13 mm, geschikt voor 45 mm kogelgeleiders). |
| `plaat.lengte / breedte / zaagbreedte` | Plaatformaat en zaagbreedte voor de plaatindeling. |

## Aannames in het ontwerp (vast in de code)

- 2 mm speling aan elke zijkant en bovenaan/onderaan, 2 mm achter; voorpanelen liggen 18 mm voor de kast.
- Kast 18 mm multiplex; achterwand en ladebodems 9 mm; schroefverbindingen (geen frees).
- Achterwand schuin, 3 mm onder het plafond, in twee helften.
- Laden: wigvorm, zijkanten volgen de dakhelling met 10 mm speling; kogelgeleiders 45 mm hoog, onderkant gelijk met onderkant ladezijde.
- Voorpanelen opliggend met 3 mm voeg, voeg op het midden van het tussenschot; 2 greepstangen per lade, 160 mm hartafstand.
- Gewichten gerekend met multiplex 680 kg/m³ en een aangenomen inhoud van 10 tot 20 kg kleding per lade.
- Afgeleid uit de maten (dus niet vast): afschuinhoek van bodem/schot/bovenblad, dikte van de schuine achterwand en de maximale geleiderlengte.

Zie `notities.md` voor achtergrond en open punten.

## Code-indeling

`genereer.js` is alleen het startpunt; de rest staat in `src/`:

| Bestand | Inhoud |
|---|---|
| `src/config.js` | `maten.json` inlezen en controleren |
| `src/model.js` | Geometrie van kast en laden, lijst van onderdelen |
| `src/svg.js` | SVG-tekenhulp: maatlijnen, isometrie, explosies, legenda |
| `src/pagina.js` | Paginakader en bladenregister |
| `src/bladen/` | Eén bestand per soort blad (overzicht, aanzichten, doorsnede, explosies, onderdelen) |
| `src/plaatindeling.js` | Plaatindeling (nesting) en de bladen daarvan |
| `src/uitvoer.js` | CSV's, stuklijst, montagestappen en `tekeningenboek.html` |

De volgorde van de bladen volgt de volgorde van de `require`-regels in `genereer.js`.
Opmaak: `npx prettier --write genereer.js src` (instellingen in `.prettierrc.json`).
