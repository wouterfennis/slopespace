# Plan 05 - Refactor van de structuur

## Doel
Code die testbaar en veilig te wijzigen is, zonder functionele wijziging in de uitvoer.

## Voorwaarde
Plan 04 klaar: snapshot- en rooktest moeten vóór en na elke stap identiek slagen.

## Taken (in deze volgorde, elk een aparte commit)

### 5.1 Geen bijwerkingen bij `require`
- `config.js`: exporteer `laadConfig(bestand)` en `valideer(config)`; geen `process.argv`, geen `mkdirSync`.
- `genereer.js`: leest argumenten, roept `main({ cfgFile, outDir })` aan, maakt uitvoermap, vangt fouten (`Fout: ...`, exitcode 1).
- Gevolg: `model.js` en bladen krijgen de config als parameter of via één `createModel(config)`.
- Risico: de bladmodules registreren zich via `addPage` bij `require`. Vervang door expliciet register: elke bladmodule exporteert `(ctx) => [pagina...]` en `genereer.js` bepaalt de volgorde (README-zin over `require`-volgorde aanpassen).

### 5.2 `uitvoer.js` opsplitsen
| Nieuw bestand | Inhoud |
|---|---|
| `src/uitvoer/csv.js` | `csv()` en schrijven van zaaglijst/plaatindeling/stuklijst |
| `src/uitvoer/gewicht.js` | gewichtsberekening |
| `src/uitvoer/stuklijst.js` | beslag/schroeventellingen (`hw`) |
| `src/uitvoer/montage.js` | `steps` en `notes` |
| `src/uitvoer/html.js` | template en CSS |
| `src/uitvoer/index.js` | orkestratie |

### 5.3 Benoemde onderdelen i.p.v. nummers
- In `model.js`: `parts` krijgt een sleutel (`zijwand`, `bovenblad`, `bodem`, `tussenschot`, `voorpaneelOnder`, ...) en het nummer wordt afgeleid uit de volgorde.
- `onderdeel('zijwand')` i.p.v. `onderdeel(1)`; vervang `n === 1 || n === 11` in `plaatindeling.js`, `A(8)` in uitvoer, `pdef`-takken en legenda's (`[1,2,3,4,7]`) en `nums`-objecten in `explosie-laden.js`.
- Vlag `paarNesting: { i, j }` op het onderdeel zelf in plaats van hardcoded nummer in `items()`.
- Output moet identiek blijven (nummers veranderen niet).

### 5.4 Constanten benoemen en centraliseren (`src/constanten.js`)
- `GELEIDER_HOOGTE = 45`, `SCHROEF_STEEK = 150`, `LADE_SPELING_ONDER = 10`, `LADE_SPELING_BOVEN = 21` (`LADE_HOOGTEVERLIES` als som), `DICHTHEID`, `GREEP_HART = 160`, `VOEG = 3`, `ACHTERWAND_SPELING = 3`, `KAST_SPELING = 2`.
- Waar zinvol als optioneel veld in `maten.json` toelaten (met default); README-tabel uitbreiden.

### 5.5 Naamgeving
- Eén taal en één stijl: Nederlandse namen met camelCase voor variabelen, `HOOFDLETTERS` voor constanten. Hernoem `SLOW`/`SUP`/`GCLR`/`SWd`/`SHt`/`KERF` (bv. `GELEIDER_ONDER`, `GELEIDER_BOVEN`, `GELEIDER_SPELING`, `PLAAT_LENGTE`, `PLAAT_BREEDTE`, `ZAAGBREEDTE`).
- Het afkortingenoverzicht bovenin `model.js` bijwerken of overbodig maken.
- Wijzig `kast.W/H/inW/boxW/clr` alleen als dat in één keer, met zoeken-en-vervangen en volledige test, kan.

### 5.6 README bijwerken
- Code-indeling-tabel en uitleg over bladvolgorde aanpassen aan de nieuwe structuur.

## Acceptatie
- Snapshot- en rooktest slagen na elke stap zonder snapshot-update.
- `genereer.js` toont geen debug-output; modules zijn los te `require`n zonder bestanden te schrijven (testbaar).
