import type { Translator } from '../types.ts';

// File names of the generated output. The CSV files are always English; the book name follows the language.
const CSV_FILES = {
  cutList: 'cut-list.csv',
  sheetLayout: 'sheet-layout.csv',
  sawCuts: 'saw-cuts.csv',
  partsList: 'parts-list.csv',
};
const bookFile = (t: Translator) => t('book.file');
// The PDF has the name of the book, with .pdf.
const pdfFileName = (t: Translator) => bookFile(t).replace(/\.html$/, '.pdf');

export { CSV_FILES, bookFile, pdfFileName };
