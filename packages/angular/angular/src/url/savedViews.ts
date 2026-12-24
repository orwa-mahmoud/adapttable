/**
 * Named snapshots of the table's URL state — its search, sort, filters,
 * paging and layout — kept in storage, as signals over core's controller.
 */
import {
  type SavedView,
  type SavedViewsControllerOptions,
} from "@adapttable/core";
import {
  createSavedViewsController,
  safeLocalStorage,
  type UseSavedViewsResult,
} from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  isSignal,
  type Signal,
  untracked,
} from "@angular/core";

import { fromStore, type MaybeSignal, readMaybe } from "../store";
import { ADAPTTABLE_URL_ADAPTER } from "./tableUrlState";

/**
 * Options for {@link injectSavedViews}.
 *
 * @public
 */
export interface SavedViewsOptions extends SavedViewsControllerOptions {
  /** The injector to run in. Omit inside an injection context. */
  readonly injector?: Injector;
}

/**
 * A table's saved views: the list and the default as signals, and what can
 * be done to them.
 *
 * @public
 */
export interface SavedViewsState extends Omit<
  UseSavedViewsResult,
  "views" | "defaultView"
> {
  /** The saved views, in list order. */
  readonly views: Signal<readonly SavedView[]>;
  /** The default view, when one is set. */
  readonly defaultView: Signal<SavedView | undefined>;
  /**
   * Why the last change was not kept, or the list did not load; `undefined`
   * once a change is kept or a load succeeds.
   */
  readonly error: Signal<unknown>;
}

/**
 * Saved views for a table.
 *
 * @param options - Where the views are kept and the URL backend, or a live
 * signal of that configuration. Without a URL backend the views use the one
 * the tables use: `ADAPTTABLE_URL_ADAPTER`, then the browser's History API. Persistence destination changes reload the
 * list; URL and callback changes preserve the current views.
 * @returns See {@link SavedViewsState}.
 *
 * @public
 */
export function injectSavedViews(
  options: MaybeSignal<SavedViewsOptions>
): SavedViewsState {
  const initial = untracked(() => readMaybe(options));
  if (!initial.injector) assertInInjectionContext(injectSavedViews);
  const injector = initial.injector ?? inject(Injector);
  // The URL the tables of this injector are kept in.
  const provided = injector.get(ADAPTTABLE_URL_ADAPTER, null);
  // No backend at all — the server, blocked storage — keeps them in memory.
  const resolve = (next: SavedViewsOptions): SavedViewsControllerOptions => ({
    ...next,
    urlAdapter: next.urlAdapter ?? provided ?? undefined,
    storage:
      next.storage === undefined ? (safeLocalStorage() ?? null) : next.storage,
  });
  let configured = resolve(initial);
  const controller = createSavedViewsController(configured);
  let disconnect = controller.connect();
  injector.get(DestroyRef).onDestroy(() => disconnect());
  const snapshot = fromStore(controller, { injector });
  if (isSignal(options)) {
    effect(
      () => {
        const next = resolve(options());
        untracked(() => {
          controller.configure(next);
          // A new persistence destination loads its own list. URL and
          // callback changes configure operations without losing local edits.
          if (
            next.storageKey !== configured.storageKey ||
            next.storage !== configured.storage ||
            next.store !== configured.store
          ) {
            disconnect();
            disconnect = controller.connect();
          }
          configured = next;
        });
      },
      { injector }
    );
  }
  return {
    views: computed(() => snapshot().views),
    defaultView: computed(() => snapshot().defaultView),
    error: computed(() => snapshot().error),
    save: controller.save,
    apply: controller.apply,
    remove: controller.remove,
    rename: controller.rename,
    move: controller.move,
    setDefault: controller.setDefault,
    reload: controller.reload,
  };
}
