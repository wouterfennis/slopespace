'use strict';
// Usage: node generate.js [dimensions.json] [outdir] [--verbose]
const fs = require('fs');
const path = require('path');
const { loadConfig, makeCfg } = require('./src/config');
const { buildModel } = require('./src/model');
const { makeRegister } = require('./src/page');
const sheetLayout = require('./src/sheet-layout');
const { writeOutput } = require('./src/output');

// The order of the sheets is the order in this list (followed by the sheet layouts).
const pageModules = [
  require('./src/pages/overview'),
  require('./src/pages/views'),
  require('./src/pages/section'),
  require('./src/pages/exploded-cabinet'),
  require('./src/pages/exploded-drawers'),
  require('./src/pages/parts'),
];

// Generates all sheets and files. Throws an Error for unusable dimensions.
function generate({ configFile, outDir, verbose = false }) {
  const cfg = makeCfg(loadConfig(configFile));
  const model = buildModel(cfg);
  const register = makeRegister();
  const ctx = { cfg, model, addPage: register.addPage };
  pageModules.forEach((pageModule) => pageModule(ctx));
  const nesting = sheetLayout(ctx);
  fs.mkdirSync(outDir, { recursive: true });
  writeOutput({ cfg, model, pages: register.pages, nesting, outDir, verbose });
}

function main(argv) {
  const verbose = argv.includes('--verbose');
  const args = argv.filter((a) => !a.startsWith('--'));
  try {
    generate({
      configFile: args[0] || path.join(__dirname, 'dimensions.json'),
      outDir: args[1] || path.join(__dirname, 'out'),
      verbose,
    });
  } catch (e) {
    // Errors about the dimensions are meant for the user: no stack trace.
    console.error('Fout: ' + e.message);
    if (process.env.DEBUG) console.error(e.stack);
    process.exit(1);
  }
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { generate };
