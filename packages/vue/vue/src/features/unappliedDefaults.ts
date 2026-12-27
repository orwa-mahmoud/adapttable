/** Defaults given to a table whose view another source owns. */
import type { ResolvedTableOptions } from "../useDataTableShell";

/**
 * The notice for a table given both a `source` and `defaults`: the source
 * starts with its own page size, sort, search and filters.
 *
 * @param options - The table's resolved options.
 */
export function unappliedDefaults<TRow>(
  options: ResolvedTableOptions<TRow>
): readonly string[] {
  const given = Object.entries(options.defaults ?? {})
    .filter(([, value]) => value !== undefined)
    .map(([name]) => `\`defaults.${name}\``);
  if (options.source === undefined || given.length === 0) return [];
  return [
    `a table given a \`source\` does not apply ${given.join(", ")}: the source owns its first view. Give them to it, as in \`useServerData({ defaults })\`.`,
  ];
}
