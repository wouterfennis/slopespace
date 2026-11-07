# Plan 04 - Tests en linting

## Doel
Een vangnet vóór de refactor (plan 05) en het afvangen van regressies zoals de NaN uit plan 01.

## Afhankelijkheid
Plan 03.5 (`package.json`). Gebruik de ingebouwde `node:test`; geen extra testframework.

## Taken

### 4.1 Rooktest op standaardmaten
- `test/rook.test.js`: draai de generator in een tijdelijke map (`fs.mkdtempSync`) via `child_process`.
- Controleer: exitcode 0, 17 SVG's + 3 CSV's + HTML aanwezig, geen `NaN` of `undefined` in enige SVG/CSV/HTML.
- Controleer dat alle `<svg>` goed gevormd zijn (eenvoudig: begint met `<svg`, eindigt met `</svg>`, aantal `<text`/`</text>` gelijk).

### 4.2 Gevoeligheidstest
- Tabel met afwijkende configs (`lengteBoven` 305-350 stap 5, `hoogteOnderVak` 250-330, `plafond.vlakDiepte` 40-200): elke combinatie moet óf slagen zonder NaN, óf een nette `Fout:`-melding geven (geen stacktrace).
- Dit had de `crow()`-bug (plan 01) gevonden.

### 4.3 Snapshot van zaaglijst
- `test/snapshot/zaaglijst.csv` en `stuklijst.csv` van de standaardmaten; test vergelijkt (zonder datum). Bij bewuste wijziging: `npm run test:update`.
- Dit is het vangnet voor plan 05 en 06 (uitvoer moet identiek blijven).

### 4.4 Eenheidstests voor pure functies (na plan 05)
- `crow`, `rowsAt`, `fmt`, `area`, `pair`, `pack`: kleine, snelle tests.

### 4.5 ESLint
- `eslint` met `eslint:recommended` + `no-unused-vars`, `no-undef` (Node-omgeving).
- Eerst alleen waarschuwingen; ongebruikte imports opruimen in alle bladmodules.
- Script `npm run lint`; optioneel pre-commit via `npm run check` (format + lint + test).

### 4.6 `esc()` verbreden (`src/svg.js:5`)
- Ook `>` en `"` escapen; test met een string die `<>&"` bevat.
- Controleer dat `html` in `uitvoer.js` hetzelfde `esc` gebruikt voor tabelcellen en lijstitems.

## Acceptatie
- `npm test` slaagt op schone checkout; faalt aantoonbaar als `crow()` terug wordt gezet naar de oude versie.
- `npm run lint` zonder waarschuwingen.
