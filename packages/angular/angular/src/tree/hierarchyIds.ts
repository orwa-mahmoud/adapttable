/**
 * A set of row, node or group ids that the table holds, or the host does.
 */
import { createControllableStore, idSetReader } from "@adapttable/core/binding";
import { computed, type Injector, type Signal, untracked } from "@angular/core";

import { fromStore, type MaybeSignalOptional, readMaybe } from "../store";
import { tableStoreOf } from "../tableStore";

/** Who holds the ids, and who hears of the next ones. */
export interface HierarchyIdsOptions {
  /** The host's ids. Omit to let the table hold them. */
  readonly ids?: MaybeSignalOptional<readonly string[]>;
  /** The table's own ids at the start. */
  readonly defaultIds?: readonly string[];
  /** Told the next ids on every change. */
  readonly onChange?: (ids: string[]) => void;
  readonly injector: Injector;
}

/** The ids, and the store core's actions change them through. */
export interface HierarchyIds {
  readonly ids: Signal<ReadonlySet<string>>;
  readonly store: ReturnType<
    typeof createControllableStore<ReadonlySet<string>>
  >;
  /** Run a change on what the host holds now. */
  readonly run: (change: () => void) => void;
}

/**
 * The ids as a signal over core's controllable store.
 *
 * @param options - See {@link HierarchyIdsOptions}.
 * @returns See {@link HierarchyIds}.
 */
export function hierarchyIds(options: HierarchyIdsOptions): HierarchyIds {
  const { injector, onChange } = options;
  const readIds = idSetReader();
  const store = createControllableStore<ReadonlySet<string>>(
    new Set(options.defaultIds),
    {
      observeUncontrolled: true,
      equals: Object.is,
      store: tableStoreOf(injector),
    }
  );
  const own = fromStore(store, { injector });
  const controlled = computed(() =>
    readIds(options.ids === undefined ? undefined : readMaybe(options.ids))
  );
  return {
    ids: computed(() => controlled() ?? own()),
    store,
    // The store gets the host's current value first, so a controlled change
    // computes from what the host holds now.
    run: (change) => {
      store.control({
        value: untracked(controlled),
        onChange:
          onChange &&
          ((next) => {
            onChange([...next]);
          }),
      });
      change();
    },
  };
}
