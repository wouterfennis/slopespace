// The website: language choice (dropdown, cookie, browser language), generating, files per language, errors.
import test from 'node:test';
import assert from 'node:assert';
import { createServer, fromAcceptLanguage } from '../site/server.ts';
import { dimensions } from './helpers.ts';
import type { Change } from './helpers.ts';
import fs from 'node:fs';
import * as constants from '../src/constants.ts';
import { minFlatDepth, compartmentRange } from '../src/limits.ts';
import type { AddressInfo } from 'node:net';

interface Client {
  get: (path: string, headers?: Record<string, string>) => Promise<Response>;
  post: (path: string, body: string, headers?: Record<string, string>) => Promise<Response>;
}

// Form body for the default dimensions, with optional changes: formBody(['slides.lengthUpper', 500]).
function formBody(...changes: Change[]) {
  const config = dimensions(...changes);
  const fields = {
    'installation.width': config.installation.width,
    'installation.height': config.installation.height,
    'installation.depth': config.installation.depth,
    'ceiling.flatDepth': config.ceiling.flatDepth,
    'layout.lowerCompartmentHeight': config.layout.lowerCompartmentHeight,
    'slides.lengthLower': config.slides.lengthLower,
    'slides.lengthUpper': config.slides.lengthUpper,
    'slides.clearance': config.slides.clearance,
    'sheet.length': config.sheet.length,
    'sheet.width': config.sheet.width,
    'sheet.kerf': config.sheet.kerf,
  };
  return new URLSearchParams(Object.entries(fields).map(([key, value]) => [key, String(value)])).toString();
}

async function withServer(fn: (client: Client) => Promise<void>, options?: Parameters<typeof createServer>[0]) {
  const server = createServer(options);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const get: Client['get'] = (path, headers = {}) => fetch(base + path, { redirect: 'manual', headers });
  const post: Client['post'] = (path, body, headers = {}) =>
    fetch(base + path, {
      method: 'POST',
      redirect: 'manual',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers },
    });
  try {
    await fn({ get, post });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('fromAcceptLanguage picks the first supported language', () => {
  assert.strictEqual(fromAcceptLanguage('nl-NL,nl;q=0.9,en;q=0.8'), 'nl');
  assert.strictEqual(fromAcceptLanguage('fr-FR,fr;q=0.9,en;q=0.8'), 'en');
  assert.strictEqual(fromAcceptLanguage('fr-FR'), null);
  assert.strictEqual(fromAcceptLanguage(undefined), null);
});

test('form lists the fixed design values from constants, in both languages', async () => {
  await withServer(async ({ get }) => {
    const en = await (await get('/')).text();
    assert.match(en, /Fixed design values/);
    assert.match(en, new RegExp(`Thick plywood[^<]*</td><td>${constants.THICKNESS} mm`));
    assert.match(en, new RegExp(`ball-bearing slide[^<]*</td><td>${constants.SLIDE_HEIGHT} mm`));
    const nl = await (await get('/?lang=nl')).text();
    assert.match(nl, /Vaste ontwerpwaarden/);
    assert.match(nl, new RegExp(`Dun multiplex[^<]*</td><td>${constants.THICKNESS_9} mm`));
  });
});

test('form: English by default, dropdown with both languages, nonce-based CSP', async () => {
  await withServer(async ({ get }) => {
    const res = await get('/');
    const html = await res.text();
    assert.strictEqual(res.status, 200);
    assert.match(html, /<html lang="en">/);
    assert.match(html, /<h1>Slopespace<\/h1>/);
    assert.match(html, /<header><a class="brand" href="\/"><svg [^>]*aria-label="Slopespace"/);
    assert.match(html, /<option value="en" selected>English<\/option>/);
    assert.match(html, /<option value="nl">Nederlands<\/option>/);
    const csp = res.headers.get('content-security-policy')!;
    assert.match(csp, /script-src 'nonce-[\w+/=]+'/);
    assert.doesNotMatch(csp.match(/script-src[^;]*/)![0], /unsafe/);
  });
});

test('language: browser language, ?lang= (remembered in a cookie), cookie, unknown value ignored', async () => {
  await withServer(async ({ get }) => {
    assert.match(await (await get('/', { 'Accept-Language': 'nl-NL,nl;q=0.9' })).text(), /<html lang="nl">/);

    const asked = await get('/?lang=nl');
    assert.match(await asked.text(), /Slopespace/);
    assert.match(asked.headers.get('set-cookie')!, /^lang=nl;/);

    // the cookie wins over the browser language
    const cookie = await get('/', { Cookie: 'lang=nl', 'Accept-Language': 'en' });
    assert.match(await cookie.text(), /<html lang="nl">/);

    const unknown = await get('/?lang=xx', { Cookie: 'lang=nl' });
    assert.match(await unknown.text(), /<html lang="nl">/);
    assert.strictEqual(unknown.headers.get('set-cookie'), null);
  });
});

test('generate: result page and files per language, CSV always English', async () => {
  await withServer(async ({ get, post }) => {
    const created = await post('/generate', formBody());
    assert.strictEqual(created.status, 303);
    const location = created.headers.get('location')!;
    assert.match(location, /^\/b\/[0-9a-f]{24}\/$/);

    const en = await (await get(location, { Cookie: 'lang=en' })).text();
    assert.match(en, /Your drawings are ready/);
    assert.match(en, new RegExp(`${location}en/drawing-book\\.html`));
    const bookEn = await get(`${location}en/drawing-book.html`);
    assert.strictEqual(bookEn.status, 200);
    assert.match(await bookEn.text(), /Assembly sequence/);

    // the same result in the other language, without entering the dimensions again
    const nl = await (await get(`${location}?lang=nl`)).text();
    assert.match(nl, /Je tekeningen zijn klaar/);
    assert.match(nl, new RegExp(`${location}nl/tekeningenboek\\.html`));
    const bookNl = await get(`${location}nl/tekeningenboek.html`);
    assert.match(await bookNl.text(), /Montagevolgorde/);
    const svgNl = await get(`${location}nl/01-overzicht.svg`);
    assert.strictEqual(svgNl.headers.get('content-type'), 'image/svg+xml');

    const csv = await get(`${location}nl/cut-list.csv`);
    assert.match(csv.headers.get('content-disposition')!, /attachment/);
    const bytes = new Uint8Array(await csv.arrayBuffer());
    assert.deepStrictEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf], 'UTF-8 BOM for Excel');
    assert.match(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes), /^\uFEFFNo,Part,Quantity,/);
  });
});

