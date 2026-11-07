# Bijdragen

Fijn dat je mee wilt denken. Dit project is klein; een issue of pull request is altijd welkom.

## Voor je begint

- Zoek of er al een [issue](https://github.com/wouterfennis/ladeblok-knieschot/issues) over is. Bij een grotere wijziging (bijvoorbeeld een ander ontwerp, zoals een middenschot met vier laden) eerst een issue openen om de richting af te stemmen.
- Er is geen build-stap. Je hebt [Node.js](https://nodejs.org) 22 of nieuwer nodig.

## Aan de slag

```
npm install
npm run check      # opmaak, lint en tests
npm run voorbeeld  # genereert voorbeeld/ met de standaardmaten
```

## Wat we vragen

- **Houd `npm run check` groen.** Dat draait ook in CI (Node 22 en 24).
- **Opmaak:** `npm run format` (Prettier). Foutmeldingen en teksten voor gebruikers zijn in het Nederlands.
- **Tests bij gedrag:** nieuwe logica krijgt een test in `test/`. Een bugfix krijgt een test die zonder de fix faalt.
- **Snapshots:** verandert de zaaglijst, plaatindeling of stuklijst bewust, draai dan `npm run test:update` en leg in de pull request uit wat er verandert en waarom.
- **Voorbeeld:** verandert de uitvoer voor de standaardmaten, draai dan `npm run voorbeeld` en neem `voorbeeld/` mee in dezelfde commit.
- **Maten uit `maten.json` horen niet hardcoded in teksten of tekeningen.** Leid ze af uit het model (zie `src/model.js`); vaste ontwerpkeuzes staan in `src/constanten.js`.
- **Klein en gericht:** één onderwerp per pull request.

## Ontwerp- en veiligheidswijzigingen

De tekeningen zijn niet fysiek getest (zie de README). Wijzigingen aan constructie, geleiders of draagvermogen: licht toe waarop de keuze is gebaseerd, het liefst met een bron of eigen meting.

## Licentie

Door bij te dragen ga je akkoord dat je bijdrage onder de [MIT-licentie](LICENSE) van dit project valt.
