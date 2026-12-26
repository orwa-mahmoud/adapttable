/** Table options that need code only a feature brings. */
import { missingFeature, STATUS_BAR } from "@adapttable/core/binding";
import { toValue } from "vue";

/** The options that make rows selectable. */
export const SELECTING_OPTIONS = [
  "selectable",
  "selectedIds",
  "onSelectionChange",
] as const;

/**
 * What to say of options that turn something on and come without the code it
 * runs on, as in a feature object written by hand.
 */
export function missingCode(
  options: Readonly<Record<string, unknown>>
): readonly string[] {
  if (options.selectionParts) return [];
  const option = SELECTING_OPTIONS.find((name) =>
    name === "selectable"
      ? toValue(options.selectable) === true
      : options[name] !== undefined
  );
  return option
    ? [
        `a feature sets "${option}" and brings no code to select rows with. Compose \`selection()\` from the kit's \`/selection\` entry.`,
      ]
    : missingFeature({
        feature: "bulkActions",
        entry: "/bulk-actions",
        uses: { bulkActions: options.bulkActions },
      });
}

/** What to say of a status strip that comes without the figures it prints. */
export function missingFigures(
  options: Readonly<Record<string, unknown>>,
  fills: ReadonlyMap<string, readonly unknown[]>
): readonly string[] {
  return fills.has(STATUS_BAR.id) && !options.statusFigures
    ? [
        "a feature fills the status strip and brings no figures to print. Extend `statusBar()` or `selectionStats()` with the fill.",
      ]
    : [];
}
