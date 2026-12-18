// Screw positions. All rules come from src/constants.ts; the counts in the parts list and the texts follow from these.
import {
  JOINT_SCREW_ROWS,
  CORNER_SCREW_EDGE,
  CORNER_SCREW_PITCH,
  CORNER_SCREW_SMALL_PANEL,
  FRONT_PANEL_SCREWS,
  FRONT_PANEL_SCREW_MAX_PITCH,
  FRONT_PANEL_SCREW_END_MARGIN,
} from '../constants.ts';

// `count` positions evenly spread over `span`, starting at `first` (both ends included).
const spread = (first: number, span: number, count: number): number[] =>
  Array.from({ length: count }, (_, i) => first + (i * span) / (count - 1));

// Cabinet joint: screws from the side wall into a panel of the given depth, positions measured from the front.
function jointScrewPositions(panelDepth: number): number[] {
  const [, count, margin] = JOINT_SCREW_ROWS.find(([fromDepth]) => panelDepth > fromDepth) ?? JOINT_SCREW_ROWS.at(-1)!; // the list is not empty
  return spread(margin, panelDepth - 2 * margin, count);
}

// Drawer corner: screws through the side into a panel of the given height; always at least 2.
function cornerScrewPositions(panelHeight: number): number[] {
  if (panelHeight <= CORNER_SCREW_SMALL_PANEL) {
    return [Math.round(panelHeight * 0.25), Math.round(panelHeight * 0.75)];
  }
  const count = Math.max(2, Math.round((panelHeight - 2 * CORNER_SCREW_EDGE) / CORNER_SCREW_PITCH) + 1);
  return spread(CORNER_SCREW_EDGE, panelHeight - 2 * CORNER_SCREW_EDGE, count);
}

// Screws through the drawer front into the front panel, along the drawer front of the given length.
// Returns null when the drawer front is too short for them.
function frontPanelScrewPositions(drawerFrontLength: number): number[] | null {
  const pitch = Math.min(
    FRONT_PANEL_SCREW_MAX_PITCH,
    (drawerFrontLength - 2 * FRONT_PANEL_SCREW_END_MARGIN) / (FRONT_PANEL_SCREWS - 1),
  );
  if (drawerFrontLength <= 2 * FRONT_PANEL_SCREW_END_MARGIN || pitch <= 0) {
    return null;
  }
  const first = (drawerFrontLength - (FRONT_PANEL_SCREWS - 1) * pitch) / 2;
  return Array.from({ length: FRONT_PANEL_SCREWS }, (_, i) => first + pitch * i);
}

export { jointScrewPositions, cornerScrewPositions, frontPanelScrewPositions };
