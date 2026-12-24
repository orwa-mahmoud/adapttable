/**
 * Keyboard navigation over table cells — the Angular binding.
 *
 * With it on, the table is one tab stop whose interior the arrow keys reach.
 * The keyboard model lives in core's grid-focus controller: the active cell,
 * the selected range, the key dispatch, copy and the announcement. This
 * adapter configures it from the table's signals, follows its snapshot, moves
 * DOM focus after each render, and merges its attributes into the table's.
 * Off, the attributes are the table's own and nothing listens.
 */
import {
  type CellEdit,
  type CellNavigationChannelsOptions,
  type CellRange,
  type GridCell,
  type GridFocusControllerOptions,
} from "@adapttable/core";
import {
  cellNavigationChannels,
  cellRangeKey,
  createGridFocusController,
  gridCellAttributes,
  gridColumnHeaderAttributes,
  gridContainerAttributes,
  gridFillHandleCell,
  gridRowAttributes,
  isGridColumnSelected,
  reportedCellRange,
  shallowEqualByKeys,
} from "@adapttable/core/binding";
import {
  afterEveryRender,
  assertInInjectionContext,
  computed,
  effect,
  inject,
  Injector,
  type Signal,
  untracked,
} from "@angular/core";

import type { Attrs } from "../attrContracts";
import type { ColumnDef } from "../columnDef";
import type { DataTable } from "../dataTable";
import type { FindInTableState } from "../find/findInTable";
import { onBrowser } from "../hooks/platform";
import { fromStore, type MaybeSignal, readMaybe } from "../store";
import { tableStoreOf } from "../tableStore";

/** What a move, a range or a find walk changes on a cell; its address never. */
const GRID_CELL_KEYS = [
  "tabIndex",
  "aria-selected",
  "data-cell-selected",
  "data-cell-match",
  "data-cell-match-current",
] as const;

/** One cell's record, and what it was made of. */
interface HeldCell {
  readonly base: Attrs;
  readonly grid: ReturnType<typeof gridCellAttributes>;
  readonly attrs: Attrs;
}

/**
 * Options for {@link injectGridFocus}.
 *
 * @public
 */
export interface GridFocusInjectOptions<TRow> {
  /** The table whose cells the keys move between. */
  readonly table: DataTable<TRow>;
  /** Whether cell navigation is on. Off, the table is a plain table. */
  readonly enabled: MaybeSignal<boolean>;
  /**
   * The rows in the order they are drawn, which a cell's row number counts.
   * Give it when groups, a tree or pinned rows draw them in another order
   * than the source holds them. Defaults to the table's rows.
   */
  readonly rows?: Signal<readonly TRow[]>;
  /** Ask a virtual window to render a dataset row before moving DOM focus. */
  readonly scrollToRow?: (rowIndex: number) => void;
  /** Enter or F2 on a cell. */
  readonly onActivate?: (cell: GridCell) => void;
  /**
   * Told the selected rectangle whenever it changes — `null` while only a
   * cell is focused. Defaults to the `onRangeChange` a composed
   * `cellNavigation()` carries.
   */
  readonly onRangeChange?: (range: CellRange | null) => void;
  /**
   * The live find state, when the table composed `findInTable()`. The grid
   * marks those cells and Ctrl/Cmd+F opens the bar.
   */
  readonly find?: Signal<FindInTableState>;
  /**
   * Told a range after a cut has reached the clipboard. A context-menu Cut
   * and Ctrl/Cmd+X both use it.
   */
  readonly onCut?: (range: CellRange) => void;
  /** Original host callbacks, before any per-cell history wrapping. */
  readonly host?: MaybeSignal<CellNavigationChannelsOptions<TRow>["host"]>;
  /** Record an entire paste or fill as one history gesture. */
  readonly recordEdits?: (edits: readonly CellEdit<TRow>[]) => void;
  /** Replay the last edit backwards through the host. */
  readonly onUndo?: () => number;
  /** Replay the last undone edit through the host. */
  readonly onRedo?: () => number;
  /** The injector to run in. Omit to use the current injection context. */
  readonly injector?: Injector;
}

/**
 * Cell navigation for a table: its state, and attribute getters that wrap the
 * table's own with the grid's roles, indices and handlers.
 *
 * @public
 */
