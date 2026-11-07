'use strict';
const fs = require('fs');
const path = require('path');
const { VERBOSE, OUT, IN, VLAK, SWd, SHt } = require('./config');
const {
  ANG,
  BEVEL,
  DICHTHEID,
  AANGENOMEN_INHOUD_KG,
  maxGeleiderLengte,
  kast,
  boxFrontU,
  rowsAt,
  jointZ,
  crow,
  fmt,
  area,
  backLen,
  parts,
  onderdeel,
} = require('./model');
const { esc, Svg } = require('./svg');
const { PW, PH, pages, frame } = require('./pagina');
const { sheets18, sheets9, allSheets } = require('./plaatindeling');

// ================= gewichten =================
const kg18 = (DICHTHEID * 18) / 1000,
  kg9 = (DICHTHEID * 9) / 1000; // kg per m²
const A = (n) => (onderdeel(n).poly ? area(onderdeel(n).poly) : onderdeel(n).L * onderdeel(n).W) / 1e6;
const wLow = (2 * A(8) + A(9) + A(10) + kast.low.batt.length * A(16) + A(5)) * kg18 + A(14) * kg9;
const wUp = (2 * A(11) + A(12) + A(13) + kast.up.batt.length * A(16) + A(6)) * kg18 + A(15) * kg9;

// ================= output =================
const total = pages.length;
const pageSvgs = pages.map((pg, i) => {
  const svg = new Svg(PW, PH);
  pg.draw(svg);
  frame(svg, pg.title, pg.scale, i + 1, total);
  const fn =
    String(i + 1).padStart(2, '0') +
    '-' +
    pg.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-+$/g, '') +
    '.svg';
  fs.writeFileSync(path.join(OUT, fn), svg.toString());
  return { fn, svg: svg.toString(), title: pg.title };
});
const csv = (rows) =>
  '\uFEFF' +
  rows
    .map((r) =>
      r
        .map((c) => {
          const t = String(c);
          return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
        })
        .join(';'),
    )
    .join('\r\n') +
  '\r\n';
fs.writeFileSync(
  path.join(OUT, 'zaaglijst.csv'),
  csv([
    ['Nr', 'Onderdeel', 'Aantal', 'Lengte (mm)', 'Breedte (mm)', 'Dikte (mm)', 'Materiaal', 'Opmerking'],
    ...parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, p.note]),
  ]),
);
const nestRows = [
  ['Plaat', 'Dikte', 'Onderdeel nr', 'Onderdeel', 'x (mm)', 'y (mm)', 'Lengte x (mm)', 'Breedte y (mm)', 'Gedraaid'],
];
allSheets.forEach((sh, si) =>
  [...sh.s.placed]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((q) => nestRows.push([si + 1, sh.mat, q.n, q.name, q.x, q.y, q.pw, q.ph, q.rot ? 'ja' : 'nee'])),
);
fs.writeFileSync(path.join(OUT, 'plaatindeling.csv'), csv(nestRows));
const n18 = sheets18.length,
  n9 = sheets9.length;
const cornerScr = (d) => 2 * crow(d.Hf).length + 2 * crow(d.hb).length;
const scr = {
  carcass: 2 * jointZ.reduce((a, z) => a + rowsAt(z).length, 0),
  corner: cornerScr(kast.low) + cornerScr(kast.up),
};
const pitchN = (len) => Math.round(len / 150);
const scr4x30 = 2 * (3 * pitchN(onderdeel(7).L) + pitchN(backLen)) + 2 * boxFrontU.length;
const bottomScr = [kast.low, kast.up].reduce(
  (a, d) => a + 2 * Math.round(kast.boxW / 150) + 2 * Math.round(d.D / 150) + 8 * d.batt.length,
  0,
);
const hw = [
  ['Artikel', 'Aantal', 'Opmerking'],
  ['Multiplex 18 mm, ' + SWd + ' × ' + SHt, n18, 'zie plaatindeling'],
  ['Multiplex 9 mm, ' + SWd + ' × ' + SHt, n9, 'achterwand en ladebodems'],
  [
    'Kogelgeleiders 45 mm breed, vol uittrekbaar, lengte ' + kast.low.D + ' mm',
    '1 paar (2 stuks)',
    'onderste lade; ≥ 60 kg per paar',
  ],
  [
    'Kogelgeleiders 45 mm breed, vol uittrekbaar, lengte ' + kast.up.D + ' mm',
    '1 paar (2 stuks)',
    'bovenste lade; ≥ 60 kg per paar',
  ],
  ['Greepstang, 160 mm hartafstand (M4)', 4, '2 per lade'],
  ['Bouten M4 × 45 voor greepstang', 8, 'met ringetjes'],
  ['Schroeven 5×60 verzonken (kasthoeken)', scr.carcass + 5, scr.carcass + ' nodig + reserve'],
  ['Schroeven 4,5×50 verzonken (ladehoeken)', scr.corner + 6, scr.corner + ' nodig + reserve'],
  ['Schroeven 4×30 verzonken (achterwand + voorpanelen)', scr4x30 + 10, scr4x30 + ' nodig + reserve'],
  ['Schroeven 4×25 verzonken (ladebodems en latten)', bottomScr + 10, bottomScr + ' nodig + reserve'],
  ['Montageschroeven geleiders', 'zie verpakking', 'meestal bijgeleverd'],
  ['Houtlijm (PVA)', '1 fles', 'voor latten en hoeken'],
  ['Afstandsblokken (afval)', 2, 'hoogte ' + kast.compLow + ' en ' + kast.compUp + ' mm'],
];
fs.writeFileSync(path.join(OUT, 'stuklijst.csv'), csv(hw));

