import type { TsdownPlugin } from "tsdown";

export function stripDevWarnings(options: {
  /** The warning function's name, or a test for the functions that only warn. */
  callee: string | ((name: string) => boolean);
  include: (id: string) => boolean;
}): TsdownPlugin;
