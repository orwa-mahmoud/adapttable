/** Table options that need code only a feature brings. */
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
  if (options.rowSelectionModel) return [];
  const option = SELECTING_OPTIONS.find((name) =>
    name === "selectable"
      ? toValue(options.selectable) === true
      : options[name] !== undefined
  );
  return option
    ? [
        `a feature sets "${option}" and brings no code to select rows with, so the table loads it after its first draw. Compose \`selection()\` from the kit, or set it with \`feature(id, { ${option} })\`, to select from the start.`,
      ]
    : [];
}
