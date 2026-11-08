'use strict';
const fs = require('fs');
const path = require('path');
const { Svg } = require('../svg');
const { PW, PH, frame } = require('../page');
const { cutListRows, sheetLayoutRows, sawCutRows, writeCsv } = require('./csv');
const { weights } = require('./weight');
const { makePartsList } = require('./parts-list');
const { makeAssembly } = require('./assembly');
const { makeHtml } = require('./html');

// Draws all sheets and writes the SVGs, CSVs and the drawing book to outDir.
function writeOutput({ cfg, model, pages, nesting, outDir, verbose }) {
  const total = pages.length;
  const pageSvgs = pages.map((pg, i) => {
    const svg = new Svg(PW, PH);
    pg.draw(svg);
    frame(svg, pg.title, pg.scale, i + 1, total, cfg.DATE);
    const fn =
      String(i + 1).padStart(2, '0') +
      '-' +
      pg.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-+$/g, '') +
      '.svg';
    fs.writeFileSync(path.join(outDir, fn), svg.toString());
    return { fn, svg: svg.toString(), title: pg.title };
  });

  const partsList = makePartsList({ cfg, model, nesting });
  const weight = weights(model);
  const assembly = makeAssembly({ cfg, model, weight });
  writeCsv(outDir, 'zaaglijst.csv', cutListRows(model.parts));
  writeCsv(outDir, 'plaatindeling.csv', sheetLayoutRows(nesting.allSheets));
  writeCsv(outDir, 'zaagsneden.csv', sawCutRows(nesting.allSheets));
  writeCsv(outDir, 'stuklijst.csv', partsList);
  fs.writeFileSync(
    path.join(outDir, 'tekeningenboek.html'),
    makeHtml({ cfg, model, partsList, assembly, nesting, pageSvgs }),
  );

  const n18 = nesting.sheets18.length,
    n9 = nesting.sheets9.length;
  console.log(`Klaar: ${total} bladen, ${n18} platen 18 mm en ${n9} platen 9 mm.`);
  console.log('Open ' + path.join(outDir, 'tekeningenboek.html'));
  if (verbose) {
    const { cabinet, ANG } = model;
    console.log('gewicht lade onder/boven (kg)', weight.wLow.toFixed(1), weight.wUp.toFixed(1), 'hoek', ANG.toFixed(1));
    console.log('low', JSON.stringify(cabinet.low), '\nup', JSON.stringify(cabinet.up));
    nesting.allSheets.forEach((s, i) =>
      console.log('plaat', i + 1, s.mat, s.pct + '%', s.s.placed.map((q) => q.n).join(',')),
    );
    console.log(pageSvgs.map((p) => p.fn).join('\n'));
  }
}

module.exports = { writeOutput };
