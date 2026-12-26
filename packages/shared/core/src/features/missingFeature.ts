/**
 * What a table is given for a feature it does not compose.
 */

/**
 * One feature, and what a table was given that only the feature applies.
 *
 * @public
 */
export interface MissingFeatureUse {
  /** The factory's name, without parentheses: `"cards"`. */
  readonly feature: string;
  /** The kit entry that exports it: `"/cards"`. */
  readonly entry: string;
  /**
   * What needs the feature, by the name the host wrote it under. A value that
   * asks for nothing (`undefined`, `null`, `false` or an empty list) does not
   * count.
   */
  readonly uses: Readonly<Record<string, unknown>>;
}

function asks(value: unknown): boolean {
  if (value === undefined || value === null || value === false) return false;
  return !Array.isArray(value) || value.length > 0;
}

/**
 * The development notice for a table without a feature it was given options
 * for: which options are not applied, the feature that applies them, and its
 * entry. Call it inside `devWarn`, so a production build drops the lookup and
 * the options it reads along with the notice:
 *
 * ```ts
 * devWarn(() =>
 *   missingFeature({ feature: "cards", entry: "/cards", uses: { renderCard } })
 * );
 * ```
 *
 * @param missing - The feature the table does not compose, and what needs it.
 * @returns One notice, or none when nothing needs the feature.
 *
 * @public
 */
export function missingFeature({
  feature,
  entry,
  uses,
}: MissingFeatureUse): readonly string[] {
  const names = Object.keys(uses).filter((name) => asks(uses[name]));
  if (names.length === 0) return [];
  const listed = names.map((name) => `\`${name}\``).join(", ");
  return [
    `not applied without the \`${feature}()\` feature: ${listed}. Add \`${feature}()\` from the kit's \`${entry}\` entry to the table's features.`,
  ];
}
