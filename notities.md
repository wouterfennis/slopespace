# Notities ladeblok onder knieschot

Opgesteld 2026-11-07 tijdens het ontwerpgesprek.

## Opdracht
Ladeblok voor onder een knieschot (slaapkamer, kleding). 2 laden boven elkaar, onderste mag groter.
Multiplex 18 mm (bodem 9 mm), schroefverbindingen, opliggende voorpanelen, kogelgeleiders, greepstangen.
Doel: tekeningen om vanuit te zagen en te monteren.

## Ruimte
- Inbouwruimte: breedte 1600, hoogte 700, diepte 800 mm.
- Achterkant is schuin (dakhelling): vanaf de voorkant 70 mm recht naar achteren, daarna schuin tot de vloer op 800 mm.
  Helling = atan(700 / 730) = 43,8 graden. Diepte op hoogte z (vanaf vloer): 70 + (700 - z) * 1,0429 (gemeten vanaf voorkant plafond).

## Beslissingen
- Eerste ontwerp (rechte achterkant) vervangen toen bleek dat de achterkant schuin is.
- Eén brede kast over de volle breedte (1596 mm), geen middenschot. Ladebak 1534 mm breed.
- Onderste lade: geleider 650 mm, vak 288 mm; bovenste lade: geleider 350 mm, vak 356 mm (wiglade, achterkant 45 mm hoog).
- Zijwanden trapezia (765 onder, 37 boven); bodem/tussenschot/bovenblad met 46 graden afgeschuinde achterkant.
- Achterwand: 2 schuine helften 798 x 1010 mm.

## Open punten / risico's
- Geleiders van 650 mm zijn niet overal leverbaar (vaak max 600). Bovenste geleider kan maximaal 350 mm.
- Brede laden (1534 mm) zijn zwaar: lege onderste lade ca. 23 kg. Geleiders >= 60 kg per paar kiezen.
  Alternatief: middenschot (2 vakken, 4 laden) = lichter en stijver. Niet in de generator ingebouwd.
- Profiel, wand en plint moeten bij de bouwplaats nagemeten worden voor het zagen.
- Het bovenblad is maar 56 mm diep; de kast wordt stijf door de achterwand en bevestiging aan de wand.
- Tekeningen zijn niet fysiek getest. Bouw eerst één ladebak als proef.

## Mogelijke uitbreidingen
- Middenschot en vier laden.
- Greepvormen of grepenloos.
- Exporteer DXF voor CNC/zaagservice.

## Status code (2026-11-07)
De generator is opgeschoond volgens de plannen in `plans/` (bugs en validatie, afgeleide teksten, repo-hygiëne, tests, refactor, plaatindeling). Zie `README.md` voor de huidige opzet. Open punten hierboven (leverbaarheid van geleiders, nameten, proefbouw, middenschot) zijn nog niet opgelost.
