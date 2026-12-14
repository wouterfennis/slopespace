'use strict';
// Limits of the form fields for the website. The model stays the authority: the compartment range is found by asking
// the model which values it accepts, so the form never suggests a value the generator refuses.
const { THICKNESS, MIN_COMPARTMENT } = require('./constants');
const { makeGeometry, minFlatDepth } = require('./model/geometry');
const { buildModel } = require('./model');
const { validate, makeSettings } = require('./config');
const { createTranslator } = require('./i18n');

const translator = createTranslator('en'); // only to build the model; its texts are not shown

// Range of layout.lowerCompartmentHeight the cabinet leaves room for, without looking at the slides.
function geometricCompartmentRange(installation, flatDepth) {
  const { hasTop, cabinetHeight } = makeGeometry(installation, flatDepth);
  return [MIN_COMPARTMENT, cabinetHeight - (hasTop ? 2 : 1) * THICKNESS - MIN_COMPARTMENT];
}

function modelAccepts(config, lowerCompartmentHeight) {
  const candidate = { ...config, layout: { ...config.layout, lowerCompartmentHeight } };
  try {
    validate(candidate, translator);
    buildModel(makeSettings(candidate), translator);
    return true;
  } catch {
    return false;
  }
}

// Whole values of layout.lowerCompartmentHeight that the model accepts for the other values in config: [min, max].
// The accepted values form one range (a higher lower compartment only takes room from the upper drawer).
// Falls back to the geometric range when no value works (another field is the problem; its error says which).
function compartmentRange(config) {
  const [low, high] = geometricCompartmentRange(config.installation, config.ceiling.flatDepth);
  let min = Math.ceil(low);
  while (min <= high && !modelAccepts(config, min)) {
    min++;
  }
  if (min > high) {
    return [low, Math.max(low, Math.floor(high))];
  }
  let max = Math.floor(high);
  while (max > min && !modelAccepts(config, max)) {
    max--;
  }
  return [min, max];
}

module.exports = { minFlatDepth, compartmentRange, geometricCompartmentRange };