export interface GridFocus<TRow> {
  /** Whether cell navigation is on. */
  readonly enabled: Signal<boolean>;
  /** The focused cell, or `null` before the grid has been entered. */
  readonly active: Signal<GridCell | null>;
  /** The selected rectangle, or `null`. */
  readonly range: Signal<CellRange | null>;
  /** Selection corner that can display the fill handle. */
  readonly fillHandleCell: Signal<GridCell | null>;
  /** The rectangle previewed while dragging the fill handle. */
  readonly fillPreview: Signal<CellRange | null>;
  /** Localized title for the fill handle. */
  readonly fillHandleLabel: Signal<string>;
  /** Start the core-owned fill gesture. */
  readonly getFillHandleProps: () => Attrs;
  /** What the grid says as focus moves; render it in a live region. */
  readonly announcement: Signal<string>;
  /** Move focus to a cell. */
  readonly focusCell: (cell: GridCell) => void;
  /**
   * Make a cell the grid's position without moving the page's focus: the cell
   * Tab lands on next.
   */
  readonly trackFocus?: (cell: GridCell) => void;
  /** Select a rectangle, or clear it. Find uses a single cell. */
  readonly selectRange: (range: CellRange | null) => void;
  /** Whether a whole column is the selection. */
  readonly isColumnSelected: (col: number) => boolean;
  /** Select a whole column, or clear the selection when it already is. */
  readonly toggleColumn: (col: number) => void;
  /** The table element's attributes, the grid's merged in. */
  readonly tableAttrs: () => Attrs;
  /** A header cell's attributes, with its column position. */
  readonly headerCellAttrs: (column: ColumnDef<TRow>, col: number) => Attrs;
  /** A body row's attributes, with its row position. */
  readonly rowAttrs: (row: TRow, index: number) => Attrs;
  /**
   * A body cell's attributes: its address, its roving tab stop and the
   * pointer handlers.
   */
  readonly cellAttrs: (
    column: ColumnDef<TRow>,
    index: number,
    col: number
  ) => Attrs;
  /** Copy the selection, or one cell. A cut also tells `GridFocusInjectOptions.onCut`. */
  readonly copyCells: (cell?: GridCell, cut?: boolean) => void;
  /** The grid address of a rendered cell, for a menu opened on it. */
  readonly cellAt: (rowId: string, columnKey: string) => GridCell | undefined;
}

const HEADER_CONTROL =
  "button,input,select,textarea,summary,label,a[href],[contenteditable=true],[role=button]";

/** Whether the click landed on something inside the header that matches. */
function landsWithin(event: MouseEvent, selector: string): boolean {
  const { currentTarget, target } = event;
  if (!(target instanceof Element) || !(currentTarget instanceof Element))
    return false;
  const hit = target.closest(selector);
  return hit !== null && hit !== currentTarget && currentTarget.contains(hit);
}

/**
 * Whether a click does something else than select the column: it landed in a
 * panel opened inside the header, or on a control there. With Ctrl or Cmd held
 * a click on a control selects as well.
 */
function answersElsewhere(event: MouseEvent): boolean {
  if (landsWithin(event, "[role=dialog]")) return true;
  return !event.ctrlKey && !event.metaKey && landsWithin(event, HEADER_CONTROL);
}

/**
 * Keyboard focus over a table's cells.
 *
 * @param options - See `GridFocusInjectOptions`.
 * @returns The grid; see {@link GridFocus}.
 *
 * @public
 */
