/**
 * The v5 codemod: imports of values that left `@adapttable/core` move to the
 * entry that serves them now. Nothing else changes meaning in v5.
 */
import {
  type ImportMoves,
  type ImportRoute,
  type MigrationResult,
  rewriteImports,
} from "./importMigration";
import { CORE_V5_MOVES } from "./migrateV5Moves";

const V5_MOVES: ImportMoves = {
  redirects: {},
  routes: {
    "@adapttable/core": Object.fromEntries(
      Object.entries(CORE_V5_MOVES).flatMap(([to, names]) =>
        names.map((name): [string, ImportRoute] => [name, to])
      )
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
