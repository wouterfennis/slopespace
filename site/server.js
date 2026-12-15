'use strict';
// Small web server around the generator: form with dimensions -> drawing book and files.
// The language (English or Dutch) is chosen with a dropdown. No dependencies, only Node.js.
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { generate } = require('../generate');
const constants = require('../src/constants');
const { minFlatDepth, compartmentRange } = require('../src/limits');
const { getAtPath, setAtPath } = require('../src/util');
const { createTranslator, LOCALES, DEFAULT_LOCALE } = require('../src/i18n');
const { renderPdf: defaultRenderPdf, findChromium } = require('../src/output/pdf');
const { pdfFileName, bookFile } = require('../src/output/files');
const { inlineMark } = require('../src/logo');

const MAX_BODY = 10 * 1024;
const RETENTION_MS = 60 * 60 * 1000;
// Rendering a PDF is heavy: one at a time, and at most this many new renders per minute.
const PDF_PER_MINUTE = 6;
const DEFAULTS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dimensions.json'), 'utf8'));

// Names of the languages, shown in their own language in the dropdown.
const LANGUAGE_NAMES = { en: 'English', nl: 'Nederlands' };

// Form fields: [group label key, [[key path in dimensions.json, label key, hint key or null], ...]]
const FIELDS = [
  [
    'site.group.room',
    [
      ['installation.width', 'site.field.roomWidth', null],
      ['installation.height', 'site.field.roomHeight', null],
      ['installation.depth', 'site.field.roomDepth', 'site.hint.roomDepth'],
    ],
  ],
  [
    'site.group.ceiling',
    [
      ['ceiling.flatDepth', 'site.field.flatDepth', 'site.hint.flatDepth'],
      ['layout.lowerCompartmentHeight', 'site.field.lowerCompartment', 'site.hint.lowerCompartment'],
    ],
  ],
  [
    'site.group.slides',
    [
      ['slides.lengthLower', 'site.field.slideLower', null],
      ['slides.lengthUpper', 'site.field.slideUpper', 'site.hint.slideUpper'],
      ['slides.clearance', 'site.field.clearance', 'site.hint.clearance'],
    ],
  ],
  [
    'site.group.sheets',
    [
      ['sheet.length', 'site.field.sheetLength', null],
      ['sheet.width', 'site.field.sheetWidth', null],
      ['sheet.kerf', 'site.field.kerf', null],
    ],
  ],
];

// Fixed design values shown (read-only) under the form: [label key, value with unit]. Read from src/constants.js.
const FIXED = [
  ['site.fixed.thick', `${constants.THICKNESS} mm`],
  ['site.fixed.thin', `${constants.THICKNESS_9} mm`],
  ['site.fixed.sideClearance', `${constants.SIDE_CLEARANCE} mm`],
  ['site.fixed.heightClearance', `${constants.HEIGHT_CLEARANCE} mm`],
  ['site.fixed.frontPanel', `${constants.FRONT_THICKNESS} mm`],
  ['site.fixed.grooveDepth', `${constants.GROOVE_DEPTH} mm`],
  ['site.fixed.grooveOffset', `${constants.GROOVE_OFFSET} mm`],
  ['site.fixed.backPanel', `${constants.BACK_PANEL_CLEARANCE} mm`],
  ['site.fixed.frontGap', `${constants.GAP} mm`],
  ['site.fixed.slideHeight', `${constants.SLIDE_HEIGHT} mm`],
  ['site.fixed.drawerBottom', `${constants.DRAWER_CLEARANCE_BOTTOM} mm`],
  ['site.fixed.drawerTop', `${constants.DRAWER_CLEARANCE_TOP} mm`],
  ['site.fixed.drawerSide', `${constants.DRAWER_SIDE_CLEARANCE} mm`],
  ['site.fixed.handle', `${constants.HANDLE_SPACING} mm`],
  ['site.fixed.screws', `${constants.SCREW_PITCH} mm`],
  ['site.fixed.density', `${constants.DENSITY} kg/m³`],
  ['site.fixed.contents', `${constants.ASSUMED_CONTENTS_KG.join(' / ')} kg`],
];

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (character) => `&#${character.codePointAt(0)};`);

// The element of `list` that equals `value`, or undefined. Callers use the returned element, so a value from the
// request is only compared, never used itself (in a path, header or page).
function pick(list, value) {
  const index = list.indexOf(value);
  return index === -1 ? undefined : list[index];
}

// A decoded URL path segment, or undefined when it is not valid percent-encoding.
function decodeName(encoded) {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return undefined;
  }
}

