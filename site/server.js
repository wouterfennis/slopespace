'use strict';
// Small web server around the generator: form with dimensions -> drawing book and files.
// No dependencies, only Node.js.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { generate } = require('../generate');

const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY = 10 * 1024;
const RETENTION_MS = 60 * 60 * 1000;
const WORK_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ladeblok-'));
const DEFAULTS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dimensions.json'), 'utf8'));

// Form fields: [group name, [[key path in dimensions.json, label, hint], ...]]
const FIELDS = [
  [
    'Inbouwruimte',
    [
      ['installation.width', 'Breedte', ''],
      ['installation.height', 'Hoogte', ''],
      ['installation.depth', 'Diepte', 'gemeten op de vloer, vanaf de voorkant'],
    ],
  ],
  [
    'Plafond en indeling',
    [
      ['ceiling.flatDepth', 'Vlak plafond', 'hoe ver het plafond horizontaal naar achteren loopt'],
      ['layout.lowerCompartmentHeight', 'Hoogte onderste vak', 'binnenmaat; het bovenste vak is de rest'],
    ],
  ],
  [
    'Kogelgeleiders',
    [
      ['slides.lengthLower', 'Lengte onderste lade', ''],
      ['slides.lengthUpper', 'Lengte bovenste lade', 'door de dakhelling beperkt'],
      ['slides.clearance', 'Speling per zijde', '13 mm voor 45 mm geleiders'],
    ],
  ],
  [
    'Plaatmateriaal',
    [
      ['sheet.length', 'Plaatlengte', ''],
      ['sheet.width', 'Plaatbreedte', ''],
      ['sheet.kerf', 'Zaagbreedte', ''],
    ],
  ],
];

const getPath = (obj, keyPath) => keyPath.split('.').reduce((o, k) => o?.[k], obj);
function setPath(obj, keyPath, value) {
  const segments = keyPath.split('.');
  const last = segments.pop();
  segments.reduce((o, k) => (o[k] ??= {}), obj)[last] = value;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(title, content) {
  return `<!doctype html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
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
</style></head><body><main>${content}
<footer>Tekeningen zijn niet fysiek getest. Bouw eerst één proefladebak en meet de inbouwruimte na vóór je zaagt. Gebruik op eigen risico (MIT-licentie).</footer>
</main></body></html>`;
}

function form(values, errorMessage) {
  const groups = FIELDS.map(([name, fields]) => {
    const rows = fields
      .map(
        ([keyPath, label, hint]) => `
      <label class="rij"><span>${esc(label)} (mm)</span>
        <input type="number" name="${keyPath}" value="${esc(getPath(values, keyPath) ?? '')}" min="1" step="any" required inputmode="decimal">
        ${hint ? `<small>${esc(hint)}</small>` : ''}</label>`,
      )
      .join('');
    return `<fieldset><h2>${esc(name)}</h2>${rows}</fieldset>`;
  }).join('');
  return page(
    'Ladeblok knieschot',
    `
    <h1>Ladeblok knieschot</h1>
    <p class="lead">Werktekeningen voor een ladeblok met twee laden onder een schuin knieschot. Vul je maten in en krijg een compleet tekeningenboek met zaaglijst, stuklijst en plaatindeling.</p>
    ${errorMessage ? `<div class="fout" role="alert">${esc(errorMessage)}</div>` : ''}
    <form method="post" action="/genereer">${groups}<button type="submit">Genereer tekeningen</button></form>`,
  );
}

function result(id, files) {
  const list = files.map((f) => `<li><a href="/b/${id}/${encodeURIComponent(f)}">${esc(f)}</a></li>`).join('');
  return page(
    'Tekeningenboek',
    `
    <h1>Je tekeningen zijn klaar</h1>
    <p><a class="knop" href="/b/${id}/tekeningenboek.html">Open tekeningenboek</a> <a href="/">Andere maten</a></p>
    <p class="lead">Het boek is afdrukbaar op A3 liggend. Deze bestanden worden een uur bewaard.</p>
    <h2>Alle bestanden</h2><ul class="bestanden">${list}</ul>`,
  );
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.csv': 'text/csv; charset=utf-8' };
const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";

function send(res, status, type, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': CSP + "; form-action 'self'",
    ...extra,
  });
  res.end(body);
}
const html = (res, status, body) => send(res, status, 'text/html; charset=utf-8', body);

function readBody(req) {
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

function cleanUp() {
  const cutoff = Date.now() - RETENTION_MS;
  for (const d of fs.readdirSync(WORK_DIR)) {
    const p = path.join(WORK_DIR, d);
    try {
      if (fs.statSync(p).mtimeMs < cutoff) fs.rmSync(p, { recursive: true, force: true });
    } catch {
      // Already gone or in use: the next round tries again.
    }
  }
}

function generateQuietly(options) {
  const log = console.log;
  console.log = () => {};
  try {
    generate(options);
  } finally {
    console.log = log;
  }
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && url.pathname === '/') return html(res, 200, form(DEFAULTS));
  if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, 'text/plain', 'ok');

  if (req.method === 'POST' && url.pathname === '/genereer') {
    const input = new URLSearchParams(await readBody(req));
    const config = { project: { date: new Date().toISOString().slice(0, 10) } };
    for (const [, fields] of FIELDS)
      for (const [keyPath] of fields) setPath(config, keyPath, Number(input.get(keyPath)));
    const id = crypto.randomBytes(12).toString('hex');
    const map = path.join(WORK_DIR, id);
    try {
      fs.mkdirSync(map);
      const configFile = path.join(map, 'dimensions.json');
      fs.writeFileSync(configFile, JSON.stringify(config));
      generateQuietly({ configFile, outDir: path.join(map, 'out') });
      return send(res, 303, 'text/plain', '', { Location: `/b/${id}/` });
    } catch (e) {
      fs.rmSync(map, { recursive: true, force: true });
      // Dimension errors from the generator are meant for the user.
      return html(res, 422, form(config, e.message));
    }
  }

  const m = /^\/b\/([0-9a-f]{24})\/(.*)$/.exec(url.pathname);
  if (req.method === 'GET' && m) {
    const output = path.join(WORK_DIR, m[1], 'out');
    if (!fs.existsSync(output))
      return html(
        res,
        404,
        page(
          'Verlopen',
          '<h1>Niet gevonden</h1><p>Deze tekeningen zijn verlopen. <a href="/">Genereer ze opnieuw</a>.</p>',
        ),
      );
    const files = fs.readdirSync(output).sort();
    const name = decodeURIComponent(m[2]);
    if (!name) return html(res, 200, result(m[1], files));
    if (!files.includes(name)) return html(res, 404, page('Niet gevonden', '<h1>Niet gevonden</h1>'));
    const ext = path.extname(name);
    return send(res, 200, TYPES[ext] || 'application/octet-stream', fs.readFileSync(path.join(output, name)), {
      'Content-Security-Policy': CSP,
      ...(ext === '.csv' ? { 'Content-Disposition': `attachment; filename="${name}"` } : {}),
    });
  }
  html(res, 404, page('Niet gevonden', '<h1>Niet gevonden</h1><p><a href="/">Naar het formulier</a></p>'));
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    console.error(e);
    if (!res.headersSent) html(res, 500, page('Fout', '<h1>Er ging iets mis</h1><p><a href="/">Terug</a></p>'));
  });
});
setInterval(cleanUp, 10 * 60 * 1000).unref();
server.listen(PORT, () => console.log(`Luistert op http://localhost:${PORT}`));
