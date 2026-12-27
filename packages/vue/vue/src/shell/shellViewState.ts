/**
 * Where a table keeps its view: page, page size, search, sort, filters and
 * grouping.
 *
 * In memory, until a feature brings the stores that read and write a query
 * string: `urlState()` over the address, `savedViews()` over the table's own
 * memory adapter. A feature added to or taken from a table on screen carries
 * the view over.
 */
import {
  type ResolvedPaginationMode,
  type TableViewStore,
  type UrlStateAdapter,
} from "@adapttable/core";
import {
  createLocalTableViewStore,
  type TableStore,
} from "@adapttable/core/binding";
import {
  computed,
  type MaybeRefOrGetter,
  shallowRef,
  toValue,
  watch,
} from "vue";

import type {
  createUrlViewStores,
  UrlViewStores,
} from "../url/movableViewStores";
import type {
  TableUrlState,
  UseTableUrlStateOptions,
} from "../url/useTableUrlState";
import { useViewStoreProjection } from "../url/viewStateProjection";

/** Where the table's options put the view, read as one value. */
export interface ViewPlace {
  /** What a feature brings to read and write a query string. */
  readonly stores: typeof createUrlViewStores | undefined;
  /** The adapter the table and its features share. */
  readonly adapter: UrlStateAdapter;
  /** Whether that adapter is the table's own memory. */
  readonly inMemory: boolean;
  /** The table's namespace in the address. */
  readonly key: string | undefined;
  /** Whether the table sorts, filters and pages its own rows. */
  readonly serving: boolean;
}

/**
 * The view state of a table's own rows, for `useFrontendDataWith`.
 *
 * @param read - Where the view lives now. Read whole: the options change one
 *   after another, and a view must not pass through a half-changed place.
 * @param tableStore - The table's store.
 */
export function shellViewState(read: () => ViewPlace, tableStore: TableStore) {
  return (
    options: MaybeRefOrGetter<UseTableUrlStateOptions>,
    paginationMode: MaybeRefOrGetter<ResolvedPaginationMode>
  ): TableUrlState => {
    const local = createLocalTableViewStore({}, { store: tableStore });
    let urls: UrlViewStores | undefined;
    const storeAt = (place: ViewPlace): TableViewStore => {
      if (!place.stores || !place.serving) return local;
      urls ??= place.stores(() => tableStore);
      return urls.storeFor(place.adapter, place.key, {
        paginationMode: toValue(paginationMode),
      });
    };
    let place = read();
    const current = shallowRef(storeAt(place));
    watch(
      read,
      (next) => {
        const from = place;
        place = next;
        const previous = current.value;
        const store = storeAt(next);
        if (store === previous) return;
        const view = previous.getSnapshot();
        current.value = store;
        // A view moves between memory and an address. Another address has a
        // view of its own, and so has a tier that was not serving.
        const moves = from.inMemory || next.inMemory;
        if (!urls || !moves || !from.serving || !next.serving) return;
        const { defaults, numberExtraKeys, arrayExtraKeys } = toValue(options);
        const config = {
          defaults: toValue(defaults),
          numberExtraKeys: toValue(numberExtraKeys),
          arrayExtraKeys: toValue(arrayExtraKeys),
          paginationMode: toValue(paginationMode),
        };
        // An address that already says something about this table wins.
        if (next.inMemory || urls.isBlank(store, config))
          urls.carry(view, store);
      },
      { flush: "sync" }
    );
    return useViewStoreProjection(
      current,
      computed(() => toValue(options)),
      paginationMode
    );
  };
}
