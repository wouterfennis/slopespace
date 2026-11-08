'use strict';
// Kleine webserver rond de generator: formulier met maten -> tekeningenboek en bestanden.
// Geen afhankelijkheden, alleen Node.js.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { genereer } = require('../genereer');

const POORT = Number(process.env.PORT) || 3000;
const MAX_BODY = 10 * 1024;
const BEWAARTIJD_MS = 60 * 60 * 1000;
const WERKMAP = fs.mkdtempSync(path.join(os.tmpdir(), 'ladeblok-'));
const STANDAARD = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'maten.json'), 'utf8'));

// Formuliervelden: [groepnaam, [[pad in maten.json, label, hint], ...]]
const VELDEN = [
  [
    'Inbouwruimte',
    [
      ['inbouwruimte.breedte', 'Breedte', ''],
      ['inbouwruimte.hoogte', 'Hoogte', ''],
      ['inbouwruimte.diepte', 'Diepte', 'gemeten op de vloer, vanaf de voorkant'],
    ],
  ],
  [
    'Plafond en indeling',
    [
      ['plafond.vlakDiepte', 'Vlak plafond', 'hoe ver het plafond horizontaal naar achteren loopt'],
      ['indeling.hoogteOnderVak', 'Hoogte onderste vak', 'binnenmaat; het bovenste vak is de rest'],
    ],
  ],
  [
    'Kogelgeleiders',
    [
      ['geleiders.lengteOnder', 'Lengte onderste lade', ''],
      ['geleiders.lengteBoven', 'Lengte bovenste lade', 'door de dakhelling beperkt'],
      ['geleiders.speling', 'Speling per zijde', '13 mm voor 45 mm geleiders'],
    ],
  ],
  [
    'Plaatmateriaal',
    [
      ['plaat.lengte', 'Plaatlengte', ''],
      ['plaat.breedte', 'Plaatbreedte', ''],
      ['plaat.zaagbreedte', 'Zaagbreedte', ''],
    ],
  ],
];

const haal = (obj, pad) => pad.split('.').reduce((o, k) => o?.[k], obj);
function zet(obj, pad, waarde) {
  const delen = pad.split('.');
  const laatste = delen.pop();
  delen.reduce((o, k) => (o[k] ??= {}), obj)[laatste] = waarde;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function pagina(titel, inhoud) {
  return `<!doctype html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titel)}</title>
<style>
  :root { --bg:#fafaf7; --fg:#222; --muted:#666; --acc:#8a5a2b; --line:#d8d4c8; --card:#fff; --err:#b00020; }
  @media (prefers-color-scheme: dark) { :root { --bg:#1b1a17; --fg:#eee; --muted:#aaa; --acc:#d9a066; --line:#3a372f; --card:#25231f; --err:#ff6b81; } }
  * { box-sizing:border-box }
  body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.5 system-ui,sans-serif }
  main { max-width:44rem; margin:0 auto; padding:1.5rem 1rem 3rem }
  h1 { margin:.2rem 0 .3rem } h2 { font-size:1.05rem; margin:0 0 .6rem; color:var(--acc) }
  p.lead { color:var(--muted); margin-top:0 }
  fieldset { border:1px solid var(--line); background:var(--card); border-radius:8px; margin:0 0 1rem; padding:1rem }
  .rij { display:grid; grid-template-columns:1fr 7rem; gap:.2rem .8rem; align-items:center; margin-bottom:.6rem }
  .rij small { grid-column:1; color:var(--muted) }
  input { font:inherit; padding:.4rem; border:1px solid var(--line); border-radius:6px; background:var(--bg); color:var(--fg); width:100%; text-align:right }
  button, a.knop { font:inherit; background:var(--acc); color:#fff; border:0; border-radius:6px; padding:.6rem 1.2rem; cursor:pointer; text-decoration:none; display:inline-block }
  .fout { border:1px solid var(--err); color:var(--err); border-radius:8px; padding:.8rem 1rem; margin-bottom:1rem }
  ul.bestanden { columns:2; padding-left:1.1rem } a { color:var(--acc) } a.knop { color:#fff }
  footer { color:var(--muted); font-size:.85rem; margin-top:2rem }
  @media (max-width:30rem) { .rij { grid-template-columns:1fr 6rem } ul.bestanden { columns:1 } }
</style></head><body><main>${inhoud}
<footer>Tekeningen zijn niet fysiek getest. Bouw eerst één proefladebak en meet de inbouwruimte na vóór je zaagt. Gebruik op eigen risico (MIT-licentie).</footer>
</main></body></html>`;
}

function formulier(waarden, fout) {
  const groepen = VELDEN.map(([naam, velden]) => {
    const rijen = velden
      .map(
        ([pad, label, hint]) => `
      <label class="rij"><span>${esc(label)} (mm)</span>
        <input type="number" name="${pad}" value="${esc(haal(waarden, pad) ?? '')}" min="1" step="any" required inputmode="decimal">
        ${hint ? `<small>${esc(hint)}</small>` : ''}</label>`,
      )
      .join('');
    return `<fieldset><h2>${esc(naam)}</h2>${rijen}</fieldset>`;
  }).join('');
  return pagina(
    'Ladeblok knieschot',
    `
    <h1>Ladeblok knieschot</h1>
    <p class="lead">Werktekeningen voor een ladeblok met twee laden onder een schuin knieschot. Vul je maten in en krijg een compleet tekeningenboek met zaaglijst, stuklijst en plaatindeling.</p>
    ${fout ? `<div class="fout" role="alert">${esc(fout)}</div>` : ''}
    <form method="post" action="/genereer">${groepen}<button type="submit">Genereer tekeningen</button></form>`,
  );
}

function resultaat(id, bestanden) {
  const lijst = bestanden.map((f) => `<li><a href="/b/${id}/${encodeURIComponent(f)}">${esc(f)}</a></li>`).join('');
  return pagina(
    'Tekeningenboek',
    `
    <h1>Je tekeningen zijn klaar</h1>
    <p><a class="knop" href="/b/${id}/tekeningenboek.html">Open tekeningenboek</a> <a href="/">Andere maten</a></p>
    <p class="lead">Het boek is afdrukbaar op A3 liggend. Deze bestanden worden een uur bewaard.</p>
    <h2>Alle bestanden</h2><ul class="bestanden">${lijst}</ul>`,
  );
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.csv': 'text/csv; charset=utf-8' };
const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";

function stuur(res, status, type, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': CSP + "; form-action 'self'",
    ...extra,
  });
  res.end(body);
}
const html = (res, status, body) => stuur(res, status, 'text/html; charset=utf-8', body);

function leesBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > MAX_BODY) {
        reject(new Error('Aanvraag te groot'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function opruimen() {
  const grens = Date.now() - BEWAARTIJD_MS;
  for (const d of fs.readdirSync(WERKMAP)) {
    const p = path.join(WERKMAP, d);
    try {
      if (fs.statSync(p).mtimeMs < grens) fs.rmSync(p, { recursive: true, force: true });
    } catch {
      // Al weg of in gebruik: de volgende ronde probeert het opnieuw.
    }
  }
}

function genereerStil(opties) {
  const log = console.log;
  console.log = () => {};
  try {
    genereer(opties);
  } finally {
    console.log = log;
  }
}

async function behandel(req, res) {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && url.pathname === '/') return html(res, 200, formulier(STANDAARD));
  if (req.method === 'GET' && url.pathname === '/gezond') return stuur(res, 200, 'text/plain', 'ok');

  if (req.method === 'POST' && url.pathname === '/genereer') {
    const invoer = new URLSearchParams(await leesBody(req));
    const config = { project: { datum: new Date().toISOString().slice(0, 10) } };
    for (const [, velden] of VELDEN) for (const [pad] of velden) zet(config, pad, Number(invoer.get(pad)));
    const id = crypto.randomBytes(12).toString('hex');
    const map = path.join(WERKMAP, id);
    try {
      fs.mkdirSync(map);
      const cfgBestand = path.join(map, 'maten.json');
      fs.writeFileSync(cfgBestand, JSON.stringify(config));
      genereerStil({ cfgBestand, uitvoerMap: path.join(map, 'uitvoer') });
      return stuur(res, 303, 'text/plain', '', { Location: `/b/${id}/` });
    } catch (e) {
      fs.rmSync(map, { recursive: true, force: true });
      // Maatfouten van de generator zijn bedoeld voor de gebruiker.
      return html(res, 422, formulier(config, e.message));
    }
  }

  const m = /^\/b\/([0-9a-f]{24})\/(.*)$/.exec(url.pathname);
  if (req.method === 'GET' && m) {
    const uitvoer = path.join(WERKMAP, m[1], 'uitvoer');
    if (!fs.existsSync(uitvoer))
      return html(
        res,
        404,
        pagina(
          'Verlopen',
          '<h1>Niet gevonden</h1><p>Deze tekeningen zijn verlopen. <a href="/">Genereer ze opnieuw</a>.</p>',
        ),
      );
    const bestanden = fs.readdirSync(uitvoer).sort();
    const naam = decodeURIComponent(m[2]);
    if (!naam) return html(res, 200, resultaat(m[1], bestanden));
    if (!bestanden.includes(naam)) return html(res, 404, pagina('Niet gevonden', '<h1>Niet gevonden</h1>'));
    const ext = path.extname(naam);
    return stuur(res, 200, TYPES[ext] || 'application/octet-stream', fs.readFileSync(path.join(uitvoer, naam)), {
      'Content-Security-Policy': CSP,
      ...(ext === '.csv' ? { 'Content-Disposition': `attachment; filename="${naam}"` } : {}),
    });
  }
  html(res, 404, pagina('Niet gevonden', '<h1>Niet gevonden</h1><p><a href="/">Naar het formulier</a></p>'));
}

const server = http.createServer((req, res) => {
  behandel(req, res).catch((e) => {
    console.error(e);
    if (!res.headersSent) html(res, 500, pagina('Fout', '<h1>Er ging iets mis</h1><p><a href="/">Terug</a></p>'));
  });
});
setInterval(opruimen, 10 * 60 * 1000).unref();
server.listen(POORT, () => console.log(`Luistert op http://localhost:${POORT}`));
