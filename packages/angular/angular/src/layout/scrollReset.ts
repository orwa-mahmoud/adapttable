/**
 * Scroll back to the table when its view changes, below the sticky chrome.
 */
import { tableTopScrollDelta } from "@adapttable/core/binding";
import { DestroyRef, effect, type Injector, untracked } from "@angular/core";

import { onBrowser } from "../hooks/platform";

/**
 * What {@link wireScrollReset} reads.
 */
export interface ScrollResetOptions {
  /** The table's root element, or `null` before it renders. */
  readonly root: () => HTMLElement | null;
  /** The values whose change scrolls back (core's `scrollResetKeys`). */
  readonly keys: () => readonly (string | number)[];
  /** Whether to scroll back at all. */
  readonly enabled: () => boolean;
  /** The sticky chrome's height (`stickyTop`). */
  readonly offset: () => number;
  /** The space to leave below the chrome. */
  readonly gap: () => number;
  /** Whether the reader asked for less motion: the page jumps instead. */
  readonly reducedMotion: () => boolean;
  /** The injector the effect runs in. */
  readonly injector: Injector;
}

/**
 * Scroll the page back to the table when the keys change. The first run only
 * records the keys, so the first paint never scrolls; a change to
 * `enabled`, `offset` or `gap` alone never scrolls either. A server has no
 * page to scroll.
 *
 * @param options - See {@link ScrollResetOptions}.
 */
export function wireScrollReset(options: ScrollResetOptions): void {
  if (!onBrowser(options.injector)) return;
  const destroyRef = options.injector.get(DestroyRef);
  let last: string | undefined;
  effect(
    () => {
      const key = options.keys().map(String).join("|");
      const previous = last;
      last = key;
      if (previous === undefined || previous === key) return;
      untracked(() => {
        if (!options.enabled()) return;
        const offset = options.offset();
        const gap = options.gap();
        queueMicrotask(() => {
          const root = options.root();
          if (!root || destroyRef.destroyed) return;
          const delta = tableTopScrollDelta(
            root.getBoundingClientRect().top,
            offset,
            gap
          );
          if (delta !== undefined) {
            window.scrollBy({
              top: delta,
              behavior: options.reducedMotion() ? "instant" : "smooth",
            });
          }
        });
      });
    },
    { injector: options.injector }
  );
}
