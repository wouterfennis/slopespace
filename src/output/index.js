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
const { CSV_FILES, BOOK_FILE } = require('./files');

// Draws all sheets and writes the SVGs, CSVs and the drawing book to outDir.
function writeOutput({ cfg, model, pages, nesting, outDir, verbose, t }) {
  const total = pages.length;
  const pageSvgs = pages.map((pg, i) => {
    const svg = new Svg(PW, PH, t.fmt);
    pg.draw(svg);
    frame(svg, pg.title, pg.scale, i + 1, total, cfg.DATE, t);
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

  const partsList = makePartsList({ cfg, model, nesting, t });
  const weight = weights(model);
  const assembly = makeAssembly({ cfg, model, weight, t });
  writeCsv(outDir, CSV_FILES.cutList, cutListRows(model.parts, t));
  writeCsv(outDir, CSV_FILES.sheetLayout, sheetLayoutRows(nesting.allSheets, t));
  writeCsv(outDir, CSV_FILES.sawCuts, sawCutRows(nesting.allSheets, t));
  writeCsv(outDir, CSV_FILES.partsList, partsList);
  fs.writeFileSync(path.join(outDir, BOOK_FILE), makeHtml({ cfg, model, partsList, assembly, nesting, pageSvgs, t }));

  const n18 = nesting.sheets18.length,
    n9 = nesting.sheets9.length;
  console.log(t('cli.done', { pages: total, sheets18: n18, sheets9: n9 }));
  console.log(t('cli.open', { file: path.join(outDir, BOOK_FILE) }));
  if (verbose) {
    const { cabinet, ANG } = model;
    console.log(
      'weight lower/upper drawer (kg)',
      weight.wLow.toFixed(1),
      weight.wUp.toFixed(1),
      'angle',
      ANG.toFixed(1),
    );
    console.log('low', JSON.stringify(cabinet.low), '\nup', JSON.stringify(cabinet.up));
    nesting.allSheets.forEach((s, i) =>
      console.log('sheet', i + 1, s.mat, s.pct + '%', s.s.placed.map((q) => q.n).join(',')),
    );
    console.log(pageSvgs.map((p) => p.fn).join('\n'));
  }
}

module.exports = { writeOutput };
