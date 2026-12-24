/**
 * How a table's rows draw while they can be edited: each row's own view of
 * the editing state, its editable cells and its unsaved mark.
 *
 * It is published with the editing bundle, so a table that composes no
 * editing never loads it.
 */
import { editFieldName, type FeatureStateKey } from "@adapttable/core/binding";
import { type EditingBundle, isCellEditable } from "@adapttable/core/editing";
import { computed, type ComputedRef, watch } from "vue";

import { pairedStateKey } from "../featureState";
import { renderFeatureSlot } from "../features/tableFeature";
import {
  editableCellSlotKey,
  editingStateKey,
  type RowEditor,
  rowEditorKey,
  type RowPartInput,
} from "../layout/modelChannels";
import {
  lazily,
  type TableCellModel,
  type TableRowModel,
} from "../layout/tableModels";
import { withRowFields } from "../rows/liveRowState";
import { drawnRowEditing, sameDrawnView } from "./editableUnitModel";

/** An array that reads `current` each time it is used, for a stable prop. */
function liveArray<T>(current: () => readonly T[]): readonly T[] {
  return new Proxy([] as T[], {
    get: (_target, key): unknown => Reflect.get(current(), key) as unknown,
    has: (_target, key) => Reflect.has(current(), key),
  });
}

/** Every field of an editing bundle, for a view that reads the current one. */
const EDITING_BUNDLE_FIELDS = [
  "onCellEdit",
  "state",
  "validation",
  "saving",
  "dirty",
  "rowEditing",
  "batch",
  "lifecycle",
  "conflict",
  "conflictLabels",
  "featureHost",
  "activation",
] as const satisfies readonly (keyof EditingBundle<unknown>)[];

/** A bundle whose every field is read from `current` when it is used. */
function liveEditingBundle<TRow>(
  current: () => EditingBundle<TRow> | undefined
): EditingBundle<TRow> {
  const view = {} as EditingBundle<TRow>;
  for (const field of EDITING_BUNDLE_FIELDS) {
    Object.defineProperty(view, field, {
      enumerable: true,
      get: () => current()?.[field],
    });
  }
  return view;
}

/**
 * A row reads editing through a view of the bundle that is replaced only when
 * what the row's cells draw (`drawnRowEditing`) changes. The view reads the
 * current bundle, so a row's actions always act on the latest state, while an
 * edit redraws only the rows it changes.
 */
function createRowEditor<TRow>(input: RowPartInput<TRow>): RowEditor<TRow> {
  const { table, visibleRows, rowFills } = input;
  const editing = input.state.get(editingStateKey<TRow>());
  let latestBundle = editing.value;
  watch(
    editing,
    (bundle) => {
      latestBundle = bundle;
    },
    { flush: "sync" }
  );
  // The drawn rows an editor reads when it moves on (Tab, Enter): read then,
  // so drawing a row does not depend on every other row's data.
  let latestVisibleRows = visibleRows();
  watch(
    visibleRows,
    (rows) => {
      latestVisibleRows = rows;
    },
    { flush: "sync" }
  );
  const liveVisibleRows = liveArray(() => latestVisibleRows);
  const rowTargets = new Map<string, TRow>();
  const rowBundles = new Map<
    string,
    ComputedRef<EditingBundle<TRow> | undefined>
  >();
  const bundleFor = (rowId: string): EditingBundle<TRow> | undefined => {
    let view = rowBundles.get(rowId);
    if (!view) {
      let drawn: readonly unknown[] | undefined;
      view = computed<EditingBundle<TRow> | undefined>((previous) => {
        const next = editing.value;
        const row = rowTargets.get(rowId);
        const current =
          next && row !== undefined
            ? drawnRowEditing(next, {
                row,
                rowId,
                rows: visibleRows(),
                columns: table.columns.value,
                rowKey: table.rowKey,
              })
            : undefined;
        if (previous && drawn && current && sameDrawnView(drawn, current))
          return previous;
        drawn = current;
        return next && liveEditingBundle(() => latestBundle);
      });
      rowBundles.set(rowId, view);
    }
    return view.value;
  };
  // A row that leaves the drawn rows leaves its bundle behind.
  watch(visibleRows, (rows) => {
    const drawn = new Set(rows.map(table.rowKey));
    for (const rowId of rowBundles.keys()) {
      if (drawn.has(rowId)) continue;
      rowBundles.delete(rowId);
      rowTargets.delete(rowId);
    }
  });
  const viewOf = (
    row: TableRowModel<TRow>
  ): EditingBundle<TRow> | undefined => {
    rowTargets.set(row.key, row.row);
    return bundleFor(row.key);
  };
  /** A cell that edits in place, drawn through the kit's editable cell. */
  const editableCell = (
    row: TableRowModel<TRow>,
    cell: TableCellModel<TRow>
  ): TableCellModel<TRow> =>
    isCellEditable(cell.context.column, row.row)
      ? {
          ...cell,
          render: (display) => {
            const bundle = bundleFor(row.key);
            const labels = table.labels.value;
            // Among several open fields the action alone does not say which.
            const named =
              bundle?.batch !== undefined ||
              bundle?.rowEditing?.isEditing(row.key) === true;
            return renderFeatureSlot(editableCellSlotKey<TRow>(), rowFills(), {
              editing: bundle,
              row: row.row,
              rowId: row.key,
              rowIndex: row.index,
              column: cell.context.column,
              rows: liveVisibleRows,
              columns: table.columns.value,
              rowKey: table.rowKey,
              editLabel: named
                ? editFieldName(cell.context.column, labels)
                : labels.editCell,
              undoLabel: labels.undoEdit,
              display,
            });
          },
        }
      : cell;
  return {
    view: viewOf,
    decorate: (row) =>
      withRowFields(
        row,
        // A row's view is replaced only when that row's own edits change.
        viewOf(row)?.dirty?.isRowDirty(row.key)
          ? { attrs: { ...row.attrs, "data-dirty": "" } }
          : {},
        {
          cells: lazily(() => row.cells.map((cell) => editableCell(row, cell))),
        }
      ),
  };
}

/**
 * The editing bundle's channel. Publishing the bundle publishes what draws
 * the rows with it too, whether the binding's own feature or a host's does.
 */
export const EDITING_MODEL: FeatureStateKey<EditingBundle<unknown>> =
  /*#__PURE__*/ pairedStateKey(
    /*#__PURE__*/ editingStateKey<unknown>(),
    /*#__PURE__*/ rowEditorKey<unknown>(),
    createRowEditor
  );
export function editingModelKey<TRow>(): FeatureStateKey<EditingBundle<TRow>> {
  return pairedStateKey(
    editingStateKey<TRow>(),
    rowEditorKey<TRow>(),
    createRowEditor
  );
}
