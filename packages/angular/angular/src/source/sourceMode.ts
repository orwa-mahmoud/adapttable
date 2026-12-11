/** How a source loads rows, resolved once from its options and the viewport. */
import type { PaginationMode, ResolvedPaginationMode } from "@adapttable/core";
import { resolvePaginationMode } from "@adapttable/core/binding";
import { computed, type Injector, type Signal } from "@angular/core";

import { injectIsMobile } from "../hooks/isMobile";
import {
  type MaybeSignal,
  type MaybeSignalOptional,
  readMaybe,
} from "../store";

/** The options a source's pagination mode reads. */
export interface SourceModeOptions {
  readonly paginationMode?: MaybeSignal<PaginationMode>;
  readonly forceMobile?: MaybeSignalOptional<boolean>;
  readonly mobileBreakpoint?: number;
}

/**
 * The paged or infinite mode a source runs in: `"auto"` follows the viewport.
 *
 * @param options - The source's mode, phone override and breakpoint.
 * @param injector - The injector the viewport query runs in.
 * @returns The resolved mode.
 */
export function injectSourceMode(
  options: SourceModeOptions,
  { injector }: { readonly injector: Injector }
): Signal<ResolvedPaginationMode> {
  const viewportMobile = injectIsMobile({
    breakpoint: options.mobileBreakpoint,
    injector,
  });
  return computed(() =>
    resolvePaginationMode(
      readMaybe(options.paginationMode ?? "auto"),
      readMaybe(options.forceMobile) ?? viewportMobile()
    )
  );
}