test('bad dimensions: 422 with the message in the chosen language', async () => {
  await withServer(async ({ post }) => {
    const bad = formBody(['slides.lengthUpper', 500]);
    const en = await post('/generate', bad, { Cookie: 'lang=en' });
    assert.strictEqual(en.status, 422);
    assert.match(await en.text(), /is too long for the upper drawer/);
    const nl = await post('/generate', bad, { Cookie: 'lang=nl' });
    assert.strictEqual(nl.status, 422);
    assert.match(await nl.text(), /is te lang voor de bovenste lade/);
  });
});

test('not found: unknown result, unknown language, file outside the output', async () => {
  await withServer(async ({ get, post }) => {
    assert.strictEqual((await get('/b/000000000000000000000000/')).status, 404);
    assert.strictEqual((await get('/nope')).status, 404);
    const location = (await post('/generate', formBody())).headers.get('location')!;
    assert.strictEqual((await get(`${location}xx/cut-list.csv`)).status, 404);
    assert.strictEqual((await get(`${location}en/..%2Fdimensions.json`)).status, 404);
    assert.strictEqual((await get(`${location}en/does-not-exist.svg`)).status, 404);
  });
});

test('health check and oversized request', async () => {
  await withServer(async ({ get, post }) => {
    assert.strictEqual(await (await get('/health')).text(), 'ok');
    const tooLarge = await post('/generate', 'x='.padEnd(20000, 'a')).catch((e) => e);
    // either a clean 413 or the connection is closed because the body is rejected
    if (tooLarge instanceof Error) {
      assert.ok(tooLarge);
    } else {
      assert.strictEqual(tooLarge.status, 413);
    }
  });
});

// A fake renderer: writes a small file instead of starting a browser.
function fakePdf(calls: string[]) {
  return async ({ pdfFile }: { pdfFile: string }) => {
    calls.push(pdfFile);
    fs.writeFileSync(pdfFile, '%PDF-fake');
  };
}

