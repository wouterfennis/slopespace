// Sheet with the check measurements for the installation space: where to measure before sawing and what to find.
import { DIMENSION_COLOR } from '../svg.ts';
import { COLORS } from '../page.ts';
import { SIDE_CLEARANCE } from '../constants.ts';
import { checkMeasurements } from '../model/check.ts';
import type { HeightCheck, PageContext, WidthCheck } from '../types.ts';

const ROW_HEIGHT = 21;

export default function drawCheckPage({ settings, model, addPage, t }: PageContext) {
  const { formatNumber } = t;
  const { installation, flatDepth } = settings;
  const { cabinet } = model;
  const check = checkMeasurements(settings, model);
  const heightPoint = (point: HeightCheck) => t('check.point.height', { number: point.number });
  const widthPoint = (point: WidthCheck) => t('check.point.width', { number: point.number });
  const depthPoint = t('check.point.depth');

  addPage(t('check.title'), t('scale.schematic'), (svg) => {
    const heading = (x: number, y: number, text: string) =>
      svg.text(x, y, text, { anchor: 'start', size: 15, weight: 'bold', halo: false });
    const marker = { stroke: DIMENSION_COLOR, strokeWidth: 1.2 };
    const markerText = { size: 12, fill: DIMENSION_COLOR, weight: 'bold' };

    // ---------- side view: heights to the roof ----------
    const sideX = 70;
    const sideY = 150;
    const sideScale = Math.min(680 / installation.depth, 370 / installation.height);
    const toX = (depth: number) => sideX + depth * sideScale;
    const toY = (height: number) => sideY + (installation.height - height) * sideScale;
    heading(sideX - 10, 60, t('check.side.heading'));
    svg.polygon(
      [
        [toX(0), toY(0)],
        [toX(installation.depth), toY(0)],
        [toX(flatDepth), toY(installation.height)],
        [toX(0), toY(installation.height)],
      ],
      { dash: '8,5', stroke: '#888' },
    );
    // The cabinet as it stands on the floor (its highest point at every depth).
    svg.polygon(
      [
        [toX(0), toY(0)],
        [toX(0), toY(cabinet.height)],
        [toX(check.cabinetTopDepth), toY(cabinet.height)],
        [toX(check.cabinetFloorDepth), toY(0)],
      ],
      { fill: COLORS.plywood, stroke: '#999', strokeWidth: 0.8 },
    );
    svg.text(toX(check.cabinetFloorDepth * 0.25), toY(cabinet.height * 0.3), t('check.label.cabinet'), {
      size: 14,
      fill: '#777',
      halo: false,
    });
    svg.text(toX(0) - 8, toY(installation.height / 2), t('check.label.front'), {
      size: 12,
      fill: '#777',
      rotation: -90,
      halo: false,
    });
    svg.line(toX(0) - 30, toY(0), toX(installation.depth) + 20, toY(0), { strokeWidth: 1.6 });
    svg.text(toX(0) - 34, toY(0) + 16, t('check.label.floor'), {
      anchor: 'start',
      size: 12,
      fill: '#777',
      halo: false,
    });
    // Height measuring points: a line from the floor to the roof, the point name above it.
    check.heights.forEach((point) => {
      const x = toX(point.depth);
      svg.line(x, toY(0), x, toY(point.expectedRaw), marker);
      svg.circle(x, toY(point.expectedRaw), 2.5, { ...marker, fill: DIMENSION_COLOR });
      svg.text(x, toY(point.expectedRaw) - 9, heightPoint(point), markerText);
      svg.text(x, toY(0) + 16, String(point.depth), { size: 11, halo: false });
    });
    // Width measuring points: where the width is measured, seen from the side.
    check.widths.forEach((point) => {
      const x = toX(point.depth);
      const y = toY(point.height);
      svg.circle(x, y, 5, { stroke: DIMENSION_COLOR, strokeWidth: 1.5, fill: '#fff' });
      svg.text(x + 9, y - 7, widthPoint(point), { ...markerText, anchor: 'start' });
    });
    svg.dimension(
      toX(0),
      toY(0),
      toX(installation.depth),
      toY(0),
      44,
      t('check.dim.point', { point: depthPoint, value: installation.depth }),
    );

    // ---------- front view: widths of the opening ----------
    const frontX = 860;
    const frontY = 150;
    const frontScale = Math.min(540 / installation.width, 260 / installation.height);
    const toFrontX = (x: number) => frontX + x * frontScale;
    const toFrontY = (height: number) => frontY + (installation.height - height) * frontScale;
    heading(frontX - 10, 60, t('check.front.heading'));
    svg.rect(
      toFrontX(0),
      toFrontY(installation.height),
      installation.width * frontScale,
      installation.height * frontScale,
      {
        dash: '8,5',
        stroke: '#888',
      },
    );
    svg.rect(
      toFrontX(SIDE_CLEARANCE),
      toFrontY(cabinet.height),
      cabinet.width * frontScale,
      cabinet.height * frontScale,
      {
        fill: COLORS.front,
        stroke: '#999',
        strokeWidth: 0.8,
      },
    );
    check.widths
      .filter((point) => point.depth === 0)
      .forEach((point) =>
        svg.dimension(
          toFrontX(0),
          toFrontY(point.height),
          toFrontX(installation.width),
          toFrontY(point.height),
          -10,
          widthPoint(point),
        ),
      );
    svg.dimension(
      toFrontX(installation.width),
      toFrontY(installation.height),
      toFrontX(installation.width),
      toFrontY(0),
      -28,
      heightPoint(check.heights[0]),
    );
    svg.text(frontX - 10, toFrontY(0) + 36, t('check.front.backWidth', { point: widthPoint(check.widths[2]) }), {
      anchor: 'start',
      size: 12,
      halo: false,
    });

    // ---------- measurement sheet ----------
    const tableX = 60;
    const tableY = 640;
    heading(tableX, tableY - 22, t('check.table.heading'));
    const columns = [
      { title: t('check.col.point'), width: 60 },
      { title: t('check.col.what'), width: 170 },
      { title: t('check.col.where'), width: 230 },
      { title: t('check.col.expected'), width: 90, number: true },
      { title: t('check.col.minimum'), width: 90, number: true },
      { title: t('check.col.measured'), width: 110 },
    ];
    const rows = [
      ...check.heights.map((point) => [
        heightPoint(point),
        t('check.what.height'),
        t('check.where.depth', { depth: point.depth }),
        point.expected,
        point.minimum,
      ]),
      [
        depthPoint,
        t('check.what.floorDepth'),
        t('check.where.floor'),
        check.floorDepth.expected,
        check.floorDepth.minimum,
      ],
      ...check.widths.map((point) => [
        widthPoint(point),
        t('check.what.width'),
        point.height === 0
          ? t('check.where.depthFloor', { depth: point.depth })
          : t('check.where.depthHeight', { depth: point.depth, height: point.height }),
        point.expected,
        point.minimum,
      ]),
    ];
    const tableWidth = columns.reduce((sum, column) => sum + column.width, 0);
    [[...columns.map((column) => column.title)], ...rows].forEach((row, rowIndex) => {
      const y = tableY + rowIndex * ROW_HEIGHT;
      if (rowIndex === 0) {
        svg.rect(tableX, y, tableWidth, ROW_HEIGHT, { fill: '#eee', strokeWidth: 0.6 });
      }
      svg.line(tableX, y + ROW_HEIGHT, tableX + tableWidth, y + ROW_HEIGHT, { strokeWidth: 0.6, stroke: '#999' });
      let x = tableX;
      columns.forEach((column, columnIndex) => {
        const cell = row[columnIndex];
        if (cell !== undefined) {
          svg.text(column.number && rowIndex > 0 ? x + column.width - 8 : x + 6, y + 15, String(cell), {
            anchor: column.number && rowIndex > 0 ? 'end' : 'start',
            size: 12.5,
            weight: rowIndex === 0 ? 'bold' : 'normal',
            halo: false,
          });
        }
        x += column.width;
      });
    });
    const tableHeight = (rows.length + 1) * ROW_HEIGHT;
    let x = tableX;
    [0, ...columns.map((column) => column.width)].forEach((width) => {
      x += width;
      svg.line(x, tableY, x, tableY + tableHeight, { strokeWidth: 0.6, stroke: '#999' });
    });
    svg.rect(tableX, tableY, tableWidth, tableHeight, { strokeWidth: 1 });

    // ---------- how to measure ----------
    const notesX = 860;
    const notesY = 560;
    heading(notesX - 10, notesY - 30, t('check.notes.heading'));
    [
      t('check.notes.reference'),
      t('check.side.depthsFromFront'),
      t('check.notes.height'),
      t('check.notes.width'),
      t('check.notes.minimum'),
      t('check.notes.lower'),
      ...(check.smallestMargin === null
        ? []
        : [t('check.notes.margin', { margin: formatNumber(check.smallestMargin) })]),
      t('check.notes.straight'),
      t('check.notes.level'),
    ].forEach((line, index) =>
      svg.text(notesX, notesY + index * 24, `• ${line}`, { anchor: 'start', size: 13, halo: false }),
    );
  });
}