const tbl = (head, rows) =>
  `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const diagCar = Math.hypot(kast.W, kast.H),
  diagLow = Math.hypot(kast.boxW, kast.low.D),
  diagUp = Math.hypot(kast.boxW, kast.up.D);
const c1 = (x) => fmt(x);
const steps = [
  'Zagen: volg de plaatindeling. De zijwanden (1) en bovenste ladezijden (11) zijn trapezia/vijfhoeken die als paar uit één rechthoek komen: zaag eerst de rechte lijnen, dan de schuine lijn tussen de twee stukken. Schrijf het onderdeelnummer op elk stuk.',
  'Afschuinen: zaag de achterkant van bodem (3), tussenschot (4) en bovenblad (2) met het zaagblad ' +
    fmt(BEVEL) +
    '° gekanteld, zodat de lange zijde onderaan zit (zie maten in de tekening). De schuine achterwand ligt hier straks vlak tegenaan.',
  'Voorboren: boor alle gaten voor (zie onderdelentekeningen). Kopse gaten Ø3,5 / Ø3,0, doorgangsgaten Ø4,5 / Ø5,5 met verzinkboor.',
  'Kast: leg de bodem (3) plat op een vlakke vloer, afschuining naar achteren. Zet de zijwanden (1) rechtop aan weerszijden: onderkanten gelijk, voorkanten gelijk, de schuine kant naar achteren. Schroef 5×60 (' +
    rowsAt(9).length +
    ' per hoek). Laat een helper ondersteunen.',
  'Zet het tussenschot (4) op een afstandsblok van ' +
    kast.compLow +
    ' mm boven de bodem, voorkanten gelijk, en schroef vast (' +
    rowsAt((kast.shelf0 + kast.shelf1) / 2).length +
    ' per hoek). Zet daarna het bovenblad (2) op een blok van ' +
    kast.compUp +
    ' mm boven het tussenschot en schroef vast (' +
    rowsAt(kast.H - 9).length +
    ' per hoek).',
  'Haaksheid: meet de diagonalen aan de voorzijde (' +
    c1(diagCar) +
    ' mm bij ' +
    kast.W +
    ' × ' +
    kast.H +
    '), verschil maximaal 1 mm. Schroef daarna de twee achterwand-helften (7) vast op de schuine randen (4×30, ca. elke 150 mm). Zaag de achterwand daarna onderaan gelijk met de onderkant van de bodem.',
  'Ladebakken: leg de zijkanten, schroef voorpaneel en achterpaneel ertussen (4,5×50). Let op: het achterpaneel is laag, de zijkant loopt schuin naar beneden. Meet de diagonalen (' +
    c1(diagLow) +
    ' mm onder, ' +
    c1(diagUp) +
    ' mm boven).',
  'Leg de ladebodem (14 of 15) onder de bak en schroef 4×25 rondom, ca. elke 150 mm. Lijm en schroef de verstijvingslatten (16) van onderaf vast op ' +
    kast.low.batt.join(' en ') +
    ' mm (onder) en ' +
    kast.up.batt.join(' en ') +
    ' mm (boven) van de voorkant.',
  'Geleiders: monteer de kastdelen op de zijwanden. Onderkant onderste geleider op ' +
    kast.low.zs +
    ' mm, bovenste op ' +
    kast.up.zs +
    ' mm boven de onderkant van de kast, voorkant gelijk met de voorkant van de kast. Gebruik een mal. Onderste geleider ' +
    kast.low.D +
    ' mm, bovenste ' +
    kast.up.D +
    ' mm.',
  'Monteer de ladedelen op de buitenzijde van de ladebakken: onderkant gelijk aan onderkant ladezijde, voorkant gelijk met de voorkant. Schuif de bakken in en controleer: loopt licht, zonder zwaaien, de schuine zijde raakt het plafond of de achterwand niet.',
  'Voorpanelen: 3 mm afstandsplaatjes tussen de twee panelen. Klem eerst het onderste voorpaneel (5) op de ladebak: onderkant gelijk met onderkant kast, zijkanten gelijk. Schroef van binnenuit 8 schroeven 4×30. Doe dit ook voor het bovenste (6).',
  'Greepstangen: boor met de tekening Ø4,5 door voorpaneel en ladevoorkant, monteer met M4-bouten.',
  'Plaats het ladeblok in de inbouwruimte en zet het vast aan wand of knieschot. Afwerking (schuren, lak of olie) bij voorkeur vóór het monteren van het beslag.',
];
const notes = [
  'Profiel: dit ontwerp gaat uit van ' +
    VLAK +
    ' mm vlak plafond vanaf het voorpaneel, daarna ' +
    fmt(ANG) +
    '° schuin naar de vloer op ' +
    IN.D +
    ' mm. Meet dit na in de inbouwruimte en geef afwijkingen door; alle schuine maten volgen daaruit.',
  'Gewicht: een lege onderste lade weegt ca. ' +
    wLow.toFixed(0) +
    ' kg, de bovenste ca. ' +
    wUp.toFixed(0) +
    ' kg (multiplex ca. ' +
    DICHTHEID +
    ' kg/m³). Met ' +
    AANGENOMEN_INHOUD_KG[0] +
    ' tot ' +
    AANGENOMEN_INHOUD_KG[1] +
    ' kg kleding komt de onderste op ' +
    Math.round(wLow + AANGENOMEN_INHOUD_KG[0]) +
    ' tot ' +
    Math.round(wLow + AANGENOMEN_INHOUD_KG[1]) +
    ' kg. Gebruik geleiders met een draagvermogen van minimaal 60 kg per paar.',
  'Geleiderlengte: ' +
    kast.low.D +
    ' mm (onder) en ' +
    kast.up.D +
    ' mm (boven) zijn niet bij elke leverancier leverbaar. Pas dan geleiders.lengteOnder en geleiders.lengteBoven in maten.json aan en genereer opnieuw. Langer dan ' +
    maxGeleiderLengte(kast.up.zs) +
    ' mm past er boven niet in (onder maximaal ' +
    maxGeleiderLengte(kast.low.zs) +
    ' mm).',
  'De bovenste lade is een wig: voorin ' +
    kast.up.Hf +
    ' mm hoog, achterin ' +
    kast.up.hb +
    ' mm. Dat past bij een schuine achterkant, maar is minder ruim dan een rechte lade.',
  'Draagvermogen van de bodem: 9 mm met latten. Voor zware inhoud een extra lat toevoegen.',
];
const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Ladeblok knieschot — werktekeningen</title>
<style>@page{size:A3 landscape;margin:0}body{margin:0;background:#ddd;font-family:Arial,Helvetica,sans-serif;color:#111}
.page{width:420mm;height:297mm;background:#fff;margin:10px auto;box-sizing:border-box;page-break-after:always;overflow:hidden;position:relative}
.page svg{width:100%;height:100%}.txt{padding:16mm}h1{margin:0 0 6mm}h2{margin:8mm 0 3mm;font-size:18px}table{border-collapse:collapse;font-size:13px;width:100%}
th,td{border:1px solid #999;padding:3px 7px;text-align:left}th{background:#eee}ol{font-size:14px;line-height:1.5;padding-left:20px}p,li{font-size:14px}
@media print{body{background:#fff}.page{margin:0}}</style></head><body>
<div class="page txt"><h1>Ladeblok knieschot — zaaglijst en stuklijst</h1>
<h2>Zaaglijst</h2>${tbl(
  ['Nr', 'Onderdeel', 'Aantal', 'Lengte', 'Breedte', 'Dikte', 'Materiaal', 'Opmerking'],
  parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, p.note]),
)}
<h2>Beslag en materiaal</h2>${tbl(hw[0], hw.slice(1))}
<h2>Plaatverbruik</h2><p>${n18} platen 18 mm en ${n9} platen 9 mm (${SWd} × ${SHt}). Benutting: ${allSheets.map((s, i) => `plaat ${i + 1}: ${s.pct}%`).join(', ')}.</p></div>
<div class="page txt"><h1>Montagevolgorde</h1><ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
<h2>Let op</h2><ul>${notes.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
${pageSvgs.map((p) => `<div class="page">${p.svg}</div>`).join('\n')}
</body></html>`;
fs.writeFileSync(path.join(OUT, 'tekeningenboek.html'), html);
console.log(`Klaar: ${total} bladen, ${n18} platen 18 mm en ${n9} platen 9 mm.`);
console.log('Open ' + path.join(OUT, 'tekeningenboek.html'));
if (VERBOSE) {
  console.log('gewicht lade onder/boven (kg)', wLow.toFixed(1), wUp.toFixed(1), 'hoek', ANG.toFixed(1));
  console.log('low', JSON.stringify(kast.low), '\nup', JSON.stringify(kast.up));
  allSheets.forEach((s, i) => console.log('plaat', i + 1, s.mat, s.pct + '%', s.s.placed.map((q) => q.n).join(',')));
  console.log(pageSvgs.map((p) => p.fn).join('\n'));
}
