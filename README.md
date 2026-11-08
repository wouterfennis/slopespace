# Ladeblok knieschot

[![CI](https://github.com/wouterfennis/ladeblok-knieschot/actions/workflows/ci.yml/badge.svg)](https://github.com/wouterfennis/ladeblok-knieschot/actions/workflows/ci.yml)
[![Licentie: MIT](https://img.shields.io/badge/licentie-MIT-blue.svg)](LICENSE)

Een generator voor werktekeningen van een ladeblok met twee laden onder een knieschot (schuine kapconstructie),
gemaakt van multiplex en kogelgeleiders. Je geeft een paar maten op in `maten.json` en krijgt een compleet
tekeningenboek om vanuit te zagen en te monteren. Alles wordt berekend uit je maten, dus ook voor een andere
inbouwruimte kloppen de schuine maten, de zaaglijst en de plaatindeling.

Geen afhankelijkheden om te draaien: alleen [Node.js](https://nodejs.org) (versie 22 of nieuwer).

## Wat je krijgt

| Uitvoer | Inhoud |
| --- | --- |
| `tekeningenboek.html` | Het hele boek in één bestand, afdrukbaar op A3 liggend: zaag- en stuklijst, montagestappen, alle tekeningen |
| `*.svg` (17 bladen) | Isometrisch overzicht, voor- en zijaanzicht, doorsneden, explosietekeningen, onderdelen met gaten en maatvoering, plaatindelingen |
| `zaaglijst.csv` | Alle onderdelen met maten, aantal, materiaal en nerf |
| `plaatindeling.csv` | Positie van elk onderdeel op elke plaat |
| `zaagsneden.csv` | Zaagsneden per plaat in uitvoerbare volgorde |
| `stuklijst.csv` | Platen, geleiders, schroeven en overig beslag |

Een kant-en-klaar voorbeeld met de standaardmaten staat in [voorbeeld/](voorbeeld/); open
[voorbeeld/tekeningenboek.html](voorbeeld/tekeningenboek.html) in een browser.

## Voorbeeld

Uit de standaardmaten (inbouwruimte 1600 × 700 × 800 mm):

![Isometrisch overzicht van het ladeblok](voorbeeld/01-overzicht.svg)

![Explosietekening van de kast](voorbeeld/04-explosietekening-kast.svg)

![Plaatindeling van de eerste plaat 18 mm](voorbeeld/13-plaatindeling-1-5-18-mm.svg)

De andere bladen (aanzichten, doorsneden, de zestien onderdelen met gaten en maatvoering, montagestappen) staan in [voorbeeld/](voorbeeld/).

## Snel starten

```bash
git clone https://github.com/wouterfennis/ladeblok-knieschot.git
cd ladeblok-knieschot
node genereer.js
```

Open daarna `uitvoer/tekeningenboek.html`. Op Windows kan ook dubbelklikken op `genereer.cmd`.

Eigen maten of een andere uitvoermap: `node genereer.js mijn-maten.json mijn-uitvoer`.
Met `--verbose` toont het script ook de berekende ladematen en de benutting per plaat.

Bij onbruikbare maten stopt het script met een duidelijke melding, bijvoorbeeld:

```text
Fout: maten.json: "geleiders.lengteBoven" (360 mm) is te lang voor de bovenste lade; door de dakhelling is maximaal 350 mm mogelijk
```

## Als website (Docker)

Een kleine webserver ([site/server.js](site/server.js)) zet de generator achter een formulier: maten invullen,
tekeningenboek openen, losse SVG's en CSV's downloaden. Resultaten worden een uur bewaard.

```bash
docker compose up --build        # daarna http://localhost:3000
# of zonder compose:
docker build -t ladeblok . && docker run -p 3000:3000 ladeblok
# Podman (--format docker behoudt de gezondheidscontrole):
podman build --format docker -t ladeblok . && podman run -p 3000:3000 ladeblok
# of zonder container:
npm run site
```

De poort stel je in met de omgevingsvariabele `PORT`. Er is een gezondheidscontrole op `/gezond`. Zet de site
achter een reverse proxy (bijvoorbeeld Caddy of nginx) voor HTTPS als je hem publiek bereikbaar maakt.

## maten.json

Alle maten in mm.

| Veld | Betekenis |
| --- | --- |
| `inbouwruimte.breedte / hoogte / diepte` | Maten van de ruimte. Diepte is gemeten op de vloer, vanaf de voorkant. |
| `plafond.vlakDiepte` | Hoe ver het plafond vanaf de voorkant recht (horizontaal) naar achteren loopt, daarna schuin naar de vloer. |
| `indeling.hoogteOnderVak` | Hoogte van het onderste laadvak (binnenmaat). Het bovenste vak is de rest. |
| `geleiders.lengteOnder / lengteBoven` | Lengte van de kogelgeleiders per lade. De bovenste kan door de helling niet langer dan het script toestaat (foutmelding). |
| `geleiders.speling` | Ruimte per zijde tussen ladebak en kast (standaard 13 mm, geschikt voor 45 mm kogelgeleiders). |
| `plaat.lengte / breedte / zaagbreedte` | Plaatformaat en zaagbreedte voor de plaatindeling. |
| `project.datum` | Optioneel, `JJJJ-MM-DD`. Datum in het bladkader; zonder dit veld de datum van vandaag. |

## Het ontwerp en de beperkingen

> **Let op:** de tekeningen zijn niet fysiek getest. Bouw eerst één ladebak als proef, meet de inbouwruimte
> (profiel, wand en plint) na vóór je zaagt, en controleer het draagvermogen van de geleiders. Gebruik op eigen
> risico; zie de [licentie](LICENSE).

Vaste aannames in de code (zie [src/constanten.js](src/constanten.js)):

- 2 mm speling aan elke zijkant en 2 mm in de hoogte; voorpanelen liggen 18 mm voor de kast.
- Kast van 18 mm multiplex; achterwand en ladebodems van 9 mm; schroefverbindingen, geen frees.
- Achterwand schuin, 3 mm onder het plafond, in twee helften.
- Laden in wigvorm: de zijkanten volgen de dakhelling met 10 mm speling; kogelgeleiders van 45 mm hoog.
- Voorpanelen opliggend met 3 mm voeg, voeg op het midden van het tussenschot; twee greepstangen per lade, 160 mm hartafstand.
- Gewichten gerekend met multiplex van 680 kg/m³ en 10 tot 20 kg kleding per lade.

Afgeleid uit je maten (dus niet vast): de afschuinhoek van bodem, schot en bovenblad, de dikte van de schuine
achterwand en de maximale geleiderlengte.

Bekende beperkingen:

- Eén brede kast over de volle breedte, geen middenschot. Brede laden zijn zwaar: kies geleiders van minimaal 60 kg per paar.
- Geleiders van 650 mm zijn niet overal leverbaar.
- Alleen deze constructie (twee laden boven elkaar, schuin plafond aan de achterkant).

Achtergrond, beslissingen en open punten staan in [notities.md](notities.md).

## Plaatindeling en nerf

- De indeling is guillotine: elke snede loopt door tot de rand van het deelstuk, dus alles is met een tafelzaag te zagen. `zaagsneden.csv` geeft per plaat de sneden in uitvoerbare volgorde (grote sneden eerst).
- Nerf loopt langs de lengte van de plaat. Onderdelen mogen alleen gedraaid worden als ze vrije nerf hebben (`nerf` in `src/model.js`: achterwand, ladebodems, latten en de voor- en achterpanelen binnen in de lade). De kolom Nerf in de zaaglijst laat dat zien.
- De indeling probeert vier plaatsingsvolgordes en kiest die met de minste platen.

## Ontwikkelen

```bash
npm install
npm run check        # opmaak, lint en tests
npm test             # alleen de tests
npm run format       # Prettier
npm run voorbeeld    # voorbeeld/ opnieuw maken
npm run test:update  # snapshots bijwerken na een bewuste wijziging
```

`genereer.js` is het startpunt (argumenten lezen, alles aan elkaar knopen, fouten tonen); de rest staat in `src/`.
Geen enkele module schrijft iets of leest argumenten bij het inladen: alles is een functie van de invoermaten.

| Bestand | Inhoud |
| --- | --- |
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
| `test/` | Eenheids-, rook-, gevoeligheids- en snapshottests (`node:test`) |

Onderdelen worden aangeroepen met een sleutel (`onderdeel('zijwand')`); het nummer op de tekeningen volgt de volgorde in `src/model.js` (`nr('zijwand')`).
De volgorde van de bladen is het rijtje `bladen` in `genereer.js`, daarna de plaatindeling.

## Bijdragen

Issues en pull requests zijn welkom. Lees eerst [CONTRIBUTING.md](CONTRIBUTING.md). De plannen waarmee de
code is opgeschoond staan in [plans/](plans/) (afgerond).

Ideeën voor uitbreidingen: middenschot met vier laden, andere greepvormen of grepenloos, DXF-export voor CNC of
een zaagservice.

## Licentie

[MIT](LICENSE)
