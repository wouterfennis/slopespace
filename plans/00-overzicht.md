# Plannen na code review

Bron: code review van de hele repo (2026-11-07). Elk punt uit de review staat in precies één plan.

| Plan | Onderwerp | Prioriteit | Afhankelijk van |
|---|---|---|---|
| [01-bugs-en-validatie](01-bugs-en-validatie.md) | `crow()` NaN, foutmeldingen, extra validatie | Hoog | - |
| [02-vaste-teksten-afleiden](02-vaste-teksten-afleiden.md) | 46°, 13 mm, 600/350, kg-teksten uit berekening | Hoog | - |
| [03-repo-hygiene](03-repo-hygiene.md) | `uitvoer/` in git, datum in kader, BOM, package.json, debug-uitvoer | Midden | - |
| [04-tests-en-linting](04-tests-en-linting.md) | Regressietest, eslint, `esc()` | Midden | 03 (package.json) |
| [05-refactor-structuur](05-refactor-structuur.md) | `main()`, uitvoer.js opsplitsen, benoemde onderdelen, constanten, naamgeving | Laag | 04 (vangnet) |
| [06-plaatindeling](06-plaatindeling.md) | Onderdeel 8 nesten, nerfcontrole | Laag | 05 (benoemde onderdelen) |

## Volgorde
1. 01 en 02 parallel (raken verschillende regels; 02 raakt wel `model.js` notes, 01 `crow`/`mkDrawer`).
2. 03, daarna 04 zodat er een vangnet is.
3. 05 pas na 04: refactor zonder test is riskant.
4. 06 als laatste; vraagt een ontwerpkeuze van de gebruiker.

## Werkwijze per plan
- Eén commit (of PR) per plan, met Prettier toegepast: `npx prettier --write genereer.js src`.
- Controle na elke wijziging: `node genereer.js maten.json <tijdelijke map>` en vergelijk met de huidige `uitvoer/` (moet identiek zijn, behalve waar het plan een wijziging beoogt).
