/** Row features written as bare props of a table. */
import { missingFeature } from "@adapttable/core/binding";
import { camelize } from "vue";

/**
 * The notices for a table given a row feature's option as a prop: a Vue table
 * takes it in the feature's call.
 *
 * @param attrs - What the table was given beside its props.
 */
export function missingRowProps(
  attrs: Readonly<Record<string, unknown>>
): readonly string[] {
  const given = new Map(
    Object.entries(attrs).map(([name, value]) => [camelize(name), value])
  );
  const uses = (...names: readonly string[]) =>
    Object.fromEntries(names.map((name) => [name, given.get(name)]));
  return [
    ...missingFeature({
      feature: "selection",
      entry: "/selection",
      uses: uses("selectedIds", "defaultSelectedIds", "onSelectionChange"),
    }),
    ...missingFeature({
      feature: "bulkActions",
      entry: "/bulk-actions",
      uses: uses("bulkActions"),
    }),
    ...missingFeature({
      feature: "rowActions",
      entry: "/row-actions",
      uses: uses(
        "rowActions",
        "onAddRow",
        "onDuplicateRow",
        "onDeleteRow",
        "confirmDeleteRow"
      ),
    }),
  ];
}
