# ![Slopespace](docs/branding/logo-lockup.svg)

**Drawers that fit under your roof.** Measure once, get the full build plan.

[![CI](https://github.com/wouterfennis/slopespace/actions/workflows/ci.yml/badge.svg)](https://github.com/wouterfennis/slopespace/actions/workflows/ci.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=wouterfennis_slopespace&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=wouterfennis_slopespace)
[![Security Issues](https://sonarcloud.io/api/project_badges/measure?project=wouterfennis_slopespace&metric=software_quality_security_issues)](https://sonarcloud.io/project/issues?id=wouterfennis_slopespace&impactSoftwareQualities=SECURITY&issueStatuses=OPEN%2CCONFIRMED)
[![Reliability Issues](https://sonarcloud.io/api/project_badges/measure?project=wouterfennis_slopespace&metric=software_quality_reliability_issues)](https://sonarcloud.io/project/issues?id=wouterfennis_slopespace&impactSoftwareQualities=RELIABILITY&issueStatuses=OPEN%2CCONFIRMED)
[![Maintainability Issues](https://sonarcloud.io/api/project_badges/measure?project=wouterfennis_slopespace&metric=software_quality_maintainability_issues)](https://sonarcloud.io/project/issues?id=wouterfennis_slopespace&impactSoftwareQualities=MAINTAINABILITY&issueStatuses=OPEN%2CCONFIRMED)
[![Code Smells](https://sonarcloud.io/api/project_badges/measure?project=wouterfennis_slopespace&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=wouterfennis_slopespace)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=wouterfennis_slopespace&metric=coverage)](https://sonarcloud.io/summary/new_code?id=wouterfennis_slopespace)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A generator for working drawings of a two-drawer unit under a sloped roof ("knieschot", a knee wall), made of
plywood and ball-bearing drawer slides. You enter a few dimensions in `dimensions.json` and get a complete drawing
book to cut and assemble from. Everything is calculated from your dimensions, so the sloped dimensions, the cut
list and the sheet layout are also correct for a different installation space.

No dependencies to run it: only [Node.js](https://nodejs.org) (version 26 or newer).

## What you get

| Output                                             | Contents                                                                                                                                                          |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drawing-book.html` (Dutch: `tekeningenboek.html`) | The whole book in one file, printable on A3 landscape: cut and parts list, assembly steps, weight and load capacity, all drawings                                                           |
| `*.svg` (17 sheets, names follow the language)     | Isometric overview, check measurements for the installation space, front and side views, sections, exploded views, parts with holes and dimensions, sheet layouts |
| `cut-list.csv`                                     | All parts with dimensions, quantity, material and grain                                                                                                           |
| `sheet-layout.csv`                                 | Position of every part on every sheet                                                                                                                             |
| `saw-cuts.csv`                                     | Saw cuts per sheet in executable order                                                                                                                            |
| `parts-list.csv`                                   | Sheets, slides, screws and other hardware                                                                                                                         |

The drawings, the book and the messages are available in English and Dutch (`--lang en` / `--lang nl`, default
English). The CSV files are always English (comma separated, decimal point), so they work the same in every language.

Ready-made examples with the default dimensions are in [example/en/](example/en/) and [example/nl/](example/nl/);
open [example/en/drawing-book.html](example/en/drawing-book.html) in a browser.

## Example

From the default dimensions (installation space 1600 × 700 × 800 mm):

![Isometric overview of the drawer unit](example/en/01-overview.svg)

![Exploded view of the cabinet](example/en/05-exploded-view-of-the-cabinet.svg)

![Layout of the first 18 mm sheet](example/en/13-sheet-layout-1-5-18-mm.svg)

The other sheets (check measurements, views, sections, the sixteen parts with holes and dimensions, assembly steps) are in [example/en/](example/en/).

## Quick start

```bash
git clone https://github.com/wouterfennis/slopespace.git
cd slopespace
node generate.js
```

Then open `out/drawing-book.html`. On Windows you can also double-click `generate.cmd`.

Before you saw, take sheet 2 (check measurements) to the installation space: it shows where to measure the
heights to the roof and the widths, with the expected value from your `dimensions.json`, the minimum the cabinet
needs there and an empty column for what you measure.

Your own dimensions or another output directory: `node generate.js my-dimensions.json my-output`.
Choose the language of the output with `--lang en` or `--lang nl`.
With `--verbose` the script also shows the calculated drawer dimensions and the utilisation per sheet.

With unusable dimensions the script stops with a clear message, for example:

```text
Error: dimensions.json: "slides.lengthUpper" (360 mm) is too long for the upper drawer; the roof slope allows at most 350 mm (back height 35.7 mm)
```

## As a website (Docker)

A small web server ([site/server.js](site/server.js)) puts the generator behind a form: enter dimensions, open the
drawing book, download the individual SVGs and CSVs. A dropdown in the top right switches the whole site, and the
drawings and book you get, between English and Dutch; the choice is remembered in a cookie, and the browser language
is used the first time. On the result page you can switch language without entering the dimensions again. Results
are kept for one hour.

```bash
docker compose up --build        # then http://localhost:3000
# or without compose:
docker build -t slopespace . && docker run -p 3000:3000 slopespace
# Podman (--format docker keeps the health check):
podman build --format docker -t slopespace . && podman run -p 3000:3000 slopespace
# or without a container:
npm run site
```

### PDF

The book can also be made as a real PDF (A3 landscape, all sheets, in the chosen language) with headless Chromium, the same
rendering as printing the HTML book from a browser. Without a browser everything else keeps working.

```bash
node generate.js dimensions.json out --pdf             # writes out/drawing-book.pdf next to the HTML
CHROMIUM_PATH=/path/to/chromium node generate.js ... --pdf   # if the browser is not found automatically
```

Chromium, Chrome and Edge are found on the `PATH` and in the usual install locations on Windows and macOS.
On the website a _Download PDF_ button appears when a browser is found; the PDF is made on the first request and kept
with the result. Only one PDF is rendered at a time and at most 6 new ones per minute.

The container image is small by default. For the PDF button build it with Chromium (several hundred MB larger; measured 987 MB in total):

```bash
docker build --build-arg WITH_PDF=1 -t slopespace-pdf . && docker run -p 3000:3000 slopespace-pdf
podman build --format docker --build-arg WITH_PDF=1 -t slopespace-pdf . && podman run -p 3000:3000 slopespace-pdf
```

Set the port with the `PORT` environment variable. There is a health check at `/health`. Put the site behind a
reverse proxy (for example Caddy or nginx) for HTTPS if you make it publicly reachable.

## dimensions.json

All dimensions in mm.

| Field                                 | Meaning                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `installation.width / height / depth` | Dimensions of the space. Depth is measured on the floor, from the front.                                                                                                                                                                                                                                                                                   |
| `ceiling.flatDepth`                   | How far the ceiling runs straight (horizontally) backwards from the front, before sloping down to the floor. `0` = no flat ceiling: the roof slopes all the way to the front, the cabinet gets no top panel and is a few cm lower than the room (the side walls end in a point). Values that are too small for a top panel give an error with the minimum. |
| `layout.lowerCompartmentHeight`       | Height of the lower drawer compartment (inner dimension). The upper compartment is the rest.                                                                                                                                                                                                                                                               |
| `drawers.battens`                     | `true` adds stiffening battens (40 mm high, on edge) on the drawer bottoms; default `false`. The battens stay visible inside the drawer; the 9 mm bottom sits in a groove on three sides and is normally enough for clothes. Only for heavy contents.                                                                                                      |
| `slides.lengthLower / lengthUpper`    | Length of the ball-bearing slides per drawer. Because of the slope the upper one cannot be longer than the script allows (error message).                                                                                                                                                                                                                  |
| `slides.clearance`                    | Space per side between drawer box and cabinet (default 13 mm, suitable for 45 mm ball-bearing slides).                                                                                                                                                                                                                                                     |
| `sheet.length / width / kerf`         | Sheet size and saw kerf for the sheet layout.                                                                                                                                                                                                                                                                                                              |
| `project.date`                        | Optional, `YYYY-MM-DD`. Date in the sheet frame; without this field today's date.                                                                                                                                                                                                                                                                          |

Files that still use the old Dutch key names (`inbouwruimte`, `plafond`, `indeling`, `geleiders`, `plaat`) keep
working; the script prints a warning and uses them as the English keys.

## The design and its limitations

> **Note:** the drawings have not been physically tested. Build one drawer box as a trial first, re-measure the
> installation space (profile, wall and skirting) before you cut, and check the load capacity of the slides. Use at
> your own risk; see the [license](LICENSE).

Fixed assumptions in the code (see [src/constants.js](src/constants.js)):

- 2 mm clearance on each side and 2 mm in height; drawer fronts sit 9 mm in front of the cabinet.
- Cabinet of 18 mm plywood; back panel and drawer bottoms of 9 mm; screwed joints. The drawer bottom sits in a groove (9 wide × 8 deep, 8 mm from the lower edge; `GROOVE_DEPTH` / `GROOVE_OFFSET` in `src/constants.js`) in the two sides, the front panel and the back panel of the drawer, so those need a router or dado blade.
- No divider between the drawers: the slides hang from the side walls. The side walls are held by the base, the top (if any) and the sloped back panel.
- Sloped back panel, 3 mm below the ceiling, in one piece over the full width.
- Wedge-shaped drawers: the sides follow the roof slope with 10 mm clearance; ball-bearing slides 45 mm high.
- Overlay drawer fronts of 9 mm plywood (`FRONT_THICKNESS` in `src/constants.js`), glued and screwed (4×25 from the inside) onto the 18 mm front of the drawer box, with a 3 mm gap at the boundary between the drawers; two handle bars per drawer, 160 mm centre to centre.
- Weights calculated with birch plywood of 680 kg/m³ and 10 to 20 kg of clothes per drawer. The page "Weight and load capacity"
  compares birch, okoume, pine, poplar, spruce and falcata (`PLYWOOD_TYPES` in `src/constants.js`, guide values from manufacturer and
  shop data) and shows how much load is left per drawer with slides of 45 kg per pair (`SLIDE_MIN_LOAD_KG`).

Derived from your dimensions (so not fixed): the bevel angle of base and top, the thickness of the sloped
back panel and the maximum slide length.

Known limitations:

- One wide cabinet over the full width, no middle divider. Wide drawers are heavy: 45 mm high slides are rated 45 kg per pair; stronger ones are taller and not supported.
- Slides of 650 mm are not available everywhere.
- Only this construction (two drawers on top of each other, sloped ceiling at the back).

Background, decisions and open points are in [notes.md](notes.md).

## Sheet layout and grain

- The layout is guillotine: every cut runs through to the edge of the piece, so everything can be cut on a table saw. `saw-cuts.csv` gives the cuts per sheet in executable order (large cuts first).
- Grain runs along the length of the sheet. Parts may only be rotated if they have free grain (`FREE_GRAIN_IDS` in `src/model/parts.js`: back panel, drawer bottoms, battens and the inner fronts and backs of the drawers). The Grain column in the cut list shows this.
- The layout tries four placement orders and picks the one with the fewest sheets.

## Development

```bash
npm install
npm run check        # formatting, lint and tests
npm test             # tests only
npm run test:coverage  # tests with an lcov coverage report in coverage/ (used by SonarQube Cloud)
npm run format       # Prettier
npm run example      # regenerate example/nl and example/en
npm run test:update  # update snapshots after a deliberate change
```

[SonarQube Cloud](https://sonarcloud.io/summary/new_code?id=wouterfennis_slopespace) analyses every pull request and every
push to `main` ([.github/workflows/sonarqube.yml](.github/workflows/sonarqube.yml), settings in
[sonar-project.properties](sonar-project.properties)), including the coverage from `npm run test:coverage`. The workflow
needs the `SONAR_TOKEN` repository secret, and Automatic Analysis must be off for the project.

`generate.js` is the entry point (read arguments, wire everything together, show errors); the rest is in `src/`.
No module writes anything or reads arguments when loaded: everything is a function of the input dimensions.

| File                  | Contents                                                                                                                                                                                                                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/config.js`       | `loadConfig` (read and validate `dimensions.json`) and `makeSettings` (the input in the form the code uses)                                                                                                                                                                                         |
| `src/constants.js`    | Fixed design choices: sheet thickness, clearances, slide height, screw pitch, density, ...                                                                                                                                                                                                          |
| `src/model/`          | `buildModel(settings, t)` (`index.js`): `geometry.js` (installation space, roof, back panel; shared with the form limits), `cabinet.js` (cabinet, drawers, front panels), `parts.js` (the list of parts), `screws.js` (screw positions), `check.js` (check measurements for the installation space) |
| `src/limits.js`       | Limits of the form fields on the website, found by asking the model                                                                                                                                                                                                                                 |
| `src/util.js`         | `area`, `getAtPath`, `setAtPath`                                                                                                                                                                                                                                                                    |
| `src/i18n/`           | `createTranslator(locale)` and the Dutch/English text catalogues (`nl.js`, `en.js`)                                                                                                                                                                                                                 |
| `src/svg.js`          | SVG drawing helpers: dimension lines, isometry, exploded views, legends                                                                                                                                                                                                                             |
| `src/page.js`         | Page frame and the sheet register (`makeRegister`)                                                                                                                                                                                                                                                  |
| `src/pages/`          | One file per kind of sheet; each exports `function ({ settings, model, addPage, t })`                                                                                                                                                                                                               |
| `src/nesting.js`      | Sheet layout without drawing: pieces, pairs, placement, saw cuts                                                                                                                                                                                                                                    |
| `src/sheet-layout.js` | The sheets with the sheet layouts                                                                                                                                                                                                                                                                   |
| `src/output/`         | `csv.js`, `weight.js`, `parts-list.js`, `assembly.js` (steps and points of attention), `html.js`, `index.js`                                                                                                                                                                                        |
| `test/`               | Unit, smoke, sensitivity, property (random dimensions), regression, i18n and snapshot tests (`node:test`)                                                                                                                                                                                           |

Parts are looked up by key (`part('sideWall')`); the number on the drawings follows the order in `src/model/parts.js` (`numberOf('sideWall')`).
The order of the sheets is the `pageModules` list in `generate.js`, followed by the sheet layouts.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. The plans used to clean up the
code are in [plans/](plans/).

Ideas for extensions: a middle divider with four drawers, other handle shapes or handle-less, DXF export for CNC or
a cutting service.

## License

[MIT](LICENSE)
