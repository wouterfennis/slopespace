# Plan 02 - Vaste teksten afleiden uit de berekening

## Doel
Het tekeningenboek mag zichzelf niet tegenspreken als `maten.json` wordt aangepast.

## Taken

### 2.1 Afschuinhoek (46°)
- Voeg in `model.js` toe: `const BEVEL = 90 - ANG;` en exporteer.
- Vervang de vaste "46°" in:
  - `src/model.js:132, 142, 152` (notes onderdelen 2, 3, 4)
  - `src/uitvoer.js:110` (montagestap 2)
  - `src/bladen/explosie-kast.js:95`
  - `src/bladen/onderdelen.js:64`
- Formaat: `fmt(BEVEL) + '°'` (nu 46,2°). Beslis of op 0,1 of hele graden wordt afgerond; zaagbladen hebben meestal 0,5° of 1° resolutie, dus één decimaal is genoeg.

### 2.2 Achterwanddikte in doorsnede
- `src/bladen/aanzichten.js` ("13 mm dik in doorsnede") -> `PHk + ' mm'`. Ook de getekende rechthoek `13 * sc2` (zelfde bestand) vervangen door `PHk`.

### 2.3 Geleiderlengte-notitie (`src/uitvoer.js`, notes[2])
- "Is 600 resp. 350 mm de grootste maat" vervangen door een tekst zonder vaste getallen, of door een afgeleide: `kast.low.D` en `zlim`-maximum van de bovenste lade (`kast.up.hb`/maximale geleider = waarde waarbij `hb = 45`).
- Voeg in `model.js` een helper `maxGeleiderLengte(z)` toe en gebruik die ook in de foutmelding van `mkDrawer`.

### 2.4 Gewicht-notitie (`src/uitvoer.js`, notes[1])
- "30 tot 40 kg" vervangen door een berekening: leeg gewicht + aangenomen inhoud (constante `AANGENOMEN_INHOUD_KG` in model, bv. 20-25 kg).
- "680 kg/m³" afleiden uit `kg18`/`kg9` of de dichtheid als constante gebruiken en `kg18 = 0.018 * DICHTHEID` laten berekenen.

### 2.5 README
- "13 mm voor 45 mm kogelgeleiders" in de tabel is de standaardwaarde van `geleiders.speling`; herformuleren als "standaard".
- Bij "Aannames" vermelden dat 46°-afschuining, achterwanddikte en gewichtsaannames afgeleid worden.

### 2.6 Rest nalopen
- `grep -nE "[0-9]{2,}\s*(mm|°|kg)" src` doornemen op nog meer vaste waarden in strings die afhankelijk zijn van de maten (bv. 8 schroeven, 160 mm greep, 3 mm voeg - die laatste zijn echte ontwerpkeuzes en mogen blijven, maar benoemen als constante).

## Acceptatie
- Wijzig `plafond.vlakDiepte` (bv. 150): alle teksten tonen de nieuwe hoek/dikte.
- Standaardmaten: alleen de hoekweergave wijzigt van 46° naar 46,2° (bewuste wijziging, vermelden in commit).
