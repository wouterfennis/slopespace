# Ladeblok onder knieschot – generator voor werktekeningen

Genereert uit een paar maten: isometrisch overzicht, voor- en zijaanzichten, doorsneden, explosietekeningen,
onderdelentekeningen met gaten, zaaglijst, plaatindeling, stuklijst en montagestappen.

## Gebruik

1. Installeer [Node.js](https://nodejs.org) (versie 18 of nieuwer). Voor het opmaken van de code (optioneel): `npm install`.
2. Pas `maten.json` aan (alle maten in mm, zie hieronder).
3. Dubbelklik `genereer.cmd`, of draai in een terminal: `npm run genereer` (of `node genereer.js maten.json uitvoer`)
4. Open `uitvoer/tekeningenboek.html` in een browser. Afdrukken (A3 liggend, geen marges) geeft het hele boek.
   Losse bladen staan als `.svg` in `uitvoer/`; `zaaglijst.csv`, `plaatindeling.csv`, `zaagsneden.csv` en `stuklijst.csv` openen in Excel.

`uitvoer/` wordt gegenereerd en staat niet in git. Een kant-en-klaar voorbeeld met de standaardmaten staat in `voorbeeld/` (opnieuw maken met `npm run voorbeeld`).

Eigen configuratiebestand of uitvoermap: `node genereer.js mijn-maten.json mijn-uitvoer`. Met `--verbose` toont het script ook de berekende ladematen en de benutting per plaat.

## maten.json

| Veld | Betekenis |
|---|---|
| `inbouwruimte.breedte / hoogte / diepte` | Maten van de ruimte. Diepte is gemeten op de vloer, vanaf de voorkant. |
| `plafond.vlakDiepte` | Hoe ver het plafond vanaf de voorkant recht (horizontaal) naar achteren loopt, daarna schuin naar de vloer. |
| `indeling.hoogteOnderVak` | Hoogte van het onderste laadvak (binnenmaat). Het bovenste vak is de rest. |
| `geleiders.lengteOnder / lengteBoven` | Lengte kogelgeleiders per lade. De bovenste kan door de helling niet langer dan het script toestaat (foutmelding). |
| `geleiders.speling` | Ruimte per zijde tussen ladebak en kast (standaard 13 mm, geschikt voor 45 mm kogelgeleiders). |
| `project.datum` | Optioneel, `JJJJ-MM-DD`. Datum in het bladkader; zonder dit veld de datum van vandaag. |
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

`genereer.js` is het startpunt (argumenten lezen, alles aan elkaar knopen, fouten tonen); de rest staat in `src/`.
Geen enkele module schrijft iets of leest argumenten bij het inladen: alles is een functie van de invoermaten.

| Bestand | Inhoud |
|---|---|
| `src/config.js` | `laadConfig` (inlezen en controleren van `maten.json`) en `maakCfg` (afgeleide invoer) |
| `src/constanten.js` | Vaste ontwerpkeuzes: plaatdikte, spelingen, geleiderhoogte, schroefsteek, dichtheid, ... |
| `src/model.js` | `maakModel(cfg)`: geometrie van kast en laden en de lijst van onderdelen |
| `src/util.js` | `fmt` en `area` |
| `src/svg.js` | SVG-tekenhulp: maatlijnen, isometrie, explosies, legenda |
| `src/pagina.js` | Paginakader en bladenregister (`maakRegister`) |
| `src/bladen/` | Eén bestand per soort blad; elk exporteert `function ({ cfg, model, addPage })` |
| `src/nesting.js` | Plaatindeling zonder tekenwerk: stukken, paren, plaatsen, zaagsneden |
| `src/plaatindeling.js` | De bladen met de plaatindeling |
| `src/uitvoer/` | `csv.js`, `gewicht.js`, `stuklijst.js`, `montage.js` (stappen en aandachtspunten), `html.js`, `index.js` |

Onderdelen worden aangeroepen met een sleutel (`onderdeel('zijwand')`); het nummer op de tekeningen volgt de volgorde in `model.js` (`nr('zijwand')`).
De volgorde van de bladen is het rijtje `bladen` in `genereer.js`, daarna de plaatindeling.

## Plaatindeling en nerf

- De indeling is guillotine: elke snede loopt door tot de rand van het deelstuk, dus alles is met een tafelzaag te zagen. `zaagsneden.csv` geeft per plaat de sneden in uitvoerbare volgorde (grote sneden eerst).
- Nerf loopt langs de lengte van de plaat. Onderdelen mogen alleen gedraaid worden als ze vrije nerf hebben (`nerf` in `model.js`: achterwand, ladebodems, latten en de voor- en achterpanelen binnen in de lade). De kolom Nerf in de zaaglijst laat dat zien.
- De indeling probeert vier plaatsingsvolgordes en kiest die met de minste platen.

## Controles

Opmaak: `npm run format` (instellingen in `.prettierrc.json`). Tests: `npm test` (eenheids-, rook-, gevoeligheids- en snapshottests), lint: `npm run lint`, alles samen: `npm run check`.
Is een wijziging in de zaaglijst of plaatindeling bewust, werk dan de snapshots bij met `npm run test:update`.
