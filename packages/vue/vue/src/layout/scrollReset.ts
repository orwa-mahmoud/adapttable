/** Scroll back to the table when its view changes, below the sticky chrome. */
import { tableTopScrollDelta } from "@adapttable/core/binding";
import { type ShallowRef, watch } from "vue";

/** What {@link useScrollReset} reads. */
export interface ScrollResetOptions {
  /** The table's root element, or `null` before it is drawn. */
  readonly root: Readonly<ShallowRef<HTMLElement | null>>;
  /** The values whose change scrolls back (core's `scrollResetKeys`). */
  readonly keys: () => readonly (string | number)[];
  /** Whether to scroll back at all. */
  readonly enabled: () => boolean;
  /** The sticky chrome's height (`stickyTop`). */
  readonly offset: () => number;
  /** The space to leave below the chrome. */
  readonly gap: () => number;
}

/**
 * Scroll the page back to the table when the keys change. The keys at setup
 * are only recorded, so the first paint never scrolls; a change to `enabled`,
 * `offset` or `gap` alone never scrolls either.
 */
export function useScrollReset(options: ScrollResetOptions): void {
  watch(
    () => options.keys().map(String).join("|"),
    () => {
      const root = options.root.value;
      if (!root || !options.enabled()) return;
      const top = tableTopScrollDelta(
        root.getBoundingClientRect().top,
        options.offset(),
        options.gap()
      );
      if (top !== undefined)
        window.scrollBy({ top, behavior: scrollBehavior() });
    },
    { flush: "post" }
  );
}

/** A reader who asked for less motion gets a jump instead of a glide. */
function scrollBehavior(): ScrollBehavior {
  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return reduced ? "instant" : "smooth";
}