// ---------- language ----------

function parseCookies(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator > 0) {
      cookies[part.slice(0, separator).trim()] = part.slice(separator + 1).trim();
    }
  }
  return cookies;
}

// First supported language in an Accept-Language header, e.g. "nl-NL,nl;q=0.9,en;q=0.8".
function fromAcceptLanguage(header = '') {
  for (const entry of header.split(',')) {
    const code = entry.split(';')[0].trim().toLowerCase().split('-')[0];
    const locale = pick(LOCALES, code);
    if (locale) {
      return locale;
    }
  }
  return null;
}

// Order of choice: ?lang= (also remembered in a cookie), cookie, browser language, default.
function chooseLocale(req, url) {
  const asked = pick(LOCALES, url.searchParams.get('lang'));
  if (asked) {
    return { locale: asked, setCookie: true };
  }
  const cookie = pick(LOCALES, parseCookies(req.headers.cookie).lang);
  if (cookie) {
    return { locale: cookie, setCookie: false };
  }
  return { locale: fromAcceptLanguage(req.headers['accept-language']) || DEFAULT_LOCALE, setCookie: false };
}

// ---------- pages ----------

const STYLE = `
  :root { --bg:#fafaf7; --fg:#222; --muted:#666; --acc:#8a5a2b; --line:#d8d4c8; --card:#fff; --err:#b00020; }
  @media (prefers-color-scheme: dark) { :root { --bg:#1b1a17; --fg:#eee; --muted:#aaa; --acc:#d9a066; --line:#3a372f; --card:#25231f; --err:#ff6b81; } }
  * { box-sizing:border-box }
  body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.5 system-ui,sans-serif }
  main { max-width:44rem; margin:0 auto; padding:1.5rem 1rem 3rem }
  h1 { margin:.2rem 0 .3rem } h2 { font-size:1.05rem; margin:0 0 .6rem; color:var(--acc) }
  p.lead { color:var(--muted); margin-top:0 }
  header { display:flex; justify-content:space-between; align-items:center }
  header a.brand { display:flex }
  header form { display:flex; gap:.5rem; align-items:center; color:var(--muted) }
  select { font:inherit; padding:.3rem; border:1px solid var(--line); border-radius:6px; background:var(--card); color:var(--fg) }
  fieldset { border:1px solid var(--line); background:var(--card); border-radius:8px; margin:0 0 1rem; padding:1rem }
  .row { display:grid; grid-template-columns:1fr 7rem; gap:.2rem .8rem; align-items:center; margin-bottom:.6rem }
  .row small { grid-column:1; color:var(--muted) }
  input { font:inherit; padding:.4rem; border:1px solid var(--line); border-radius:6px; background:var(--bg); color:var(--fg); width:100%; text-align:right }
  button, a.button { font:inherit; background:var(--acc); color:#fff; border:0; border-radius:6px; padding:.6rem 1.2rem; cursor:pointer; text-decoration:none; display:inline-block }
  .error { border:1px solid var(--err); color:var(--err); border-radius:8px; padding:.8rem 1rem; margin-bottom:1rem }
  ul.files { columns:2; padding-left:1.1rem } a { color:var(--acc) } a.button { color:#fff }
  table { width:100%; border-collapse:collapse } td { padding:.25rem 0; border-top:1px solid var(--line) }
  td + td { text-align:right; white-space:nowrap; padding-left:1rem }
  label.check { display:flex; gap:.5rem; align-items:center } label.check input { width:auto }
  fieldset > small { color:var(--muted); display:block }
  fieldset.fixed p.lead { margin:0 0 .6rem; font-size:.9rem }
  footer { color:var(--muted); font-size:.85rem; margin-top:2rem }
  @media (max-width:30rem) { .row { grid-template-columns:1fr 6rem } ul.files { columns:1 } }
`;

// langAction: where the language dropdown sends its choice (the same page, as ?lang=xx).
function page(t, nonce, title, content, langAction) {
  const options = LOCALES.map(
    (code) =>
      `<option value="${code}"${code === t.locale ? ' selected' : ''}>${escapeHtml(LANGUAGE_NAMES[code])}</option>`,
  ).join('');
  return `<!doctype html>
<html lang="${t.locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style></head><body><main>
<header><a class="brand" href="/">${inlineMark(escapeHtml(t('site.title')))}</a><form method="get" action="${escapeHtml(langAction)}"><label for="lang">${escapeHtml(t('site.language'))}</label>
<select id="lang" name="lang">${options}</select><noscript><button type="submit">OK</button></noscript></form></header>
${content}
<footer>${escapeHtml(t('site.disclaimer'))}</footer>
</main>
<script nonce="${nonce}">document.getElementById('lang').addEventListener('change', function () { this.form.submit(); });</script>
</body></html>`;
}