test('PDF: download per language, rendered once and cached', async () => {
  const calls: string[] = [];
  await withServer(
    async ({ get, post }) => {
      const location = (await post('/generate', formBody())).headers.get('location')!;
      assert.match(await (await get(location, { Cookie: 'lang=en' })).text(), /Download PDF/);
      const first = await get(`${location}en/drawing-book.pdf`);
      assert.strictEqual(first.status, 200);
      assert.strictEqual(first.headers.get('content-type'), 'application/pdf');
      assert.match(first.headers.get('content-disposition')!, /attachment; filename="drawing-book\.pdf"/);
      assert.strictEqual(await first.text(), '%PDF-fake');
      await get(`${location}en/drawing-book.pdf`);
      assert.strictEqual(calls.length, 1, 'second request comes from the cache');
      assert.strictEqual((await get(`${location}nl/tekeningenboek.pdf`)).status, 200);
      assert.strictEqual(calls.length, 2);
    },
    { renderPdf: fakePdf(calls), chromium: '/fake/chromium' },
  );
});

test('PDF: no link or route without Chromium; failure gives 503', async () => {
  await withServer(
    async ({ get, post }) => {
      const location = (await post('/generate', formBody())).headers.get('location')!;
      assert.doesNotMatch(await (await get(location)).text(), /Download PDF/);
      assert.strictEqual((await get(`${location}en/drawing-book.pdf`)).status, 404);
    },
    { chromium: false },
  );
  await withServer(
    async ({ get, post }) => {
      const location = (await post('/generate', formBody())).headers.get('location')!;
      const res = await get(`${location}en/drawing-book.pdf`);
      assert.strictEqual(res.status, 503);
      assert.strictEqual(res.headers.get('retry-after'), '60');
      assert.match(await res.text(), /could not be created/);
    },
    {
      renderPdf: async () => {
        throw new Error('boom');
      },
      chromium: '/fake/chromium',
    },
  );
});

test('PDF: malformed percent-encoding in a file name gives 404, not 500', async () => {
  await withServer(async ({ get, post }) => {
    const location = (await post('/generate', formBody())).headers.get('location')!;
    assert.strictEqual((await get(`${location}en/%E0%A4%A`)).status, 404);
  });
});

test('PDF: rate limit says busy, not failed', async () => {
  await withServer(
    async ({ get, post }) => {
      for (let i = 0; i < 6; i++) {
        const location = (await post('/generate', formBody())).headers.get('location')!;
        assert.strictEqual((await get(`${location}en/drawing-book.pdf`)).status, 200);
      }
      const location = (await post('/generate', formBody())).headers.get('location')!;
      const res = await get(`${location}en/drawing-book.pdf`);
      assert.strictEqual(res.status, 503);
      assert.match(await res.text(), /Too many PDFs/);
    },
    {
      renderPdf: async ({ pdfFile }) => fs.writeFileSync(pdfFile, '%PDF-fake'),
      chromium: '/fake/chromium',
    },
  );
});

test('form shows the minimum flat ceiling and the compartment range, matching the model', async () => {
  const defaults = dimensions();
  const flatDepthMin = minFlatDepth(defaults.installation);
  const [compartmentMin, compartmentMax] = compartmentRange(defaults);
  await withServer(async ({ get, post }) => {
    const html = await (await get('/')).text();
    assert.ok(html.includes(`otherwise at least ${flatDepthMin} mm`), 'flat ceiling minimum in hint');
    assert.ok(html.includes(`between ${compartmentMin} and ${compartmentMax} mm`), 'compartment range in hint');
    assert.ok(html.includes(`min="${compartmentMin}" max="${compartmentMax}"`), 'range on the input');
    // The flat ceiling minimum is exact: one less is refused with an error that names it.
    const tooSmall = await post('/generate', formBody(['ceiling.flatDepth', flatDepthMin - 1]));
    assert.strictEqual(tooSmall.status, 422);
    assert.match(await tooSmall.text(), new RegExp(`at least ${flatDepthMin} mm`));
    // The compartment range is exact: both ends are accepted, one beyond either end is refused.
    for (const [value, status] of [
      [compartmentMin, 303],
      [compartmentMax, 303],
      [compartmentMin - 1, 422],
      [compartmentMax + 1, 422],
    ]) {
      const response = await post('/generate', formBody(['layout.lowerCompartmentHeight', value]));
      assert.strictEqual(response.status, status, `lowerCompartmentHeight ${value}`);
    }
  });
});

test('the compartment range follows the slides: a longer upper slide lowers the maximum', () => {
  const [, maxWithShortSlide] = compartmentRange(dimensions(['slides.lengthUpper', 250]));
  const [, maxWithLongSlide] = compartmentRange(dimensions(['slides.lengthUpper', 350]));
  assert.ok(maxWithLongSlide < maxWithShortSlide, `${maxWithLongSlide} < ${maxWithShortSlide}`);
});
