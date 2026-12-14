/**
 * The v5 codemod: imports of values that left `@adapttable/core` move to the
 * entry that serves them now, and renamed names take their new name.
 */
import {
  type ImportMoves,
  type ImportRoute,
  type MigrationResult,
  rewriteImports,
} from "./importMigration";
import { CORE_V5_MOVES, V5_RENAMES } from "./migrateV5Moves";

/** A renamed name stays in its package under its new name. */
function renameRoutes(pkg: string): Record<string, ImportRoute> {
  return Object.fromEntries(
    Object.entries(V5_RENAMES[pkg] ?? {}).map(([from, route]) => [
      from,
      typeof route === "string" ? { to: pkg, name: route } : route,
    ])
  );
}

const V5_MOVES: ImportMoves = {
  redirects: {},
  routes: {
    "@adapttable/core": {
      ...Object.fromEntries(
        Object.entries(CORE_V5_MOVES).flatMap(([to, names]) =>
          names.map((name): [string, ImportRoute] => [name, to])
        )
      ),
      ...renameRoutes("@adapttable/core"),
    },
    ...Object.fromEntries(
      Object.keys(V5_RENAMES)
        .filter((pkg) => pkg !== "@adapttable/core")
        .map((pkg) => [pkg, renameRoutes(pkg)])
    ),
  },
};

/** Moves every import of a value v5 took off `@adapttable/core`. */
export function migrateV5Source(source: string): MigrationResult {
  const rewritten = rewriteImports(source, V5_MOVES);
  return {
    code: rewritten.code,
    changed: rewritten.code !== source,
    movedImports: rewritten.movedImports,
    issues: rewritten.issues,
  };
}
