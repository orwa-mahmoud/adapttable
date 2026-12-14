/**
 * Media queries as refs that follow the viewport: the matchMedia seam the
 * table's own responsive state uses, for hosts that lay out beside it.
 */
import {
  MOBILE_BREAKPOINT_PX,
  notifyLayoutChange,
} from "@adapttable/core/binding";
import {
  type MaybeRefOrGetter,
  type ShallowRef,
  shallowRef,
  toValue,
  watch,
} from "vue";

import { useViewportMobile } from "../source/sourceLifecycle";
import { useScopeActivity } from "../store";

/**
 * Whether a CSS media query matches. On the server, without `matchMedia`, and
 * before the owning scope is live it holds `defaultValue`; afterwards it
 * follows the viewport, and a changed query is watched in place of the old.
 *
 * @param query - The media query, e.g. `"(max-width: 768px)"`.
 * @param defaultValue - The value while no browser answer is available.
 * @returns A read-only ref of the match.
 *
 * @public
 */
export function useMediaQuery(
  query: MaybeRefOrGetter<string>,
  defaultValue = false
): Readonly<ShallowRef<boolean>> {
  const active = useScopeActivity();
  const matches = shallowRef(defaultValue);
  watch(
    [active, () => toValue(query)],
    ([enabled, text], _previous, onCleanup) => {
      if (
        !enabled ||
        typeof window === "undefined" ||
        typeof window.matchMedia !== "function"
      )
        return;
      const media = window.matchMedia(text);
      const update = (): void => {
        if (matches.value !== media.matches) notifyLayoutChange();
        matches.value = media.matches;
      };
      update();
      media.addEventListener("change", update);
      onCleanup(() => {
        media.removeEventListener("change", update);
      });
    },
    { immediate: true, flush: "sync" }
  );
  return matches;
}

/**
 * Whether the viewport is at or below the mobile breakpoint, 768px unless the
 * host passes another: raise it when the table lives in a narrow pane.
 *
 * @param px - The breakpoint in pixels.
 * @returns A read-only ref, `true` at or below the breakpoint.
 *
 * @public
 */
export function useIsMobile(
  px: MaybeRefOrGetter<number> = MOBILE_BREAKPOINT_PX
): Readonly<ShallowRef<boolean>> {
  // The table's own viewport seam, so the two never disagree at a breakpoint.
  return useViewportMobile(() => ({ mobileBreakpoint: toValue(px) }));
}

/**
 * Whether the user asked the system to reduce motion.
 *
 * @returns A read-only ref of `(prefers-reduced-motion: reduce)`.
 *
 * @public
 */
export function usePrefersReducedMotion(): Readonly<ShallowRef<boolean>> {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
