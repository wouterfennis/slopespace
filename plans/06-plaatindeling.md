# Plan 06 - Plaatindeling

## Doel
Beter materiaalgebruik en duidelijke nerfregels. Dit raakt de uitvoer bewust (andere indeling), dus losstaand van de refactor.

## Voorwaarden
Plan 05.3 (benoemde onderdelen) en de snapshottest uit plan 04; snapshot wordt hier bewust bijgewerkt.

## Beslissingen voor de gebruiker (vooraf)
1. Moeten onderdelen standaard nerfrichting behouden (alleen draaien als expliciet toegestaan), of is draaien overal prima? Nu: alleen voorpanelen 5 en 6 en trapeziumparen zijn vast.
2. Is een iets lagere benutting acceptabel voor een eenvoudiger zaagvolgorde (guillotine-sneden)?

## Taken

### 6.1 Ladezijden (onderdeel 8) onderzoeken
- Nu: 8 wordt als bounding-rechthoek genest; 1 en 11 als paar. Reden voor het verschil staat nergens.
- Meet per ladezijde de benutting van de omhullende (`area(poly) / (L*W)`) en bereken of paarsgewijs nesten (2 stuks, 180° gedraaid) plaats scheelt in de huidige indeling.
- Als het wint (platen of aanzienlijk meer restmateriaal): `paarNesting` ook voor 8; anders een comment bij de code dat dit bewust is, met cijfers.

### 6.2 Nerfmarkering per onderdeel
- Veld `nerf: 'lengte' | 'vrij'` op `parts` (vervangt `noRot`).
- Zijwanden en voorpanelen: `lengte`; interne ladeonderdelen: `vrij`.
- Aangepaste legenda/tekst op de plaatindelingsbladen ("gedraaid" -> expliciet nerfrichting).

### 6.3 Alternatieve strategie evalueren
- Vergelijk huidige heuristiek met: sorteren op hoogte/breedte (shelf), meerdere sorteervolgorden proberen en de beste kiezen (goedkoop: 4-8 varianten).
- Neem alleen over als het aantal platen daalt of de benutting meetbaar stijgt voor de standaardmaten én voor enkele variaties van `maten.json`.

### 6.4 Zaagvolgorde
- Optioneel: sorteer plaatindelingstabel zo dat het voor een zaag logisch is (eerst lengtesneden), en voeg een tabel `zaagsnedes` toe. Alleen doen als 6.3 een guillotine-structuur oplevert.

### 6.5 Tests
- Eenheidstests voor `pair()` (geen overlap, ketting ≥ `KERF`), `pack()` (alle onderdelen geplaatst, geen overlap, binnen plaat, `noRot` gerespecteerd).
- Snapshot bijwerken en in de commit het verschil in platen/benutting noemen.

## Acceptatie
- Overlap-/grenstest slaagt voor standaard- en variatiematen.
- Aantal platen (nu 3 × 18 mm, 2 × 9 mm) niet hoger; benutting gerapporteerd.
