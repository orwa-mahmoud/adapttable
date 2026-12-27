/** What `selection()` and `bulkActions()` bring antd's own selection column. */
import {
  FeatureSlot,
  FeatureStateScope,
  type KitCheckboxProps,
  ROW_CHECKBOX,
  type SelectionState,
  type TableLabels,
} from "@adapttable/react/adapter";
import { Checkbox as AntdCheckbox, type TableProps } from "antd";
import type { CSSProperties, Key, ReactNode } from "react";

import { ANTD_ROW_SELECTION, type ProposedKeys } from "./antdRowSelection";
import {
  type GroupedDataRecord,
  GroupSelectionCheckbox,
  isAdaptTableExtraRow,
  isAdaptTableGroupRow,
} from "./components/grouping";

/** The header's checkbox; antd draws the one in each row. */
export function Checkbox({
  onCheckedChange,
  label: _label,
  rootPart: _rootPart,
  ...rest
}: Readonly<KitCheckboxProps>) {
  return (
    <AntdCheckbox
      {...rest}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  );
}

/** Uniform shape for antd row-selection checkbox props. */
interface RowSelectionCheckboxProps {
  disabled?: boolean;
  style?: CSSProperties;
  title?: string;
  "aria-label"?: string;
}

/** Selection column cell: group tri-state or antd's leaf checkbox node. */
function selectionCellNode<TRow>(
  record: GroupedDataRecord<TRow>,
  selection: SelectionState,
  labels: Required<TableLabels>,
  getRowId: (row: TRow) => string,
  originNode: ReactNode
): ReactNode {
  if (isAdaptTableExtraRow(record)) return null;
  if (isAdaptTableGroupRow(record)) {
    // A group's footer closes the group its header opened, so a checkbox here
    // would be a second control toggling the same rows. The header owns it.
    if (record.footer === true) return null;
    return (
      <GroupSelectionCheckbox
        group={record}
        selection={selection}
        labels={labels}
      />
    );
  }
  // antd refuses a box between ticked and not on rows that hold `children`, so
  // the rows of a tree that selects whole branches get the kit's own.
  if (selection.isPartlySelected) {
    const id = getRowId(record);
    return (
      <FeatureSlot
        slot={ROW_CHECKBOX}
        props={{
          "aria-label": labels.selectRow,
          checked: selection.isSelected(id),
          indeterminate: selection.isPartlySelected(id),
          onCheckedChange: () => {
            selection.toggle(id);
          },
        }}
      />
    );
  }
  return <>{originNode}</>;
}

/**
 * The selected keys for antd: the array it proposed itself, when the table
 * selected exactly those. antd copies the keys into state of its own, so an
 * equal array of another identity draws every row a second time.
 */
function antdSelectedKeys(
  selectedIds: ReadonlySet<string>,
  { keys }: ProposedKeys
): Key[] {
  return keys?.length === selectedIds.size &&
    keys.every((key) => selectedIds.has(String(key)))
    ? (keys as Key[])
    : [...selectedIds];
}

/** Build antd's rowSelection from the headless selection state. */
function buildRowSelection<TRow>(
  selection: SelectionState | null | undefined,
  proposed: ProposedKeys,
  getRowId: (row: TRow) => string,
  labels: Required<TableLabels>,
  fixedLeft: boolean,
  pinnedSummaryTop: readonly TRow[],
  pinnedSummaryBottom: readonly TRow[]
): TableProps<GroupedDataRecord<TRow>>["rowSelection"] {
  if (!selection) return undefined;
  const isSummary = (record: GroupedDataRecord<TRow>) =>
    pinnedSummaryTop.includes(record as TRow) ||
    pinnedSummaryBottom.includes(record as TRow);
  return {
    // Pin the checkbox column alongside any left-fixed data column.
    fixed: fixedLeft ? "left" : undefined,
    selectedRowKeys: antdSelectedKeys(selection.selectedIds, proposed),
    onChange: (keys) => {
      proposed.keys = keys;
    },
    // `getCheckboxProps` disables the box of every record that is not a row of
    // the host's, so antd reports rows only.
    onSelect: (record) => {
      selection.toggle(getRowId(record as TRow));
    },
    getCheckboxProps: (record): RowSelectionCheckboxProps => {
      const skip =
        isAdaptTableGroupRow(record) ||
        isAdaptTableExtraRow(record) ||
        isSummary(record);
      return {
        disabled: skip || undefined,
        style: skip ? { display: "none" } : undefined,
        title: skip ? undefined : labels.selectRow,
        "aria-label": skip ? undefined : labels.selectRow,
      };
    },
    // Group headers render a tri-state over leaf ids; leaf rows keep antd's node.
    //
    // The part goes on a wrapper INSIDE the cell, not on the cell: antd owns
    // the selection column's <td> and `rowSelection` exposes only its content.
    // Every other adapter tags the cell itself, so this is the one placement
    // that differs — findable, but one element in.
    renderCell: (_checked, record, _index, originNode) => (
      <span data-adapttable-part="selection-cell">
        {isSummary(record)
          ? originNode
          : selectionCellNode(record, selection, labels, getRowId, originNode)}
      </span>
    ),
    // Select-all is driven by the custom `columnTitle` checkbox below; with
    // `columnTitle` set antd never renders its own header checkbox, so an
    // `onSelectAll` callback could never fire.
    columnTitle: (
      <FeatureSlot
        slot={ROW_CHECKBOX}
        props={{
          "data-adapttable-part": "selection-header",
          "aria-label": labels.selectAll,
          checked: selection.headerState === "all",
          indeterminate: selection.headerState === "some",
          onCheckedChange: () => selection.toggleAll(),
        }}
      />
    ),
  };
}

/** Hands the selection column to the table below. */
function Provider({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <FeatureStateScope stateKey={ANTD_ROW_SELECTION} value={buildRowSelection}>
      {children}
    </FeatureStateScope>
  );
}

/** The provider both selection features carry. */
export const ROW_SELECTION_PROVIDER = { Provider };
