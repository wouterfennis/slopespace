import fs from 'node:fs';
import { getAtPath } from './util.ts';
import type { Tree } from './util.ts';
import type { Dimensions, Settings, Translator } from './types.ts';

const REQUIRED_SECTIONS = ['installation', 'ceiling', 'layout', 'slides', 'sheet'];
const OPTIONAL_SECTIONS = ['project', 'drawers'];
const POSITIVE_FIELDS = [
  'installation.width',
  'installation.height',
  'installation.depth',
  'layout.lowerCompartmentHeight',
  'slides.lengthLower',
  'slides.lengthUpper',
  'slides.clearance',
  'sheet.length',
  'sheet.width',
  'sheet.kerf',
];

// Reads and validates the dimensions file. Writes nothing and does not read process.argv.
function loadConfig(file: string, t: Translator): Dimensions {
  const config: unknown = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  validate(config, t);
  return config;
}

const isObject = (value: unknown): value is Tree =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isFiniteNumber = (value: unknown): value is number => Number.isFinite(value);

// A date in the form YYYY-MM-DD that exists in the calendar.
function isCalendarDate(text: unknown): text is string {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

// The input is an object with the required sections, and the optional sections (when present) are objects too.
// Afterwards the required sections are objects; an optional one is an object or undefined.
function validateSections(config: unknown, t: Translator): asserts config is { [section: string]: Tree } {
  if (!isObject(config)) {
    throw new Error(t('config.error.notObject'));
  }
  for (const section of REQUIRED_SECTIONS) {
    if (!isObject(config[section])) {
      throw new Error(t('config.error.section', { section }));
    }
  }
  for (const section of OPTIONAL_SECTIONS) {
    if (config[section] !== undefined && !isObject(config[section])) {
      throw new Error(t('config.error.section', { section }));
    }
  }
}

// Checks the form of the input. Checks that need the geometry (does it fit?) are in the model.
// The only place where unknown input becomes Dimensions: code after this trusts the input.
function validate(config: unknown, t: Translator): asserts config is Dimensions {
  validateSections(config, t);
  for (const keyPath of POSITIVE_FIELDS) {
    const value = getAtPath(config, keyPath);
    if (!isFiniteNumber(value) || value <= 0) {
      throw new Error(t('config.error.missing', { keyPath }));
    }
  }
  const flatDepth = config.ceiling.flatDepth; // 0 = no flat ceiling
  if (!isFiniteNumber(flatDepth) || flatDepth < 0) {
    throw new Error(t('config.error.nonNegative', { keyPath: 'ceiling.flatDepth' }));
  }
  if (config.drawers?.battens !== undefined && typeof config.drawers.battens !== 'boolean') {
    throw new Error(t('config.error.battens'));
  }
  if (config.project?.date !== undefined && !isCalendarDate(config.project.date)) {
    throw new Error(t('config.error.date'));
  }
  // installation.depth is a positive number: checked with POSITIVE_FIELDS above.
  if (flatDepth >= (config.installation.depth as number)) {
    throw new Error(t('config.error.flatDepth'));
  }
}

// The validated input in the form the rest of the code uses.
function makeSettings(config: Dimensions): Settings {
  return {
    config,
    installation: { ...config.installation },
    flatDepth: config.ceiling.flatDepth,
    slideLengthLower: config.slides.lengthLower,
    slideLengthUpper: config.slides.lengthUpper,
    slideClearance: config.slides.clearance,
    sheetLength: config.sheet.length,
    sheetWidth: config.sheet.width,
    kerf: config.sheet.kerf,
    battens: config.drawers?.battens === true, // stiffening battens on the drawer bottoms (default: none)
    // Date in the sheet frame: from dimensions.json (project.date), otherwise today.
    date: config.project?.date || new Date().toISOString().slice(0, 10),
  };
}

export { loadConfig, validate, makeSettings };
