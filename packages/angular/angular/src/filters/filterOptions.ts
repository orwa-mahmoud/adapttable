/**
 * A definition's choices: a static list, an async loader, or nothing.
 */
import { type FilterDef, type FilterOption } from "@adapttable/core";
import { devWarn } from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  DestroyRef,
  effect,
  inject,
  Injector,
  isSignal,
  type Signal,
  signal,
  untracked,
} from "@angular/core";

import type { InjectorOptions } from "../injectorOptions";
import { type MaybeSignal, readMaybe } from "../store";

/**
 * A filter's choices, resolved.
 *
 * @public
 */
export interface FilterOptionsState {
  /** The choices. */
  readonly options: readonly FilterOption[];
  /** Whether a loader is still running. */
  readonly loading: boolean;
  /** Why the loader failed; absent when it did not. */
  readonly error?: unknown;
}

const NO_OPTIONS: readonly FilterOption[] = [];

/**
 * A definition's choices as a signal, loading them when they come from a
 * loader.
 *
 * @param def - The definition, or its live signal.
 * @param injector - The injector whose destruction ends a load in flight.
 *   Omit inside an injection context.
 * @returns The choices and whether they are loading.
 *
 * @public
 */
export function injectFilterOptions<TRow>(
  def: MaybeSignal<Pick<FilterDef<TRow>, "key" | "options">>,
  { injector: given }: InjectorOptions = {}
): Signal<FilterOptionsState> {
  if (!given) assertInInjectionContext(injectFilterOptions);
  const injector = given ?? inject(Injector);
  const state = signal<FilterOptionsState>({
    options: NO_OPTIONS,
    loading: false,
  });
  let ticket = 0;
  let current = untracked(() => readMaybe(def));
  const load = (next: Pick<FilterDef<TRow>, "key" | "options">): void => {
    const generation = ++ticket;
    const source = next.options;
    if (Array.isArray(source)) {
      state.set({ options: source, loading: false });
      return;
    }
    if (typeof source !== "function") {
      if (ngDevMode && source === "auto") {
        devWarn(
          `filter "${next.key}" uses options: "auto" on a tier with no full dataset — provide an options array or loader.`
        );
      }
      state.set({ options: NO_OPTIONS, loading: false });
      return;
    }
    state.set({ options: NO_OPTIONS, loading: true });
    const isCurrent = (): boolean => {
      const latest = readMaybe(def);
      return (
        generation === ticket &&
        latest.key === next.key &&
        latest.options === source
      );
    };
    source().then(
      (options) => {
        if (isCurrent()) state.set({ options, loading: false });
      },
      (error: unknown) => {
        if (!isCurrent()) return;
        if (ngDevMode)
          devWarn(
            `async options for filter "${next.key}" failed to load.`,
            error
          );
        state.set({
          options: NO_OPTIONS,
          loading: false,
          // Never absent: a loader that rejects with nothing failed too.
          error: error ?? new Error("The filter's options did not load."),
        });
      }
    );
  };
  load(current);
  injector.get(DestroyRef).onDestroy(() => {
    ticket += 1;
  });
  if (isSignal(def)) {
    effect(
      () => {
        const next = def();
        if (next.key === current.key && next.options === current.options)
          return;
        current = next;
        untracked(() => load(next));
      },
      { injector }
    );
  }
  return state.asReadonly();
}
