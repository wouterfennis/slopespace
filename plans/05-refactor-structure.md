# Plan 05 - Refactor the structure

## Goal
Code that is testable and safe to change, without functional change in the output.

## Precondition
Plan 04 done: the snapshot and smoke tests must pass identically before and after every step.

## Tasks (in this order, each a separate commit)

### 5.1 No side effects on `require`
- `config.js`: export `laadConfig(bestand)` and `valideer(config)`; no `process.argv`, no `mkdirSync`.
- `genereer.js`: reads arguments, calls `main({ cfgFile, outDir })`, creates the output directory, catches errors (`Fout: ...`, exit code 1).
- Consequence: `model.js` and the sheets get the config as a parameter or via a single `createModel(config)`.
- Risk: the sheet modules register themselves via `addPage` on `require`. Replace by an explicit register: every sheet module exports `(ctx) => [page...]` and `genereer.js` determines the order (adjust the README sentence about `require` order).

### 5.2 Split `uitvoer.js`
| New file | Contents |
|---|---|
| `src/uitvoer/csv.js` | `csv()` and writing of cut list/sheet layout/parts list |
| `src/uitvoer/gewicht.js` | weight calculation |
| `src/uitvoer/stuklijst.js` | hardware/screw counts (`hw`) |
| `src/uitvoer/montage.js` | `steps` and `notes` |
| `src/uitvoer/html.js` | template and CSS |
| `src/uitvoer/index.js` | orchestration |

### 5.3 Named parts instead of numbers
- In `model.js`: `parts` gets a key (`zijwand`, `bovenblad`, `bodem`, `tussenschot`, `voorpaneelOnder`, ...) and the number is derived from the order.
- `onderdeel('zijwand')` instead of `onderdeel(1)`; replace `n === 1 || n === 11` in `plaatindeling.js`, `A(8)` in the output, `pdef` branches and legends (`[1,2,3,4,7]`) and `nums` objects in `explosie-laden.js`.
- Flag `paarNesting: { i, j }` on the part itself instead of a hardcoded number in `items()`.
- Output must stay identical (numbers do not change).

### 5.4 Name and centralise constants (`src/constanten.js`)
- `GELEIDER_HOOGTE = 45`, `SCHROEF_STEEK = 150`, `LADE_SPELING_ONDER = 10`, `LADE_SPELING_BOVEN = 21` (`LADE_HOOGTEVERLIES` as sum), `DICHTHEID`, `GREEP_HART = 160`, `VOEG = 3`, `ACHTERWAND_SPELING = 3`, `KAST_SPELING = 2`.
- Where sensible allow them as an optional field in `maten.json` (with default); extend the README table.

### 5.5 Naming
- One language and one style: Dutch names with camelCase for variables, `UPPERCASE` for constants. Rename `SLOW`/`SUP`/`GCLR`/`SWd`/`SHt`/`KERF` (e.g. `GELEIDER_ONDER`, `GELEIDER_BOVEN`, `GELEIDER_SPELING`, `PLAAT_LENGTE`, `PLAAT_BREEDTE`, `ZAAGBREEDTE`).
- Update the abbreviations overview at the top of `model.js` or make it unnecessary.
- Change `kast.W/H/inW/boxW/clr` only if that can be done in one go, with search-and-replace and a full test.

### 5.6 Update the README
- Adjust the code layout table and the explanation of sheet order to the new structure.

## Acceptance
- Snapshot and smoke tests pass after every step without a snapshot update.
- `genereer.js` shows no debug output; modules can be `require`d separately without writing files (testable).
