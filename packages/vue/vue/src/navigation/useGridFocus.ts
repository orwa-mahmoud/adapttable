/** Vue lifetime and DOM attributes over the authoritative neutral grid controller. */
import {
  type CellRange,
  type GridCell,
  type GridFocusControllerOptions,
  sameGridCell,
} from "@adapttable/core";
import {
  cellRangeKey,
  createGridFocusController,
  focusedElement,
  GRID_LABELS,
  gridCellAttributes,
  gridColumnHeaderAttributes,
  gridContainerAttributes,
  gridFillHandleCell,
  type GridFocusState,
  gridRowAttributes,
  isComposingKey,
  isFromPopup,
  isGridColumnSelected,
  reportedCellRange,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
} from "vue";

import { elementRef, toVueAttrs } from "../attrs";
import {
  type ExternalStoreOptions,
  requireScope,
  useDrawnControls,
  useExternalStore,
  useOptionFields,
  useScopeActivity,
} from "../store";
import { injectTableStore } from "../tableStore";
export interface GridFocusOptions<
  TRow,
> extends GridFocusControllerOptions<TRow> {
  /** Reveal a logical column before the pending cell receives focus. */
  readonly scrollToColumn?: (columnIndex: number) => void;
  /** Multi-cell range changes, including the initial null. */
  readonly reportRange?: (range: CellRange | null) => void;
}
/** Whether an event started in a field that is typed or chosen in. */
function isTyping({ target }: Event): boolean {
  return (
    target instanceof Element &&
    target.closest("input,select,textarea,[contenteditable=true]") !== null
  );
}
/** How many cell addresses keep their handlers before the set starts over. */
const CELL_HANDLER_LIMIT = 4096;