// Limits and hint values for the form, from the values shown; the defaults where those are unusable. The page is
// static, so these follow the values as they were when the page was made.
function limitsFor(values) {
  const usable = structuredClone(DEFAULTS);
  for (const [, fields] of FIELDS) {
    for (const [keyPath] of fields) {
      const value = getAtPath(values, keyPath);
      const allowsZero = keyPath === 'ceiling.flatDepth';
      if (Number.isFinite(value) && (value > 0 || (allowsZero && value === 0))) {
        setAtPath(usable, keyPath, value);
      }
    }
  }
  if (usable.ceiling.flatDepth >= usable.installation.depth) {
    usable.ceiling.flatDepth = 0;
  }
  const [compartmentMin, compartmentMax] = compartmentRange(usable);
  return {
    flatDepthMin: minFlatDepth(usable.installation),
    compartmentMin,
    compartmentMax,
    thickness: constants.THICKNESS_9,
    clearance: DEFAULTS.slides.clearance,
    slideHeight: constants.SLIDE_HEIGHT,
  };
}

function formPage(t, nonce, values, errorMessage) {
  const battens = getAtPath(values, 'drawers.battens') === true;
  const limits = limitsFor(values);
  const ranges = { 'layout.lowerCompartmentHeight': [limits.compartmentMin, limits.compartmentMax] };
  const groups = FIELDS.map(([groupKey, fields]) => {
    const rows = fields.map(([keyPath, labelKey, hintKey]) => {
      const min = ranges[keyPath]?.[0] ?? (keyPath === 'ceiling.flatDepth' ? 0 : 1);
      const max = ranges[keyPath] ? ` max="${ranges[keyPath][1]}"` : '';
      const hint = hintKey ? `<small>${escapeHtml(t(hintKey, limits))}</small>` : '';
      return `
      <label class="row"><span>${escapeHtml(t(labelKey))} (mm)</span>
        <input type="number" name="${keyPath}" value="${escapeHtml(getAtPath(values, keyPath) ?? '')}" min="${min}"${max} step="any" required inputmode="decimal">
        ${hint}</label>`;
    });
    return `<fieldset><h2>${escapeHtml(t(groupKey))}</h2>${rows.join('')}</fieldset>`;
  }).join('');
  const drawers = `<fieldset><h2>${escapeHtml(t('site.group.drawers'))}</h2><label class="check"><input type="checkbox" name="drawers.battens"${battens ? ' checked' : ''}> <span>${escapeHtml(t('site.field.battens'))}</span></label><small>${escapeHtml(t('site.hint.battens', limits))}</small></fieldset>`;
  const fixedRows = FIXED.map(
    ([labelKey, value]) => `<tr><td>${escapeHtml(t(labelKey))}</td><td>${escapeHtml(value)}</td></tr>`,
  ).join('');
  const fixed = `<fieldset class="fixed"><h2>${escapeHtml(t('site.group.fixed'))}</h2><p class="lead">${escapeHtml(t('site.fixed.intro'))}</p><table>${fixedRows}</table></fieldset>`;
  return page(
    t,
    nonce,
    t('site.title'),
    `
    <h1>${escapeHtml(t('site.title'))}</h1>
    <p class="lead">${escapeHtml(t('site.intro'))}</p>
    ${errorMessage ? `<div class="error" role="alert">${escapeHtml(errorMessage)}</div>` : ''}
    <form method="post" action="/generate">${groups}${drawers}${fixed}<button type="submit">${escapeHtml(t('site.submit'))}</button></form>`,
    '/',
  );
}

function resultPage(t, nonce, id, files, bookName, withPdf) {
  const list = files
    .map((file) => `<li><a href="/b/${id}/${t.locale}/${encodeURIComponent(file)}">${escapeHtml(file)}</a></li>`)
    .join('');
  const pdfLink = withPdf
    ? ` <a class="button" href="/b/${id}/${t.locale}/${encodeURIComponent(pdfFileName(t))}">${escapeHtml(t('site.result.pdf'))}</a>`
    : '';
  return page(
    t,
    nonce,
    t('site.result.title'),
    `
    <h1>${escapeHtml(t('site.result.heading'))}</h1>
    <p><a class="button" href="/b/${id}/${t.locale}/${encodeURIComponent(bookName)}">${escapeHtml(t('site.result.open'))}</a>${pdfLink} <a href="/">${escapeHtml(t('site.result.other'))}</a></p>
    <p class="lead">${escapeHtml(t('site.result.lead'))}</p>
    <h2>${escapeHtml(t('site.result.files'))}</h2><ul class="files">${list}</ul>`,
    `/b/${id}/`,
  );
}

