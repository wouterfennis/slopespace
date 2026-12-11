'use strict';
const fs = require('fs');
const path = require('path');
const { Svg } = require('../svg');
const { PAGE_WIDTH, PAGE_HEIGHT, frame } = require('../page');
const { cutListRows, sheetLayoutRows, sawCutRows, writeCsv } = require('./csv');
const { weights } = require('./weight');
const { makePartsList } = require('./parts-list');
const { makeAssembly } = require('./assembly');
const { makeHtml } = require('./html');
const { CSV_FILES, bookFile } = require('./files');
const { THICKNESS, THICKNESS_9 } = require('../constants');

// File name of a drawing sheet: "03-side-section-profile.svg".
const pageFileName = (pageNumber, title) =>
  String(pageNumber).padStart(2, '0') +
  '-' +
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+$/g, '') +
  '.svg';

// Draws all sheets and writes the SVGs, CSVs and the drawing book to outDir.
// csvSource ({ model, nesting, t }) is the English version of the data: the CSV files are always English.
function writeOutput({ settings, model, pages, nesting, outDir, verbose, quiet, t, csvSource }) {
  const total = pages.length;
  const pageSvgs = pages.map((page, index) => {
    const svg = new Svg(PAGE_WIDTH, PAGE_HEIGHT, t.formatNumber);
    page.draw(svg);
    frame(svg, page.title, page.scale, index + 1, total, settings.date, t);
    const fileName = pageFileName(index + 1, page.title);
    fs.writeFileSync(path.join(outDir, fileName), svg.toString());
    return { fileName, svg: svg.toString(), title: page.title };
  });

  const partsList = makePartsList({ settings, model, nesting, t });
  const weight = weights(model);
  const assembly = makeAssembly({ settings, model, weight, t });
  const csvPartsList =
    csvSource.t === t
      ? partsList
      : makePartsList({ settings, model: csvSource.model, nesting: csvSource.nesting, t: csvSource.t });
  writeCsv(outDir, CSV_FILES.cutList, cutListRows(csvSource.model.parts, csvSource.t));
  writeCsv(outDir, CSV_FILES.sheetLayout, sheetLayoutRows(csvSource.nesting.allSheets, csvSource.t));
  writeCsv(outDir, CSV_FILES.sawCuts, sawCutRows(csvSource.nesting.allSheets, csvSource.t));
  writeCsv(outDir, CSV_FILES.partsList, csvPartsList);
  fs.writeFileSync(
    path.join(outDir, bookFile(t)),
    makeHtml({ settings, model, partsList, assembly, nesting, pageSvgs, t }),
  );

  if (!quiet) {
    console.log(
      t('cli.done', {
        pages: total,
        sheets18: nesting.sheets18.length,
        sheets9: nesting.sheets9.length,
        thickness: THICKNESS,
        thinThickness: THICKNESS_9,
      }),
    );
    console.log(t('cli.open', { file: path.join(outDir, bookFile(t)) }));
  }
  if (verbose) {
    const { cabinet, roofAngle } = model;
    console.log(
      'weight lower/upper drawer (kg)',
      weight.lowerDrawerWeight.toFixed(1),
      weight.upperDrawerWeight.toFixed(1),
      'angle',
      roofAngle.toFixed(1),
    );
    console.log(
      'lower drawer',
      JSON.stringify(cabinet.lowerDrawer),
      '\nupper drawer',
      JSON.stringify(cabinet.upperDrawer),
    );
    nesting.allSheets.forEach((entry, index) =>
      console.log(
        'sheet',
        index + 1,
        entry.material,
        entry.percent + '%',
        entry.layout.placed.map((placed) => placed.number).join(','),
      ),
    );
    console.log(pageSvgs.map((page) => page.fileName).join('\n'));
  }
}

module.exports = { writeOutput };
