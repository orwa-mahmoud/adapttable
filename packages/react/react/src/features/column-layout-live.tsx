/**
 * User column layout — hide / order / pin / resize / collapse.
 *
 * The three-prop table only honours declared `hidden` and declared order.
 * This entry mounts {@link useColumnLayout} when a layout-owning feature
 * is composed.
 */

import {
  autoSizeColumns as autoSizeAllColumns,
  type Props,
} from "@adapttable/core";
import {
  columnFlexShares,
  columnPinInsets,
  columnSizeStyle,
  mergeProps,
} from "@adapttable/core/binding";
import { type ReactNode, useCallback, useMemo } from "react";

import type { ColumnDef } from "../columnDef";
import { COLUMN_PINS, type ColumnPins } from "../columns/columnPins";
import { flattenColumns } from "../columns/flattenColumnTree";
import {
  applyReactColumnNames,
  visibleReactColumns,
} from "../columns/reactColumns";
import { resolveColumns } from "../columns/resolveColumns";
import { useColumnLayout } from "../columns/useColumnLayout";
import { FeatureStateScope } from "./featureState";
import { type FeatureRender, slotRender } from "./providers";
import {
  type ChromeExtraDraw,
  type ChromeExtraSlotProps,
  COLUMN_LAYOUT_LIVE,
} from "./slotKeys";
import {
  COLUMN_PINS_STATE,
  COLUMN_SIZING_STATE,
  type ColumnSizingState,
} from "./stateKeys";

function LiveColumnLayout<TRow>({
  chrome,
  props,
  children,
  pins,
}: Readonly<
  ChromeExtraSlotProps<TRow> & {
    /** Places pinned columns, for a kit whose own table does not. */
    pins?: ColumnPins;
  }
>): ReactNode {
  // Kept across renders: a render that changes no column hands every row the
  // columns it had.
  const flattened = useMemo(
    () => flattenColumns(props.columns),
    [props.columns]
  );
  const declaredColumns = useMemo(
    () => resolveColumns(flattened.leaves, props.locale),
    [flattened.leaves, props.locale]
  );
  const columnLayout = useColumnLayout({
    columns: declaredColumns,
    layout: props.columnLayout,
    onLayoutChange: props.onColumnLayoutChange,
    onColumnRename: props.onColumnRename,
    defaultColumnLayout: props.defaultColumnLayout,
    collapsibleColumnGroups: props.collapsibleColumnGroups === true,
    columnGroups: flattened.groups,
  });
  const { visibleColumns, state } = columnLayout;
  // The grouped model and the edit sessions read these: a new list rebuilds
  // them.
  const allColumns = useMemo(
    () => applyReactColumnNames(declaredColumns, state.names),
    [declaredColumns, state.names]
  );
  const { isMobile, droppedColumns } = chrome;
  const columns = useMemo(
    () =>
      visibleReactColumns(
        visibleColumns,
        isMobile ? "mobile" : "desktop"
      ).filter((column) => !droppedColumns.includes(column.key)),
    [visibleColumns, isMobile, droppedColumns]
  );
  // A pinned column stands clear of the pinned ones drawn before it.
  const pinOffset = useMemo(() => {
    const insets = columnPinInsets(columns, {
      pinned: state.pinned,
      widths: state.widths,
    });
    return (key: string) => insets.get(key);
  }, [columns, state.pinned, state.widths]);
  // The table sized its cells before this layout: a width the user dragged, and
  // the shares of the columns still shown, are known only here.
  const { getCellProps, getHeaderCellProps } = chrome.table;
  const cellSizing = useMemo(() => {
    const shares = columnFlexShares({
      columns,
      fitColumns: props.fitColumns,
      widths: state.widths,
    });
    const sized = (column: ColumnDef<TRow>, cell: Props | undefined) => {
      const style = columnSizeStyle(column, shares, state.widths[column.key]);
      return style ? mergeProps({ style }, cell) : cell;
    };
    const live: Pick<
      ChromeExtraSlotProps<TRow>["chrome"]["table"],
      "getCellProps" | "getHeaderCellProps"
    > = {
      getCellProps: (column, cell) => getCellProps(column, sized(column, cell)),
      getHeaderCellProps: (column, cell) =>
        getHeaderCellProps(column, sized(column, cell)),
    };
    return live;
  }, [
    getCellProps,
    getHeaderCellProps,
    columns,
    props.fitColumns,
    state.widths,
  ]);
  const root = chrome.rootRef;
  const autoSizeColumns = useCallback(() => {
    if (!root.current) return;
    autoSizeAllColumns(
      root.current,
      columnLayout.visibleColumns.map((column) => column.key),
      columnLayout.setWidth
    );
  }, [columnLayout, root]);
  const autoSizeColumn = useCallback(
    (key: string) => {
      if (!root.current) return;
      autoSizeAllColumns(root.current, [key], columnLayout.setWidth);
    },
    [columnLayout, root]
  );
  const sizing = useMemo(
    (): ColumnSizingState => ({ autoSizeColumns, autoSizeColumn }),
    [autoSizeColumns, autoSizeColumn]
  );
  return (
    <FeatureStateScope stateKey={COLUMN_PINS_STATE} value={pins}>
      <FeatureStateScope stateKey={COLUMN_SIZING_STATE} value={sizing}>
        {children({
          ...chrome,
          table: { ...chrome.table, ...cellSizing },
          allColumns,
          columns,
          columnLayout: { ...columnLayout, pinOffset },
          columnGroups: flattened.groups,
        })}
      </FeatureStateScope>
    </FeatureStateScope>
  );
}

/**
 * How a layout feature applies the column layout: with the binding's own pin
 * geometry, or without it.
 *
 * @public
 */
export type ColumnLayoutRender = FeatureRender<never>;

/** The column layout, its pinned columns placed by the binding. */
export const COLUMN_LAYOUT_LIVE_RENDER: ColumnLayoutRender =
  /* @__PURE__ */ slotRender<ChromeExtraDraw>(COLUMN_LAYOUT_LIVE, (props) => (
    <LiveColumnLayout {...props} pins={COLUMN_PINS} />
  ));

/**
 * The column layout for a kit whose own table places pinned columns. It loads
 * no pin geometry.
 *
 * @public
 */
export const NATIVE_PINS_LAYOUT_RENDER: ColumnLayoutRender =
  /* @__PURE__ */ slotRender<ChromeExtraDraw>(COLUMN_LAYOUT_LIVE, (props) => (
    <LiveColumnLayout {...props} />
  ));
