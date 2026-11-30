/**
 * A table link and the filter, sort and search controls bound through it.
 *
 * The link's feature fills a chrome stage, so it renders inside the table's
 * own render walk: every table render, including one the host did not cause
 * (an async option list landing, a URL change), republishes the live view.
 */
import {
  createTableLink,
  type FilterControl,
  filterControlOf,
  type FilterRangeControl,
  SEARCH_DEBOUNCE_MS,
  type SearchControl,
  searchControlOf,
  type SortControl,
  sortControlOf,
  TABLE_LINK_STAGE,
  type TableLink,
  type TableLinkHandle,
  type TableRuntimeView,
  type ViewsControl,
  viewsControlOf,
} from "@adapttable/core/binding";
import {
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import { slotRender, useTableRuntime } from "../features/providers";
import type { ChromeExtraDraw } from "../features/slotKeys";
import type { StaticTableFeature } from "../features/tableFeature";
import { useSearchInput } from "../useDataTable/useSearchInput";

export type {
  FilterControl,
  FilterRangeControl,
  SearchControl,
  SortControl,
  TableLink,
  ViewsControl,
};

function TableLinkStage({
  link,
  children,
}: {
  readonly link: TableLinkHandle<unknown>;
  readonly children: ReactNode;
}): ReactNode {
  const runtime = useTableRuntime();
  // Each mounted table claims the link for itself; a second table throws.
  // Strict Mode's setup/cleanup/setup releases and claims again.
  useLayoutEffect(() => {
    const owner = {};
    link.claim(owner);
    return () => {
      link.publish(undefined);
      link.release(owner);
    };
  }, [link]);
  // After every table commit. The table's own reader commits in a layout
  // effect below this stage, so the view read here is this render's.
  useLayoutEffect(() => {
    link.publish(runtime.view());
  });
  return children;
}

/**
 * One link for one table. Compose `feature` into that table's `features`.
 *
 * @public
 */
export function useTableLink<TRow>(): TableLink<TRow> & {
  readonly feature: StaticTableFeature;
} {
  const [linked] = useState(() => {
    const link = createTableLink<TRow>();
    const handle = link as TableLinkHandle<unknown>;
    const feature: StaticTableFeature = {
      id: "table-link",
      renders: [
        slotRender<ChromeExtraDraw>(TABLE_LINK_STAGE, (props) => (
          <TableLinkStage link={handle}>
            {props.children(props.chrome, props.props)}
          </TableLinkStage>
        )),
      ],
    };
    return {
      current: link.current,
      publish: link.publish,
      subscribe: link.subscribe,
      revision: link.revision,
      feature,
    };
  });
  return linked;
}

/**
 * The live filter `key`, redrawn when the linked table publishes.
 *
 * @public
 */
export function useFilter<TRow>(
  link: TableLink<TRow>,
  key: string
): FilterControl {
  const view = useLinkedView(link);
  return useMemo(() => filterControlOf(view, key), [view, key]);
}

/** The table a link last published, redrawn on every publish. */
function useLinkedView<TRow>(
  link: TableLink<TRow>
): TableRuntimeView<TRow> | undefined {
  return useSyncExternalStore(link.subscribe, link.current, link.current);
}

/**
 * The linked table's sort: what the toolbar's "Sort by" select offers, the
 * active key and direction, and their setters.
 *
 * @public
 */
export function useSort<TRow>(link: TableLink<TRow>): SortControl {
  const view = useLinkedView(link);
  return useMemo(() => sortControlOf(view), [view]);
}

/**
 * Options for {@link useSearch}.
 *
 * @public
 */
export interface UseSearchOptions {
  /** How long typing pauses before the term commits. Defaults to 300 ms. */
  readonly debounceMs?: number;
}

/**
 * The linked table's search, typed like the toolbar's search box: `value` is
 * the typed text, `set` commits it after `debounceMs` or when the box loses
 * focus, and `clear` commits an empty search at once.
 *
 * @public
 */
export function useSearch<TRow>(
  link: TableLink<TRow>,
  options: UseSearchOptions = {}
): SearchControl {
  const view = useLinkedView(link);
  const control = useMemo(() => searchControlOf(view), [view]);
  const input = useSearchInput(
    control.value,
    control.set,
    options.debounceMs ?? SEARCH_DEBOUNCE_MS
  );
  const { ready, clear } = control;
  const { value, setValue } = input;
  return useMemo(
    () => ({
      ready,
      value,
      set: setValue,
      clear: () => {
        setValue("");
        clear();
      },
    }),
    [ready, value, setValue, clear]
  );
}

/**
 * The linked table's view mode and active row: the declared modes, the mode
 * shown, the active row, and their setters. Not ready until the table
 * composes `views()`.
 *
 * @public
 */
export function useViews<TRow>(link: TableLink<TRow>): ViewsControl {
  const view = useLinkedView(link);
  return useMemo(() => viewsControlOf(view), [view]);
}
