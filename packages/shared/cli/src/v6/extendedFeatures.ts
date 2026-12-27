/**
 * Some parts of a table come with a feature of the kit, so a hand-written
 * feature that uses one extends the kit's in place of standing alone.
 */
import type { Framework } from "../detect";
import { afterBracket } from "../sourceText";
import type { MigrationStep } from "../steps";
import { SCOPE } from "../tables";

/** A part a hand-written feature may use, and what it extends to use it. */
interface ExtendedPart {
  readonly used: RegExp;
  readonly features: readonly string[];
  readonly frameworks: readonly Framework[];
  readonly message: string;
}

const PARTS: readonly ExtendedPart[] = [
  {
    used: /(?<![\w$.])slotRender\s*\(\s*STATUS_BAR\b/g,
    features: ["statusBar", "selectionStats"],
    frameworks: ["angular", "vue"],
    message:
      "A feature that fills STATUS_BAR draws only beside the kit's strip. Extend the kit's statusBar() or selectionStats(): extendFeature(statusBar(), [slotRender(STATUS_BAR, …)]).",
  },
  {
    used: /(?<![\w$.])filterEngine\s*:/g,
    features: ["filters", "headerFilters"],
    frameworks: ["vue"],
    message:
      "A feature that sets filterEngine works only beside the kit's filters. Extend the kit's filters() or headerFilters() with it.",
  },
];

export const extendedFeatures: MigrationStep = ({
  file: { code },
  imports,
}) => {
  const open = PARTS.filter(({ frameworks }) =>
    frameworks.some((framework) =>
      imports.some(({ from }) => from.startsWith(SCOPE + framework))
    )
  ).flatMap(({ used, features, message }) => {
    const extension = new RegExp(
      String.raw`(?<![\w$.])extendFeature\s*\(\s*(?:${features.join("|")})\s*\(`,
      "g"
    );
    const extended = [...code.matchAll(extension)].map(({ index }) => ({
      start: index,
      end: afterBracket(code, code.indexOf("(", index)),
    }));
    return [...code.matchAll(used)]
      .filter(
        ({ index }) =>
          !extended.some(({ start, end }) => index > start && index < end)
      )
      .map(({ index }) => ({ at: index, message }));
  });
  return { edits: [], open };
};
