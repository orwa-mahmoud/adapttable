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
  type PaginationControl,
  paginationControlOf,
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
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";

import { slotRender, useTableRuntime } from "../features/providers";
import type { ChromeExtraDraw } from "../features/slotKeys";
import type { StaticTableFeature } from "../features/tableFeature";
import { TABLE_RUNTIME_RENDER } from "../features/tableRuntime";
import { useSearchInput } from "../useDataTable/useSearchInput";
import { useLinkedControl } from "./linkedControl";

export type {
  FilterControl,
  FilterRangeControl,
  PaginationControl,
  SearchControl,
  SortControl,
  TableLink,
  ViewsControl,
} from "@adapttable/core/binding";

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
        TABLE_RUNTIME_RENDER,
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
 * The live filter `key`, redrawn when what it shows changes. Its setters
 * write through the table's latest render.
 *
 * @public
 */
export function useFilter<TRow>(
  link: TableLink<TRow>,
  key: string
): FilterControl {
  const read = useCallback(
    (view: TableRuntimeView<TRow> | undefined) => filterControlOf(view, key),
    [key]
  );
  const control = useLinkedControl(link, read);
  return useMemo(() => {
    const latest = (): FilterControl => read(link.current());
    const { range } = control;
    return {
      ...control,
      set: (value) => latest().set(value),
      clear: () => latest().clear(),
      range:
        range === undefined
          ? undefined
          : {
              ...range,
              setStart: (value) => latest().range?.setStart(value),
              setEnd: (value) => latest().range?.setEnd(value),
            },
    };
  }, [control, link, read]);
}

/**
 * The linked table's sort: what the toolbar's "Sort by" select offers, the
 * active key and direction, and their setters.
 *
 * @public
 */
export function useSort<TRow>(link: TableLink<TRow>): SortControl {
  const control = useLinkedControl(link, sortControlOf<TRow>);
  return useMemo(() => {
    const latest = (): SortControl => sortControlOf(link.current());
    return {
      ...control,
      set: (key, direction) => latest().set(key, direction),
      toggleDirection: () => latest().toggleDirection(),
      clear: () => latest().clear(),
    };
  }, [control, link]);
}

/**
 * The linked table's paging, for a pager the app draws: the page, the page
 * count, the page size and the sizes to offer, the row range and total, and
 * the setters. Its fields are the props of each kit's `PaginationFooter`, so
 * `<PaginationFooter {...pagination} />` draws the kit's own pager. Compose it
 * with `pager={false}` to leave the table's pager out.
 *
 * @public
 */
export function usePagination<TRow>(link: TableLink<TRow>): PaginationControl {
  const control = useLinkedControl(link, paginationControlOf<TRow>);
  return useMemo(() => {
    const latest = (): PaginationControl => paginationControlOf(link.current());
    return {
      ...control,
      onPageChange: (page) => latest().onPageChange(page),
      onLimitChange: (limit) => latest().onLimitChange(limit),
    };
  }, [control, link]);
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
  const control = useLinkedControl(link, searchControlOf<TRow>);
  const commit = useCallback(
    (text: string) => searchControlOf(link.current()).set(text),
    [link]
  );
  const clear = useCallback(
    () => searchControlOf(link.current()).clear(),
    [link]
  );
  const input = useSearchInput(
    control.value,
    commit,
    options.debounceMs ?? SEARCH_DEBOUNCE_MS
  );
  const { ready } = control;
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
  const control = useLinkedControl(link, viewsControlOf<TRow>);
  return useMemo(() => {
    const latest = (): ViewsControl => viewsControlOf(link.current());
    return {
      ...control,
      setMode: (key) => latest().setMode(key),
      setActiveRow: (id) => latest().setActiveRow(id),
    };
  }, [control, link]);
}
