/** How a source loads rows, resolved once from its options and the viewport. */
import type {
  PaginationMode,
  ResolvedPaginationMode,
  TableSource,
} from "@adapttable/core";
import { resolvePaginationMode } from "@adapttable/core/binding";
import {
  afterNextRender,
  computed,
  effect,
  type Injector,
  type Signal,
  signal,
  untracked,
} from "@angular/core";

import { injectIsMobile } from "../hooks/isMobile";
import { onBrowser } from "../hooks/platform";
import { type MaybeSignalOptional, readMaybe } from "../store";

/** The options a source's pagination mode reads. */
export interface SourceModeOptions {
  readonly paginationMode?: MaybeSignalOptional<PaginationMode>;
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
      readMaybe(options.paginationMode) ?? "auto",
      readMaybe(options.forceMobile) ?? viewportMobile()
    )
  );
}

/** How a server source pages, and how the table drawing it has a say. */
export interface ServerSourceMode {
  /** The mode the source works in. */
  readonly mode: Signal<ResolvedPaginationMode>;
  /** Published on the source; none while the source has a mode of its own. */
  readonly request: Signal<TableSource<unknown>["requestPaginationMode"]>;
  /**
   * Runs `commit` for each frame, once the mode is known: it sends the query,
   * records the cursor and clamps the page. Pages that turn into load-more
   * past the first one start from the top instead, since load-more has no way
   * back to the pages before.
   */
  readonly commitFrames: (
    frame: () => unknown,
    url: SourcePage,
    commit: () => void
  ) => void;
}

/** The page a source is on, and how it moves. */
interface SourcePage {
  readonly state: () => { readonly page: number };
  readonly setPage: (page: number) => void;
}

/**
 * The pagination mode of a server source: its own when it was given one,
 * otherwise the one the table drawing it was given.
 *
 * @param options - The source's mode, phone override and breakpoint.
 * @param injector - The injector the viewport query runs in.
 * @returns The mode, how the table asks for one, and when to act on it.
 */
export function injectServerSourceMode(
  options: SourceModeOptions,
  { injector }: { readonly injector: Injector }
): ServerSourceMode {
  const asked = signal<PaginationMode | undefined>(undefined);
  const own = computed(() => readMaybe(options.paginationMode));
  const mode = injectSourceMode(
    { ...options, paginationMode: computed(() => own() ?? asked()) },
    { injector }
  );
  const request = (next: PaginationMode | undefined): void => {
    asked.set(next);
  };
  // A table speaks when it is first drawn, after the view that owns the source
  // has run its effects. Only a link past the first page depends on what the
  // table says, so only that one waits for the render. A server draws once and
  // sends the page the link names.
  const drawn = signal(!onBrowser(injector));
  let waiting = false;
  function waits(page: number): boolean {
    if (drawn() || page <= 1 || own() !== undefined || mode() !== "paged")
      return false;
    if (!waiting) {
      waiting = true;
      afterNextRender(
        () => {
          drawn.set(true);
        },
        { injector }
      );
    }
    return true;
  }
  let paged = untracked(mode) === "paged";
  return {
    mode,
    request: computed(() => (own() === undefined ? request : undefined)),
    commitFrames(frame, url, commit) {
      effect(
        () => {
          frame();
          drawn();
          untracked(() => {
            const now = mode();
            const { page } = url.state();
            if (waits(page)) return;
            const restart = paged && now === "infinite" && page > 1;
            paged = now === "paged";
            if (restart) url.setPage(1);
            else commit();
          });
        },
        { injector }
      );
    },
  };
}
