'use strict';
const fs = require('fs');
const path = require('path');
const { Svg } = require('../svg');
const { PW, PH, frame } = require('../pagina');
const { zaaglijstRijen, plaatindelingRijen, zaagsnedenRijen, schrijfCsv } = require('./csv');
const { gewichten } = require('./gewicht');
const { maakStuklijst } = require('./stuklijst');
const { maakMontage } = require('./montage');
const { maakHtml } = require('./html');

// Tekent alle bladen, schrijft SVG's, CSV's en het tekeningenboek naar uitvoerMap.
function schrijfUitvoer({ cfg, model, pages, nesting, uitvoerMap, verbose }) {
  const total = pages.length;
  const pageSvgs = pages.map((pg, i) => {
    const svg = new Svg(PW, PH);
    pg.draw(svg);
    frame(svg, pg.title, pg.scale, i + 1, total, cfg.DATUM);
    const fn =
      String(i + 1).padStart(2, '0') +
      '-' +
      pg.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-+$/g, '') +
      '.svg';
    fs.writeFileSync(path.join(uitvoerMap, fn), svg.toString());
    return { fn, svg: svg.toString(), title: pg.title };
  });

  const stuklijst = maakStuklijst({ cfg, model, nesting });
  const gewicht = gewichten(model);
  const montage = maakMontage({ cfg, model, gewicht });
  schrijfCsv(uitvoerMap, 'zaaglijst.csv', zaaglijstRijen(model.parts));
  schrijfCsv(uitvoerMap, 'plaatindeling.csv', plaatindelingRijen(nesting.allSheets));
  schrijfCsv(uitvoerMap, 'zaagsneden.csv', zaagsnedenRijen(nesting.allSheets));
  schrijfCsv(uitvoerMap, 'stuklijst.csv', stuklijst);
  fs.writeFileSync(
    path.join(uitvoerMap, 'tekeningenboek.html'),
    maakHtml({ cfg, model, stuklijst, montage, nesting, pageSvgs }),
  );

  const n18 = nesting.sheets18.length,
    n9 = nesting.sheets9.length;
  console.log(`Klaar: ${total} bladen, ${n18} platen 18 mm en ${n9} platen 9 mm.`);
  console.log('Open ' + path.join(uitvoerMap, 'tekeningenboek.html'));
  if (verbose) {
    const { kast, ANG } = model;
    console.log(
      'gewicht lade onder/boven (kg)',
      gewicht.wLow.toFixed(1),
      gewicht.wUp.toFixed(1),
      'hoek',
      ANG.toFixed(1),
    );
    console.log('low', JSON.stringify(kast.low), '\nup', JSON.stringify(kast.up));
    nesting.allSheets.forEach((s, i) =>
      console.log('plaat', i + 1, s.mat, s.pct + '%', s.s.placed.map((q) => q.n).join(',')),
    );
    console.log(pageSvgs.map((p) => p.fn).join('\n'));
  }
}

module.exports = { schrijfUitvoer };
