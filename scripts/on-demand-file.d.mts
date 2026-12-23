import type { TsdownPlugin } from "tsdown";

/** Rewrite one dynamic import to the package's private import. */
export function onDemandFile(options: {
  /** Matches the one module that loads the part. */
  readonly loader: RegExp;
  /** The specifier that module imports. */
  readonly source: string;
  /** The package's private import for the part's own file. */
  readonly target: string;
}): TsdownPlugin;
