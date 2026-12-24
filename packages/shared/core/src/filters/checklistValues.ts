/**
 * Distinct checklist values and counts. Widget state lives on
 * `@adapttable/react`.
 */
import type { ChecklistValue } from "../contracts/query";
import { pathReader } from "../utils/path";
import type { FilterDef, FilterOption } from "./filterDefs";
import { choiceTest } from "./shownValues";

export type { ChecklistValue } from "../contracts/query";

function valueText(value: unknown): string {
  switch (typeof value) {
    case "string":
      return value;
    case "number":
    case "boolean":
    case "bigint":
      return String(value);
    default:
      return "";
  }
}

function optionLabels(
  options: FilterDef["options"],
  values: ReadonlyMap<string, number>
): ReadonlyMap<string, string> | undefined {
  if (values.size === 0 || !Array.isArray(options)) return undefined;
  const labels = new Map<string, string>();
  const list: readonly FilterOption[] = options;
  for (const option of list) {
    if (!values.has(option.value) || labels.has(option.value)) continue;
    labels.set(option.value, option.label);
    if (labels.size === values.size) break;
  }
  return labels;
}

/**
 * Distinct values + counts from a row set. Static `options` only supply
 * labels — the values themselves always come from the rows. A value no cell
 * of its column shows is left out.
 *
 * @public
 */
export function collectChecklistValues<TRow>(
  def: FilterDef<TRow>,
  rows: readonly TRow[],
  selected: readonly string[] = []
): ChecklistValue[] {
  const { getValue } = def;
  const read = getValue
    ? (row: TRow) => getValue.call(def, row)
    : pathReader(def.key);
  const shows = choiceTest(def);
  const shown = new Set<string>();
  const counts = new Map<string, number>();
  for (const row of rows) {
    const text = valueText(read(row));
    if (text === "") continue;
    counts.set(text, (counts.get(text) ?? 0) + 1);
    if (shows && !shown.has(text) && shows(row)) shown.add(text);
  }
  if (shows) {
    for (const value of counts.keys()) {
      if (!shown.has(value)) counts.delete(value);
    }
  }
  for (const value of selected) {
    if (value !== "" && !counts.has(value)) counts.set(value, 0);
  }
  const labels = optionLabels(def.options, counts);
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([value, count]) => ({
      value,
      label: labels?.get(value) ?? value,
      count,
    }));
}
