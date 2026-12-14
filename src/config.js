'use strict';
const fs = require('node:fs');
const { getAtPath } = require('./util');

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
function loadConfig(file, t) {
  const config = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  validate(config, t);
  return config;
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isFiniteNumber = (value) => Number.isFinite(value);

// A date in the form YYYY-MM-DD that exists in the calendar.
function isCalendarDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const date = new Date(text + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

// The input is an object with the required sections, and the optional sections (when present) are objects too.
function validateSections(config, t) {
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
function validate(config, t) {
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
  if (flatDepth >= config.installation.depth) {
    throw new Error(t('config.error.flatDepth'));
  }
}

// The validated input in the form the rest of the code uses.
function makeSettings(config) {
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

module.exports = { loadConfig, validate, makeSettings };
