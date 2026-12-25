/**
 * Where a grouped or windowed desktop table gets the part of its rows to draw.
 *
 * antd renders through its own `<Table>`, whose virtual mode cannot hold group
 * headers, so grouped entries are windowed around it. The code that does so
 * arrives with the features it serves: antd's grouping and `virtualize`.
 */
import type { ColumnDef, SelectionState } from "@adapttable/react";
import {
  featureSlotKey,
  type GroupedFlatEntry,
  type TableLabels,
} from "@adapttable/react/adapter";
import type { ReactNode, RefObject } from "react";

import type { AntdRowScroll } from "./antdRowScroll";
import type { BuildColumnsGrouping } from "./columns";
import type {
  AdaptTableGroupRow,
  GroupedDataRecord,
} from "./components/grouping";

/** The run of a grouped table's entries that is drawn. */
export interface GroupRowWindow {
  /** antd's records for that run, between the space above and below it. */
  readonly records: <TRow>(
    entries: readonly GroupedFlatEntry<TRow>[]
  ) => readonly GroupedDataRecord<TRow>[];
  /** What a drawn entry's row carries, by antd's own count of the records. */
  readonly rowAttrs: (
    antdIndex: number | undefined,
    pinnedAbove: number
  ) =>
    | {
        /** Measures the row; antd hands it on to the row's element. */
        readonly ref?: (node: Element | null) => void;
        /** The entry's place among all of them. */
        readonly "data-index": number;
      }
    | undefined;
}

/** How a grouped table's groups become antd rows and cells. */
export interface AntdGroupRows {
  /** antd's records for the grouped entries. */
  readonly records: <TRow>(
    entries: readonly GroupedFlatEntry<TRow>[]
  ) => readonly GroupedDataRecord<TRow>[];
  /** The cell props of a group row in one column. */
  readonly cell: (
    base: Record<string, unknown>,
    columnKey: string,
    columnIndex: number,
    record: AdaptTableGroupRow,
    grouping: BuildColumnsGrouping
  ) => Record<string, unknown>;
  /** What a group row shows in one column. */
  readonly content: <TRow>(
    column: ColumnDef<TRow>,
    columnIndex: number,
    record: AdaptTableGroupRow,
    grouping: BuildColumnsGrouping,
    labels: Required<TableLabels>
  ) => ReactNode;
  /** The checkbox that selects a whole group. */
  readonly select: (
    group: AdaptTableGroupRow,
    selection: SelectionState,
    labels: Required<TableLabels>
  ) => ReactNode;
}

/** How much of the table is drawn now, and what draws its groups. */
export interface DrawnPart {
  /** What draws the group rows; none while nothing groups. */
  readonly groupRows: AntdGroupRows | undefined;
  /** The grouped entries in the window, when a grouped table is windowed. */
  readonly window: GroupRowWindow | undefined;
  /** The page is being printed, so every row is drawn. */
  readonly printing: boolean;
}

/** What the desktop table asks its window with. */
export interface AntdRowWindowProps {
  /** Every group and row, when the table is grouped. */
  readonly entries: readonly { readonly key: string }[] | undefined;
  /** Whether those entries are windowed. */
  readonly enabled: boolean;
  /** Whether a print has to open a window, this one's or antd's own. */
  readonly printable: boolean;
  readonly rowScroll: AntdRowScroll;
  readonly rootRef: RefObject<HTMLElement | null>;
  /** Whether the rows scroll in a box of their own. */
  readonly inBox: boolean;
  readonly estimateRowSize: number | undefined;
  readonly overscan: number | undefined;
  readonly scrollMargin: number | undefined;
  readonly children: (drawn: DrawnPart) => ReactNode;
}

/** The window of the desktop rows; without one, all of them are drawn. */
export const ANTD_ROW_WINDOW =
  /* @__PURE__ */ featureSlotKey<AntdRowWindowProps>("antd-row-window", {
    single: true,
  });
