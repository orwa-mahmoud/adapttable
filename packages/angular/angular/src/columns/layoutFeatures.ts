/**
 * The features that apply a table's column layout: each one reads or changes
 * the hidden columns, order, pins and widths.
 */
export const COLUMN_LAYOUT_FEATURE_IDS: ReadonlySet<string> = new Set([
  "column-layout",
  "column-menu",
  "resizable-columns",
  "collapsible-column-groups",
  "context-menu",
  "saved-views",
  "fit-columns",
]);

/**
 * Whether a composition holds a feature that applies the column layout.
 *
 * @param features - The table's composed features.
 * @returns True when one of {@link COLUMN_LAYOUT_FEATURE_IDS} is composed.
 */
export function appliesColumnLayout(
  features: readonly { readonly id?: string }[]
): boolean {
  return features.some((feature) =>
    COLUMN_LAYOUT_FEATURE_IDS.has(feature.id ?? "")
  );
}