export function useGridFocus<TRow>(
  input: MaybeRefOrGetter<GridFocusOptions<TRow>>,
  activity: ExternalStoreOptions = {}
): ComputedRef<GridFocusState> {
  requireScope("useGridFocus");
  const owner = useScopeActivity();
  let disposed = false;
  // Read option by option: a host that writes a new rows array back after an
  // edit changes the rows field alone, and the focus state below reads only
  // what the rows array decides (how many rows are loaded).
  const options = useOptionFields(() => toValue(input));
  const loadedRows = computed(() => options.value.rows.length);
  const columnCount = computed(() => options.value.columns.length);
  const canFill = computed(() => options.value.onFill !== undefined);
  const fillHandleLabel = computed(
    () => options.value.labels?.gridFillHandle ?? GRID_LABELS.gridFillHandle
  );
  const active = computed(
    () =>
      !disposed &&
      owner.value &&
      (toValue(activity.active) ?? true) &&
      options.value.enabled
  );
  const drawn = useDrawnControls(active);
  const configuration = computed(() => ({
    ...options.value,
    enabled: active.value,
  }));
  const controller = createGridFocusController(configuration.value, {
    store: injectTableStore(),
  });
  watch(configuration, (next) => controller.configure(next), { flush: "sync" });
  const snapshot = useExternalStore(controller, { active });
  watch(
    () => snapshot.value.active?.col,
    (col) => {
      if (active.value && col !== undefined)
        options.value.scrollToColumn?.(col);
    },
    { flush: "sync" }
  );
  const element = shallowRef<HTMLElement | null>(null);
  const attach = elementRef<HTMLElement>((node) => {
    element.value = node;
    controller.attach(node);
  });
  const run = (action: () => void): void => {
    if (active.value && !disposed) action();
  };
  const focusCell = (cell: GridCell): void =>
    run(() => controller.focusCell(cell));
  const selectRange = (range: CellRange | null): void =>
    run(() => controller.selectRange(range));
  const pressCell = (cell: GridCell, event: MouseEvent): void =>
    run(() => controller.pressCell(cell, event));
  const enterCell = (cell: GridCell): void =>
    run(() => controller.enterCell(cell));
  const trackFocus = (cell: GridCell): void =>
    run(() => controller.trackFocus(cell));
  const pressFill = (event: MouseEvent): void =>
    run(() => controller.pressFillHandle(event));
  const clickHeader = (
    col: number,
    event: MouseEvent,
    sortable?: boolean
  ): void => {
    run(() => controller.clickHeader(col, event, sortable));
  };
  const keyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || isComposingKey(event) || event.altKey) return;
    const target = event.target;
    if (target instanceof Element && target !== event.currentTarget) {
      // An open editor keeps its own keys. A control inside the cell — the
      // activator a committed edit hands focus back to — is still the grid.
      if (target.closest("input, textarea, select, [contenteditable='true']"))
        return;
      if (!target.closest("[data-grid-cell]")) return;
    }
    run(() => controller.keyDown(event));
  };
  const syncFocus = (): void => {
    const focused =
      element.value && focusedElement(element.value.ownerDocument);
    if (active.value && !focused?.closest('[data-adapttable-part="find-bar"]'))
      controller.syncFocus();
  };
  watch(
    [
      snapshot,
      () => options.value.rows,
      () => options.value.currentMatch,
      element,
      active,
    ],
    syncFocus,
    { flush: "post" }
  );
  watch(
    [active, element],
    ([on, node], _previous, cleanup) => {
      if (!on || !node) return;
      const target = node.ownerDocument.defaultView;
      if (target) cleanup(controller.watchPointerRelease(target));
    },
    { immediate: true, flush: "sync" }
  );
  watch(
    [
      () => cellRangeKey(reportedCellRange(snapshot.value.range)),
      () => options.value.reportRange,
      active,
    ],
    () => {
      if (active.value)
        options.value.reportRange?.(reportedCellRange(snapshot.value.range));
    },
    { immediate: true, flush: "sync" }
  );
  onScopeDispose(() => {
    disposed = true;
    controller.configure({
      ...options.value,
      enabled: false,
      onPaste: undefined,
      onFill: undefined,
      onCut: undefined,
      onUndo: undefined,
      onRedo: undefined,
      onRangeChange: undefined,
    });
    controller.releasePointer();
    controller.attach(null);
  });
  // A cell's handlers depend only on its address, so they are kept: a focus
  // move changes the attributes of the cells it moves between, not every
  // cell's handlers, and so redraws only those rows. Kept for at most
  // CELL_HANDLER_LIMIT addresses, so a long scroll does not grow it unbounded.
  const cellHandlers = new Map<string, Record<string, unknown>>();
  const handlersFor = (cell: GridCell): Record<string, unknown> => {
    const key = `${String(cell.row)}:${String(cell.col)}`;
    let handlers = cellHandlers.get(key);
    if (!handlers) {
      if (cellHandlers.size >= CELL_HANDLER_LIMIT) cellHandlers.clear();
      handlers = {
        onMouseDown: (event: MouseEvent) => {
          if (isFromPopup(event.currentTarget, event.target)) return;
          // A press in an open editor places its caret: the cell is chosen.
          if (isTyping(event) && sameGridCell(cell, snapshot.value.active))
            return;
          pressCell(cell, event);
        },
        onMouseEnter: () => enterCell(cell),
        onMouseUp: () => run(controller.releaseCell),
        // It bubbles, so a control in the cell brings the grid along.
        onFocusin: (event: FocusEvent) => {
          if (!isFromPopup(event.currentTarget, event.target)) trackFocus(cell);
        },
      };
      cellHandlers.set(key, handlers);
    }
    return handlers;
  };
  return computed(() => {
    const current = options.value;
    const enabled = active.value;
    const first = current.firstRowIndex ?? 0;
    const {
      active: focused,
      range,
      fillPreview,
      announcement,
    } = snapshot.value;
    const windowed = current.rowCount > loadedRows.value;
    const getCellProps = (cell: GridCell): Record<string, unknown> =>
      toVueAttrs({
        ...gridCellAttributes(
          {
            enabled,
            columnsWindowed: current.columnsWindowed === true,
            active: focused,
            firstRowIndex: first,
            range,
            fillPreview,
            matchKeys: current.matchKeys,
            currentMatch: current.currentMatch,
          },
          cell
        ),
        ...(enabled ? handlersFor(cell) : {}),
      });
    const getRowProps = (index: number) =>
      gridRowAttributes({ enabled, windowed }, index);
    return {
      enabled,
      active: enabled ? focused : null,
      range: enabled ? range : null,
      announcement: enabled ? announcement : "",
      fillPreview: enabled ? fillPreview : null,
      fillHandleCell: gridFillHandleCell({
        enabled,
        range,
        canFill: canFill.value,
      }),
      fillHandleLabel: fillHandleLabel.value,
      getFillHandleProps: () =>
        toVueAttrs({
          onMouseDown: pressFill,
        }),
      getGridProps: () =>
        toVueAttrs({
          ...gridContainerAttributes({
            enabled,
            windowed,
            columnsWindowed: current.columnsWindowed === true,
            rowCount: current.rowCount,
            colCount: columnCount.value,
          }),
          ...(enabled
            ? {
                ref: attach,
                // A virtual body may mount later without changing its logical data.
                onVnodeMounted: syncFocus,
                onVnodeUpdated: syncFocus,
                onKeyDown: keyDown,
              }
            : {}),
        }),
      getCellProps,
      getRowProps,
      getCellPropsAt: (index, col) => getCellProps({ row: first + index, col }),
      getRowPropsAt: (index) => getRowProps(first + index),
      getColumnHeaderProps: (col, header = {}) =>
        toVueAttrs({
          ...gridColumnHeaderAttributes(
            { enabled, columnsWindowed: current.columnsWindowed === true },
            col
          ),
          ...(enabled
            ? {
                onClick: (event: MouseEvent) => {
                  if (!event.defaultPrevented)
                    clickHeader(col, event, header.sortable);
                },
              }
            : {}),
        }),
      columnCheckbox:
        drawn.value && current.enabled && current.headerCheckbox === true,
      isColumnSelected: (col) =>
        isGridColumnSelected(
          {
            enabled,
            range,
            firstRowIndex: first,
            loadedRows: loadedRows.value,
          },
          col
        ),
      toggleColumn: (col) => run(() => controller.toggleColumn(col)),
      selectColumn: (col, extend) =>
        run(() => controller.selectColumn(col, extend)),
      focusCell,
      trackFocus,
      selectRange,
      copyCells: (cell, cut) => run(() => controller.copyCells(cell, cut)),
      cellAt: controller.cellAt,
    };
  });
}
