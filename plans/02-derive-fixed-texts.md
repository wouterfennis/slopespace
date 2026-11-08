# Plan 02 - Derive fixed texts from the calculation

## Goal
The drawing book must not contradict itself when `maten.json` is changed.

## Tasks

### 2.1 Bevel angle (46°)
- Add to `model.js`: `const BEVEL = 90 - ANG;` and export it.
- Replace the fixed "46°" in:
  - `src/model.js:132, 142, 152` (notes of parts 2, 3, 4)
  - `src/uitvoer.js:110` (assembly step 2)
  - `src/bladen/explosie-kast.js:95`
  - `src/bladen/onderdelen.js:64`
- Format: `fmt(BEVEL) + '°'` (now 46,2°). Decide whether to round to 0.1 or whole degrees; saw blades usually have 0.5° or 1° resolution, so one decimal is enough.

### 2.2 Back panel thickness in the section
- `src/bladen/aanzichten.js` ("13 mm dik in doorsnede") -> `PHk + ' mm'`. Also replace the drawn rectangle `13 * sc2` (same file) by `PHk`.

### 2.3 Slide length note (`src/uitvoer.js`, notes[2])
- Replace "Is 600 resp. 350 mm de grootste maat" with a text without fixed numbers, or with a derived value: `kast.low.D` and the `zlim` maximum of the upper drawer (`kast.up.hb`/maximum slide = value at which `hb = 45`).
- Add a helper `maxGeleiderLengte(z)` to `model.js` and use it in the error message of `mkDrawer` too.

### 2.4 Weight note (`src/uitvoer.js`, notes[1])
- Replace "30 tot 40 kg" with a calculation: empty weight + assumed contents (constant `AANGENOMEN_INHOUD_KG` in the model, e.g. 20-25 kg).
- Derive "680 kg/m³" from `kg18`/`kg9`, or use the density as a constant and let `kg18 = 0.018 * DICHTHEID` be calculated.

### 2.5 README
- "13 mm voor 45 mm kogelgeleiders" in the table is the default value of `geleiders.speling`; rephrase as "default".
- Under "assumptions" mention that the 46° bevel, back panel thickness and weight assumptions are derived.

### 2.6 Check the rest
- Go through `grep -nE "[0-9]{2,}\s*(mm|°|kg)" src` for more fixed values in strings that depend on the dimensions (e.g. 8 screws, 160 mm handle, 3 mm gap - the latter are real design choices and may stay, but name them as constants).

## Acceptance
- Change `plafond.vlakDiepte` (e.g. 150): all texts show the new angle/thickness.
- Default dimensions: only the angle display changes from 46° to 46,2° (deliberate change, mention in the commit).
