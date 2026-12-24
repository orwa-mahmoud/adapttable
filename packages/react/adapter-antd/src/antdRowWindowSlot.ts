/**
 * Where a grouped or windowed desktop table gets the part of its rows to draw.
 *
 * antd renders through its own `<Table>`, whose virtual mode cannot hold group
 * headers, so grouped entries are windowed around it. The code that does so
 * arrives with the features it serves: antd's grouping and `virtualize`.
 */
import {
  featureSlotKey,
  type GroupedFlatEntry,
} from "@adapttable/react/adapter";
import type { ReactNode, RefObject } from "react";

import type { AntdRowScroll } from "./antdRowScroll";
import type { GroupedDataRecord } from "./components/grouping";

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

/** How much of the table is drawn now. */
export interface DrawnPart {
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