const notFoundPage = (t, nonce) =>
  page(
    t,
    nonce,
    t('site.notFound'),
    `<h1>${escapeHtml(t('site.notFound'))}</h1><p><a href="/">${escapeHtml(t('site.toForm'))}</a></p>`,
    '/',
  );

const expiredPage = (t, nonce) =>
  page(
    t,
    nonce,
    t('site.expired.title'),
    `<h1>${escapeHtml(t('site.notFound'))}</h1><p>${escapeHtml(t('site.expired.text'))} <a href="/">${escapeHtml(t('site.expired.again'))}</a></p>`,
    '/',
  );

// ---------- http ----------

const TYPES = {
  '.pdf': 'application/pdf',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.csv': 'text/csv; charset=utf-8',
};
const RESULT_PATH = /^\/b\/([0-9a-f]{24})\/(?:([a-z]{2})\/(.*))?$/;
const langCookie = (locale) => `lang=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
const FILE_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";

function send(res, status, type, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(body);
}

// HTML page with a nonce-based Content-Security-Policy (the only script is the dropdown handler).
function sendPage(res, status, build, locale, setCookie) {
  const nonce = crypto.randomBytes(16).toString('base64');
  const headers = {
    'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; form-action 'self'; base-uri 'none'`,
  };
  if (setCookie) {
    headers['Set-Cookie'] = langCookie(locale);
  }
  send(res, status, 'text/html; charset=utf-8', build(createTranslator(locale), nonce), headers);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > MAX_BODY) {
        reject(Object.assign(new Error('Request too large'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

// renderPdf and chromium can be replaced (tests); chromium: false means no PDF support.
function createServer({
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-')),
  renderPdf = defaultRenderPdf,
  chromium = findChromium(),
} = {}) {
  let pdfQueue = Promise.resolve();
  let pdfStarts = [];
  function cleanUp() {
    const cutoff = Date.now() - RETENTION_MS;
    for (const entry of fs.readdirSync(workDir)) {
      const resultDir = path.join(workDir, entry);
      try {
        if (fs.statSync(resultDir).mtimeMs < cutoff) {
          fs.rmSync(resultDir, { recursive: true, force: true });
        }
      } catch {
        // Already gone or in use: the next round tries again.
      }
    }
  }

  // Output of one result in one language, generated on first request.
  function ensureGenerated(id, locale) {
    const outDir = path.join(workDir, id, 'out', locale);
    if (!fs.existsSync(outDir)) {
      generate({ configFile: path.join(workDir, id, 'dimensions.json'), outDir, locale, quiet: true });
    }
    return outDir;
  }

  // PDF of one result in one language: made on first request, then served from the result folder.
  // Returns null when too many PDFs were started in the last minute; throws when rendering failed.
  async function ensurePdf(id, locale) {
    const outDir = ensureGenerated(id, locale);
    const t = createTranslator(locale);
    const pdfFile = path.join(outDir, pdfFileName(t));
    if (fs.existsSync(pdfFile)) {
      return pdfFile;
    }
    const now = Date.now();
    pdfStarts = pdfStarts.filter((start) => now - start < 60 * 1000);
    if (pdfStarts.length >= PDF_PER_MINUTE) {
      return null;
    }
    pdfStarts.push(now);
    const job = pdfQueue.then(async () => {
      if (fs.existsSync(pdfFile)) {
        return;
      }
      await renderPdf({ htmlFile: path.join(outDir, bookFile(t)), pdfFile, t, chromium });
    });
    pdfQueue = job.catch(() => {});
    try {
      await job;
    } catch (error) {
      console.error(error.message);
      throw error;
    }
    return pdfFile;
  }

  // Folder name of an existing result. It comes from the listing of the work folder, so a value from the request
  // never becomes part of a path.
  function findResult(requestedId) {
    const id = pick(fs.readdirSync(workDir), requestedId);
    return id && fs.existsSync(path.join(workDir, id, 'dimensions.json')) ? id : undefined;
  }

  async function createResult(req, res, html, locale, setCookie) {
    const input = new URLSearchParams(await readBody(req));
    const config = { project: { date: new Date().toISOString().slice(0, 10) } };
    for (const [, fields] of FIELDS) {
      for (const [keyPath] of fields) {
        setAtPath(config, keyPath, Number(input.get(keyPath)));
      }
    }
    config.drawers = { battens: input.get('drawers.battens') === 'on' };
    const id = crypto.randomBytes(12).toString('hex');
    const dir = path.join(workDir, id);
    try {
      fs.mkdirSync(dir);
      fs.writeFileSync(path.join(dir, 'dimensions.json'), JSON.stringify(config));
      ensureGenerated(id, locale);
      const headers = { Location: `/b/${id}/` };
      if (setCookie) {
        headers['Set-Cookie'] = langCookie(locale);
      }
      return send(res, 303, 'text/plain', '', headers);
    } catch (error) {
      fs.rmSync(dir, { recursive: true, force: true });
      // Dimension errors from the generator are meant for the user (already in the chosen language).
      return html(422, (t, nonce) => formPage(t, nonce, config, error.message));
    }
  }

  async function servePdf(res, id, fileLocale, locale) {
    let pdfFile;
    let failed;
    try {
      pdfFile = await ensurePdf(id, fileLocale);
    } catch {
      failed = true;
    }
    if (!pdfFile) {
      return send(
        res,
        503,
        'text/plain; charset=utf-8',
        createTranslator(locale)(failed ? 'site.result.pdfFailed' : 'site.result.pdfBusy'),
        { 'Retry-After': '60' },
      );
    }
    return send(res, 200, TYPES['.pdf'], fs.readFileSync(pdfFile), {
      'Content-Security-Policy': FILE_CSP,
      'Content-Disposition': `attachment; filename="${path.basename(pdfFile)}"`,
    });
  }

  function serveFile(res, html, id, fileLocale, requestedName) {
    const outDir = ensureGenerated(id, fileLocale);
    // The name comes from the listing of the output folder, not from the request.
    const name = pick(fs.readdirSync(outDir), requestedName);
    if (!name) {
      return html(404, notFoundPage);
    }
    const ext = path.extname(name);
    return send(res, 200, TYPES[ext] || 'application/octet-stream', fs.readFileSync(path.join(outDir, name)), {
      'Content-Security-Policy': FILE_CSP,
      ...(ext === '.csv' ? { 'Content-Disposition': `attachment; filename="${name}"` } : {}),
    });
  }

  // /b/<id>/ is the result page, /b/<id>/<language>/<file> one generated file.
  async function serveResult(res, html, locale, [, requestedId, requestedLocale, encodedName]) {
    const id = findResult(requestedId);
    if (!id) {
      return html(404, expiredPage);
    }
    if (requestedLocale === undefined) {
      const files = fs.readdirSync(ensureGenerated(id, locale)).sort();
      const bookName = createTranslator(locale)('book.file');
      return html(200, (t, nonce) => resultPage(t, nonce, id, files, bookName, Boolean(chromium)));
    }
    const fileLocale = pick(LOCALES, requestedLocale);
    const name = decodeName(encodedName);
    if (!fileLocale || name === undefined) {
      return html(404, notFoundPage);
    }
    if (chromium && name === pdfFileName(createTranslator(fileLocale))) {
      return servePdf(res, id, fileLocale, locale);
    }
    return serveFile(res, html, id, fileLocale, name);
  }

  async function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    const { locale, setCookie } = chooseLocale(req, url);
    const html = (status, build) => sendPage(res, status, build, locale, setCookie);

    if (req.method === 'POST' && url.pathname === '/generate') {
      return createResult(req, res, html, locale, setCookie);
    }
    if (req.method === 'GET') {
      if (url.pathname === '/health') {
        return send(res, 200, 'text/plain', 'ok');
      }
      if (url.pathname === '/') {
        return html(200, (t, nonce) => formPage(t, nonce, DEFAULTS));
      }
      const match = RESULT_PATH.exec(url.pathname);
      if (match) {
        return serveResult(res, html, locale, match);
      }
    }
    html(404, notFoundPage);
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      if (!res.headersSent) {
        const t = createTranslator(chooseLocale(req, new URL(req.url, 'http://x')).locale);
        send(res, error.status || 500, 'text/plain; charset=utf-8', error.status ? error.message : t('site.error'));
      }
      if (!error.status) {
        console.error(error);
      }
    });
  });
  const timer = setInterval(cleanUp, 10 * 60 * 1000);
  timer.unref();
  server.on('close', () => {
    clearInterval(timer);
    fs.rmSync(workDir, { recursive: true, force: true });
  });
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => console.log(`Listening on http://localhost:${port}`));
}

module.exports = { createServer, chooseLocale, fromAcceptLanguage };
