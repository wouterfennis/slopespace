import { THICKNESS, THICKNESS_9 } from './constants.ts';
import type { Svg } from './svg.ts';
import type { AddPage, Page, Translator } from './types.ts';
// ================= page frame =================
const PAGE_WIDTH = 1485;
const PAGE_HEIGHT = 1050;
// Register of sheets: every sheet module calls addPage; the order of the calls is the order in the book.
function makeRegister() {
  const pages: Page[] = [];
  const addPage: AddPage = (title, scale, draw) => {
    pages.push({ title, scale, draw });
  };
  return { pages, addPage };
}
// Border and title block of a drawing sheet.
function frame(svg: Svg, title: string, scale: string, pageNumber: number, total: number, date: string, t: Translator) {
  svg.rect(12, 12, PAGE_WIDTH - 24, PAGE_HEIGHT - 24, { strokeWidth: 1.5 });
  const blockWidth = 440;
  const blockHeight = 66;
  const blockX = PAGE_WIDTH - 12 - blockWidth;
  const blockY = PAGE_HEIGHT - 12 - blockHeight;
  svg.rect(blockX, blockY, blockWidth, blockHeight, { strokeWidth: 1.2, fill: '#fff' });
  svg.line(blockX, blockY + 24, blockX + blockWidth, blockY + 24, { strokeWidth: 0.8 });
  svg.text(blockX + 8, blockY + 17, t('frame.title', { title }), {
    anchor: 'start',
    size: 14,
    weight: 'bold',
    halo: false,
  });
  svg.text(blockX + 8, blockY + 42, t('frame.subtitle', { thickness: THICKNESS, thinThickness: THICKNESS_9 }), {
    anchor: 'start',
    size: 11.5,
    halo: false,
  });
  svg.text(blockX + 8, blockY + 59, t('frame.scale', { scale, date }), {
    anchor: 'start',
    size: 11.5,
    halo: false,
  });
  svg.text(blockX + blockWidth - 8, blockY + 59, t('frame.page', { pageNumber, total }), {
    anchor: 'end',
    size: 12,
    weight: 'bold',
    halo: false,
  });
}
const COLORS = { plywood: '#e6cf9f', plywoodDark: '#d9bd86', front: '#c9a46a', back: '#d8c9a8' };

export { PAGE_WIDTH, PAGE_HEIGHT, makeRegister, frame, COLORS };
