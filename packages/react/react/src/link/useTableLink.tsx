/**
 * A table link and the filter control bound through it.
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
  TABLE_LINK_STAGE,
  type TableLink,
  type TableLinkHandle,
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

export type { FilterControl, FilterRangeControl, TableLink };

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
  const view = useSyncExternalStore(link.subscribe, link.current, link.current);
  return useMemo(() => filterControlOf(view, key), [view, key]);
}
