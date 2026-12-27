/** The place `columnGroups()` fills: the headers over groups of columns. */

import type { TableLabels } from "@adapttable/core";
import { featureSlotKey } from "@adapttable/core/binding";
import type { ComponentType, CSSProperties } from "react";

import type {
  KitDesktopGroupCell,
  KitDesktopHeaderCellProps,
  KitGroupHeaderStyle,
} from "./desktopTable";

/** What the header over a group of columns is drawn from. */
export interface ColumnGroupHeaderProps {
  /** The planned cell. */
  readonly cell: KitDesktopGroupCell;
  /** The kit's header cell. */
  readonly HeaderCell: ComponentType<KitDesktopHeaderCellProps>;
  /** The kit's paint for it. */
  readonly paint: (
    cell: KitDesktopGroupCell,
    shared: KitGroupHeaderStyle
  ) => CSSProperties;
  /** The table's labels. */
  readonly labels: Required<TableLabels>;
  /** Collapse or expand the group. */
  readonly onToggle: ((id: string) => void) | undefined;
  /** The host's class for the toggle. */
  readonly toggleClassName: string | undefined;
}

/** The headers over groups of columns. */
export const COLUMN_GROUP_HEADER =
  /* @__PURE__ */ featureSlotKey<ColumnGroupHeaderProps>(
    "column-group-header",
    { single: true }
  );
