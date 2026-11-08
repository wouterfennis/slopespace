'use strict';
// File names of the generated output. The CSV files are always English; the book name follows the language.
const CSV_FILES = {
  cutList: 'cut-list.csv',
  sheetLayout: 'sheet-layout.csv',
  sawCuts: 'saw-cuts.csv',
  partsList: 'parts-list.csv',
};
const bookFile = (t) => t('book.file');

module.exports = { CSV_FILES, bookFile };
