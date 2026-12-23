import {
  type PaginationMode,
  type ResolvedPaginationMode,
  type TableSource,
} from "@adapttable/core";
import {
  MOBILE_BREAKPOINT_PX,
  notifyLayoutChange,
  resolvePaginationMode,
} from "@adapttable/core/binding";
import {
  computed,
  type MaybeRefOrGetter,
  shallowReadonly,
  type ShallowRef,
  shallowRef,
  toValue,
  watch,
} from "vue";

import { type MaybeRefOrGetterOptional, useScopeActivity } from "../store";

/** Viewport options shared by the source tiers. @public */
export interface SourceViewportOptions {
  readonly paginationMode?: MaybeRefOrGetterOptional<PaginationMode>;
  readonly forceMobile?: MaybeRefOrGetterOptional<boolean>;
  readonly mobileBreakpoint?: MaybeRefOrGetterOptional<number>;
}

/** Shared responsive state. Browser observers start after mount. @public */
export function useViewportMobile(
  input: MaybeRefOrGetter<SourceViewportOptions>
): Readonly<ShallowRef<boolean>> {
  const active = useScopeActivity();
  const mobile = shallowRef(false);
  watch(
    [
      active,
      () => toValue(toValue(input).mobileBreakpoint) ?? MOBILE_BREAKPOINT_PX,
      () => toValue(toValue(input).forceMobile),
    ],
    ([enabled, breakpoint, forced], _previous, onCleanup) => {
      if (
        !enabled ||
        forced !== undefined ||
        typeof window === "undefined" ||
        typeof window.matchMedia !== "function"
      )
        return;
      const media = window.matchMedia(`(max-width: ${String(breakpoint)}px)`);
      const update = (): void => {
        if (mobile.value !== media.matches) notifyLayoutChange();
        mobile.value = media.matches;
      };
      update();
      media.addEventListener("change", update);
      onCleanup(() => {
        media.removeEventListener("change", update);
      });
    },
    { immediate: true, flush: "sync" }
  );
  return computed(() => toValue(toValue(input).forceMobile) ?? mobile.value);
}

/** Resolve the source mode using the same viewport seam as table structure. */
export function useSourceMode(
  input: MaybeRefOrGetter<SourceViewportOptions>
): Readonly<ShallowRef<ResolvedPaginationMode>> {
  const mobile = useViewportMobile(input);
  return computed(() =>
    resolvePaginationMode(
      toValue(toValue(input).paginationMode) ?? "auto",
      mobile.value
    )
  );
}

/** How a server source pages, and how the table drawing it has a say. */
export interface ServerSourceMode {
  /** The mode the source works in. */
  readonly mode: Readonly<ShallowRef<ResolvedPaginationMode>>;
  /** Published on the source; absent while the source has a mode of its own. */
  readonly request: Readonly<
    ShallowRef<TableSource<unknown>["requestPaginationMode"]>
  >;
  /**
   * Whether the source may act on its frame: send the query, record the
   * cursor, clamp the page. Not on a page past the first when pages turned
   * into load-more, which has no way back to the pages before; the list starts
   * from the top instead.
   */
  readonly settle: (page: number, setPage: (page: number) => void) => boolean;
}

/**
 * The pagination mode of a server source: its own when it was given one,
 * otherwise the one the table drawing it was given.
 */
export function useServerSourceMode(
  input: MaybeRefOrGetter<SourceViewportOptions>
): ServerSourceMode {
  const asked = shallowRef<PaginationMode>();
  const own = computed(() => toValue(toValue(input).paginationMode));
  const mode = useSourceMode(() => ({
    ...toValue(input),
    paginationMode: own.value ?? asked.value,
  }));
  const request = (next: PaginationMode | undefined): void => {
    asked.value = next;
  };
  let turned = false;
  watch(
    mode,
    (next) => {
      turned = next === "infinite";
    },
    { flush: "sync" }
  );
  return {
    mode,
    request: computed(() => (own.value === undefined ? request : undefined)),
    settle(page, setPage) {
      const restart = turned && page > 1;
      turned = false;
      if (restart) setPage(1);
      return !restart;
    },
  };
}

/**
 * Have the source a table was handed page as the table was told to. It runs
 * during setup, so a server source knows the mode before its first query.
 *
 * @param source - The supplied source, if any.
 * @param told - The table's own `paginationMode`, if any.
 * @param resolved - That mode for the table's current layout.
 */
export function useRequestedPaginationMode(
  source: () => Pick<TableSource<unknown>, "requestPaginationMode"> | undefined,
  told: () => PaginationMode | undefined,
  resolved: () => ResolvedPaginationMode
): void {
  watch(
    [
      () => source()?.requestPaginationMode,
      () => (told() === undefined ? undefined : resolved()),
    ] as const,
    ([request, mode]) => {
      request?.(mode);
    },
    { flush: "sync", immediate: true }
  );
}

/** Keep the frame shallow and commit only from the owning live scope. */
export function useSourceSnapshot<T>(
  read: () => T,
  commit: () => void,
  dispose?: () => void
): Readonly<ShallowRef<T>> {
  const frame = computed(read);
  const snapshot = shallowRef(frame.value);
  watch(
    frame,
    (value) => {
      snapshot.value = value;
    },
    { flush: "sync" }
  );
  const active = useScopeActivity();
  watch(
    active,
    (enabled, _previous, onCleanup) => {
      if (enabled && dispose) onCleanup(dispose);
    },
    { flush: "sync", immediate: true }
  );
  watch(
    [frame, active],
    () => {
      if (!active.value) return;
      commit();
    },
    { flush: "post", immediate: true }
  );
  return shallowReadonly(snapshot);
}