export function injectGridFocus<TRow>(
  options: GridFocusInjectOptions<TRow>
): GridFocus<TRow> {
  if (!options.injector) assertInInjectionContext(injectGridFocus);
  const injector = options.injector ?? inject(Injector);
  const { table } = options;
  const enabled = computed(() => readMaybe(options.enabled));
  const rows = options.rows ?? table.rows;
  const windowed = (): boolean =>
    table.source().total > table.source().rows.length;
  // A page of a longer list counts the whole list. Otherwise the last row is
  // the last one drawn: a closed group's rows have no place in the grid.
  const rowCount = computed(() => {
    const drawn = table.windowStart() + rows().length;
    return windowed() ? Math.max(table.source().total, drawn) : drawn;
  });

  const channels = computed(() =>
    cellNavigationChannels<TRow>({
      rows: rows(),
      columns: table.columns(),
      firstRowIndex: table.windowStart(),
      pinOffset: table.layout().pinOffset,
      host: options.host
        ? readMaybe(options.host)
        : (table.featureOptions as CellNavigationChannelsOptions<TRow>["host"]),
      record: options.recordEdits ?? (() => undefined),
      undo: options.onUndo ?? (() => 0),
      redo: options.onRedo ?? (() => 0),
    })
  );

  const configuration = computed((): GridFocusControllerOptions<TRow> => ({
    enabled: enabled(),
    rowCount: rowCount(),
    columns: table.columns(),
    rows: rows(),
    getRowId: table.rowKey,
    firstRowIndex: table.windowStart(),
    dir: table.dir(),
    labels: table.labels(),
    onActivate: options.onActivate,
    scrollToRow: options.scrollToRow,
    onFind: options.find
      ? () => {
          options.find?.().openBar?.();
        }
      : undefined,
    onCut: options.onCut,
    ...channels(),
  }));
  const controller = createGridFocusController(untracked(configuration), {
    store: tableStoreOf(injector),
  });
  effect(
    () => {
      controller.configure(configuration());
    },
    { injector }
  );
  const snapshot = fromStore(controller, { injector });

  // Each cell's record, held while nothing it is made of changes. `seen`
  // names the cells of the latest render, so the ones that left the window go.
  const held = new Map<string, HeldCell>();
  const seen = new Set<string>();

  // The DOM follows the state: once a render has produced the cell a move
  // was waiting for, focus it.
  afterEveryRender(
    () => {
      if (!enabled()) return;
      controller.syncFocus();
      if (seen.size > 0 && held.size > 2 * seen.size) {
        for (const key of held.keys()) if (!seen.has(key)) held.delete(key);
      }
      seen.clear();
    },
    { injector }
  );

  // A lone focused cell is not a selection, so it reports `null`, and the
  // host hears only when the reported rectangle changes.
  const onRangeChange = () =>
    options.onRangeChange ??
    (table.featureOptions.onCellRangeChange as
      ((range: CellRange | null) => void) | undefined);
  const wired = computed(() => onRangeChange() !== undefined);
  const reported = computed(() => reportedCellRange(snapshot().range), {
    equal: (left, right) => cellRangeKey(left) === cellRangeKey(right),
  });
  effect(
    () => {
      const range = reported();
      if (!wired()) return;
      untracked(() => {
        onRangeChange()?.(range);
      });
    },
    { injector }
  );

  // A pointer released outside the table would leave a drag armed.
  effect(
    (onCleanup) => {
      if (!enabled() || !onBrowser(injector)) return;
      onCleanup(controller.watchPointerRelease(window));
    },
    { injector }
  );

  const cellAttrs = (
    column: ColumnDef<TRow>,
    index: number,
    col: number
  ): Attrs => {
    const cell = { row: table.windowStart() + index, col };
    const { active, range, fillPreview } = snapshot();
    const find = options.find?.();
    const grid = gridCellAttributes(
      {
        enabled: enabled(),
        columnsWindowed: table.featureOptions.virtualizeColumns === true,
        active,
        firstRowIndex: table.windowStart(),
        range,
        fillPreview,
        matchKeys: find?.open === true ? find.matchKeys : undefined,
        currentMatch: find?.current ?? null,
      },
      cell
    );
    const base = table.cellAttrs(column);
    if (!enabled()) return { ...base, ...grid };
    const key = `${String(cell.row)}:${String(col)}`;
    seen.add(key);
    const known = held.get(key);
    if (
      known?.base === base &&
      shallowEqualByKeys(GRID_CELL_KEYS, known.grid, grid)
    ) {
      return known.attrs;
    }
    const attrs = {
      ...base,
      ...grid,
      onMouseDown: (event: MouseEvent) => {
        controller.pressCell(cell, event);
      },
      onMouseEnter: () => {
        controller.enterCell(cell);
      },
      onMouseUp: controller.releaseCell,
      onFocus: () => {
        controller.trackFocus(cell);
      },
    };
    held.set(key, { base, grid, attrs });
    return attrs;
  };

  return {
    enabled,
    active: computed(() => (enabled() ? snapshot().active : null)),
    range: computed(() => (enabled() ? snapshot().range : null)),
    fillHandleCell: computed(() =>
      gridFillHandleCell({
        enabled: enabled(),
        range: snapshot().range,
        canFill: channels().onFill !== undefined,
      })
    ),
    fillPreview: computed(() => (enabled() ? snapshot().fillPreview : null)),
    fillHandleLabel: computed(() => table.labels().gridFillHandle),
    getFillHandleProps: () => ({ onMouseDown: controller.pressFillHandle }),
    announcement: computed(() => (enabled() ? snapshot().announcement : "")),
    focusCell: controller.focusCell,
    trackFocus: controller.trackFocus,
    selectRange: controller.selectRange,
    isColumnSelected: (col) =>
      isGridColumnSelected(
        {
          enabled: enabled(),
          range: snapshot().range,
          firstRowIndex: table.windowStart(),
          loadedRows: rows().length,
        },
        col
      ),
    toggleColumn: controller.toggleColumn,
    tableAttrs: () => {
      const base = table.tableAttrs();
      if (!enabled()) return base;
      return {
        ...base,
        ...gridContainerAttributes({
          enabled: true,
          windowed: windowed(),
          columnsWindowed: table.featureOptions.virtualizeColumns === true,
          rowCount: rowCount(),
          colCount: table.columns().length,
        }),
        onKeyDown: (event: KeyboardEvent) => {
          if (!event.defaultPrevented) controller.keyDown(event);
        },
        ref: controller.attach,
      };
    },
    headerCellAttrs: (column, col) => ({
      ...table.headerCellAttrs(column),
      ...(enabled()
        ? {
            onClick: (event: MouseEvent) => {
              if (event.defaultPrevented || answersElsewhere(event)) return;
              controller.clickHeader(col, event, column.sortable);
            },
          }
        : {}),
      ...gridColumnHeaderAttributes(
        {
          enabled: enabled(),
          columnsWindowed: table.featureOptions.virtualizeColumns === true,
        },
        col
      ),
    }),
    rowAttrs: (row, index) => ({
      ...table.rowAttrs(row, index),
      ...gridRowAttributes(
        { enabled: enabled(), windowed: windowed() },
        table.windowStart() + index
      ),
    }),
    cellAttrs,
    copyCells: controller.copyCells,
    cellAt: controller.cellAt,
  };
}
