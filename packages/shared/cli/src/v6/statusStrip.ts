/**
 * Angular's status strip comes with `statusBar()` or `selectionStats()`, so a
 * hand-written feature that fills its slot extends one of them.
 */
import { afterBracket } from "../sourceText";
import type { MigrationStep } from "../steps";
import { SCOPE } from "../tables";

const FILLS_STRIP = /(?<![\w$.])slotRender\s*\(\s*STATUS_BAR\b/g;
const EXTENDS_STRIP =
  /(?<![\w$.])extendFeature\s*\(\s*(?:statusBar|selectionStats)\s*\(/g;

export const statusStrip: MigrationStep = ({ file: { code }, imports }) => {
  if (!imports.some(({ from }) => from.startsWith(`${SCOPE}angular`)))
    return { edits: [], open: [] };
  const extended = [...code.matchAll(EXTENDS_STRIP)].map(({ index }) => ({
    start: index,
    end: afterBracket(code, code.indexOf("(", index)),
  }));
  const open = [...code.matchAll(FILLS_STRIP)]
    .filter(
      ({ index }) =>
        !extended.some(({ start, end }) => index > start && index < end)
    )
    .map(({ index }) => ({
      at: index,
      message:
        "A feature that fills STATUS_BAR draws only beside the kit's strip. Extend the kit's statusBar() or selectionStats(): extendFeature(statusBar(), [slotRender(STATUS_BAR, …)]).",
    }));
  return { edits: [], open };
};
