/**
 * Core names the v4 and v5 codemods route that the v6 packages no longer
 * export. The route is right for the version it upgrades to; `migrate-v6`
 * and its guide take a file on from there.
 */
export const REMOVED_IN_V6: ReadonlySet<string> = new Set([
  "nextSort",
  "readSortDir",
]);
