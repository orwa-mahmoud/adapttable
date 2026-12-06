/**
 * The authored source file of a published `@adapttable/*` entry, following the
 * package's exports map, ng-packagr's configured entry for Angular packages and
 * the source behind a dist module for the rest. Unresolved entries return
 * `undefined`.
 */
export declare function entrySource(
  specifier: string,
  root?: string
): string | undefined;

/** The names a module exports, following re-exports. */
export declare function exportsOf(
  file: string,
  seen?: Set<string>,
  root?: string
): Set<string>;

/** The names a published entry exports. */
export declare function entryExports(
  specifier: string,
  root?: string
): Set<string>;

/** Problems with a kit's feature entries against the canonical inventory. */
export declare function featureEntryProblems(
  packageName: string,
  features: Readonly<Record<string, unknown>>,
  root?: string
): string[];

/**
 * TypeScript `paths` for every advertised entry of the Angular binding and its
 * kits, each resolved through its authored ng-packagr source.
 */
export declare function angularSourcePaths(
  root?: string
): Record<string, string[]>;
