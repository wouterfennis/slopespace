# Plan 03 - Repo-hygiëne

## Doel
Rustige git-geschiedenis, leesbare broncode, en een duidelijke console-uitvoer.

## Taken

### 3.1 Datum in bladkader (`src/pagina.js:21`)
- Probleem: `new Date()` zorgt voor wijzigingen in alle SVG's elke dag.
- Keuze (vraag gebruiker): (a) datum behouden en `uitvoer/` niet meer tracken, of (b) datum vervangen door optioneel veld `project.datum` in `maten.json`.
- Aanbevolen: (a) + optie (b) als override.

### 3.2 `uitvoer/` uit git
- `.gitignore`: `uitvoer/` toevoegen.
- `git rm -r --cached uitvoer` (22 bestanden). Besluit eerst of een voorbeeld-uitvoer in de repo moet blijven (dan `voorbeeld/` met vaste datum).
- README bijwerken: uitvoer wordt gegenereerd, niet meegeleverd.

### 3.3 BOM-tekens in broncode
- `src/config.js:6` (regex) en `src/uitvoer.js` (`csv()`): onzichtbaar teken vervangen door `﻿`.
- Controle: `grep -nP "\xEF\xBB\xBF" -r src` geeft niets.

### 3.4 Debug-uitvoer (`src/uitvoer.js`, onderaan)
- Vervang de `console.log`-dump door een korte samenvatting: aantal bladen, platen, uitvoermap, pad naar `tekeningenboek.html`.
- Optioneel `--verbose` voor de oude dump.

### 3.5 `package.json`
- Toevoegen: `name`, `private: true`, `engines.node >= 18`, scripts `genereer`, `format`, `lint`, `test`; devDependencies `prettier` (en later `eslint`, zie plan 04).
- `.gitignore` bevat al `node_modules/`; commit `package-lock.json`.
- README: gebruik via `npm run genereer` naast `genereer.cmd`.

### 3.6 `genereer.cmd`
- Foutmelding noemt alleen `maten.json` en Node; eventueel de eigenlijke foutmelding van Node niet onderdrukken (wordt nu al getoond). Geen wijziging nodig tenzij 1.4 `process.exit(1)` gebruikt - dan testen dat de `errorlevel`-tak werkt.

## Acceptatie
- Twee runs op verschillende dagen geven geen git-diff in tracked bestanden.
- `git status` schoon na `genereer.cmd`.
- Console toont maximaal enkele regels.
