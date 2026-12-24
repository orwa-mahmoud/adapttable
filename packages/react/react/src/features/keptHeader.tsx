/**
 * Header filters keep the table's header while there are no rows under it, so
 * the filter that is open in it, and the focus in its field, stay.
 */
import type { ReactNode } from "react";

import { useHeaderStays } from "../chrome/useHeaderStays";
import {
  KEPT_HEADER,
  type KeptHeaderDraw,
  type KeptHeaderProps,
  skeletonOf,
} from "../kit/keptHeader";
import { LoadingRows } from "../kit/loadingRows";
import { LoadingStatus } from "../kit/loadingStatus";
import type { KitTableProps } from "../kit/tableComposition";
import type { DataTableShellResult } from "../shell/shellContract";
import { slotRender } from "./providers";

const NONE: never[] = [];

/**
 * The view of a header over no rows. Totals and extra rows describe rows, so
 * none is drawn. A kit with `emptyInTable` reads why its table has no rows;
 * any other is asked for its desktop table.
 */
function withoutRows<TRow>(
  view: DataTableShellResult<TRow>,
  emptyInTable: boolean
): DataTableShellResult<TRow> {
  const { chrome, tableProps } = view;
  return {
    ...view,
    chrome: {
      ...chrome,
      emptyUnderHeader: true,
      pinnedRows: undefined,
      body: emptyInTable ? chrome.body : "desktop",
    },
    tableProps: {
      ...tableProps,
      emptyUnderHeader: true,
      extraRows: undefined,
      summaryRow: undefined,
      pinnedSummaryTop: NONE,
      pinnedSummaryBottom: NONE,
    },
  };
}

/** What is drawn under the header while rows load, and below the table. */
function whileLoading<TRow>(
  { kit, props, body }: KeptHeaderProps<TRow>,
  view: DataTableShellResult<TRow>
): {
  readonly view: DataTableShellResult<TRow>;
  readonly props: KitTableProps<TRow>;
  readonly below?: ReactNode;
} {
  if (kit.emptyInTable === true) {
    const inTable = skeletonOf(kit, view, props, true);
    const slots = { ...props.slots, empty: inTable, noResults: inTable };
    return { view, props: { ...props, slots } };
  }
  const line = kit.loadingLine;
  if (line === undefined || props.slots?.skeleton != null)
    return { view, props, below: body };
  const count = props.skeletonRows ?? view.source.limit;
  return {
    view: {
      ...view,
      tableProps: {
        ...view.tableProps,
        loadingRows: (Row, Cell, assembly) => (
          <LoadingRows
            Row={Row}
            Cell={Cell}
            assembly={assembly}
            count={count}
            line={line}
          />
        ),
      },
    },
    props,
    below: <LoadingStatus label={view.labels.loading} />,
  };
}

function KeptHeader<TRow>(input: Readonly<KeptHeaderProps<TRow>>): ReactNode {
  const { kit, view, props, headerOffset, body } = input;
  const { chrome } = view;
  const stays = useHeaderStays({
    body: chrome.body,
    emptyVariant: chrome.emptyVariant,
    headerFilters: true,
    isMobile: chrome.isMobile,
    // A load failure is drawn in the place of this body.
    failed: false,
  });
  let table = body;
  let below: ReactNode;
  if (stays) {
    const emptyInTable = kit.emptyInTable === true;
    const empty = withoutRows(view, emptyInTable);
    if (chrome.body === "skeleton") {
      const loading = whileLoading(input, empty);
      table = kit.body(loading.view, headerOffset, loading.props);
      below = loading.below;
    } else {
      table = kit.body(empty, headerOffset, props);
      below = emptyInTable ? undefined : body;
    }
  }
  // One shape with and without rows: the header, its open filter and the
  // focus in it stay the same elements while the rows come and go.
  return (
    <>
      {table}
      {below}
    </>
  );
}

/** The kept header, for `headerFilters()` to compose. */
export const KEPT_HEADER_RENDER = /* @__PURE__ */ slotRender<KeptHeaderDraw>(
  KEPT_HEADER,
  (props) => <KeptHeader {...props} />
);
