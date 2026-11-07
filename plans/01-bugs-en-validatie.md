# Plan 01 - Bugs en validatie

## Doel
Geen stille `NaN` in tekeningen; duidelijke foutmeldingen bij onbruikbare maten.

## Taken

### 1.1 `crow()` repareren (`src/model.js:85-89`)
- Probleem: voor 70 < H < 95 is `n = 1` en wordt `(i*(H-50))/(n-1)` gelijk aan 0/0 = NaN.
  Gereproduceerd met `geleiders.lengteBoven` 305-315 (hb 75-85).
- Oplossing: `const n = Math.max(2, Math.round((H - 50) / 90) + 1);`
- Controle: voor H = 71..94 twee punten, binnen [25, H-25]. Voor H = 95 en hoger identiek aan huidig gedrag (default-uitvoer blijft gelijk).

### 1.2 Overige deling-door-nul / negatieve waarden nalopen
- `rowsAt(zm)`: bij `yi(zm) < 2*m` ontstaan negatieve posities; controleren en afvangen.
- `BFP = min(185, (BFL-200)/7)`: negatief bij kleine `boxW`; validatie toevoegen.

### 1.3 Foutmeldingen met context (`src/model.js`)
- `'u1<0'` -> melding met ladenaam, waarde en welke maat in `maten.json` te verkleinen is.
- `'fronts'` en `'voeg niet op schot'` -> idem, met de gevonden en verwachte waarden.
- Alle meldingen in het Nederlands en in dezelfde stijl als `config.js` (`maten.json: "..." ...`).

### 1.4 Extra validatie in `config.js`
- `tot`/`Hf` van beide laden moet positief zijn (nu alleen indirect via `hb < 45`).
- `compUp` en `compLow` minimaal gebruikbaar (bv. >= geleiderhoogte 45 + `LADE_HOOGTEVERLIES`).
- Onderdelen moeten op de plaat passen: controle op grootste onderdeel (`kast.W` vs `plaat.lengte`, enz.) vooraf, met nette melding in plaats van "past niet: ...".
- Alle validatiefouten tonen als `Fout: ...` zonder stacktrace in `genereer.js` (try/catch rond de require's, `process.exit(1)`).

## Acceptatie
- `lengteBoven` = 305, 310, 315 geeft geldige SVG's zonder `NaN` (`grep -l NaN uitvoer/*.svg` leeg).
- Bewust foute maten geven een leesbare melding zonder stacktrace.
- Standaard `maten.json` geeft ongewijzigde uitvoer.
