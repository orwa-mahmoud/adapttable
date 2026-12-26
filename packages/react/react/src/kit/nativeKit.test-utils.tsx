/**
 * A whole kit in native elements, put together the way a kit is: every piece
 * comes from the binding's own builders, and the features are the binding's
 * with these controls. A test mounts {@link NativeTable} and meets a table a
 * reader could use.
 */
import type { FilterDef } from "@adapttable/core";
import { type ReactNode, useState } from "react";

import {
  CommandPaletteChrome,
  type CommandPaletteSlots,
} from "../actions/CommandPaletteChrome";
import {
  ContextMenuChrome,
  type ContextMenuSlots,
} from "../actions/ContextMenuChrome";
import { createAdapterCardsFeature } from "../adapterFeatures/cards";
import {
  type AdapterCommandPaletteProps,
  createAdapterCommandPaletteFeature,
} from "../adapterFeatures/commandPalette";
import {
  type AdapterContextMenuProps,
  createAdapterContextMenuFeature,
} from "../adapterFeatures/contextMenu";
import {
  createAdapterEditHistory,
  createAdapterEditing,
  createAdapterRowEditing,
  createAdapterUndoRedoButtons,
} from "../adapterFeatures/editing";
import { createAdapterExportCsvFeature } from "../adapterFeatures/exportCsv";
import { findButtonRender } from "../adapterFeatures/findButton";
import { createAdapterGroupingFeature } from "../adapterFeatures/grouping";
import {
  createAdapterRowActionsFeature,
  createAdapterRowPinningFeature,
} from "../adapterFeatures/rowActions";
import { createAdapterRowDetailFeatures } from "../adapterFeatures/rowDetail";
import { createAdapterRowReorderFeature } from "../adapterFeatures/rowReorder";
import { createAdapterSearchFeature } from "../adapterFeatures/search";
import {
  createAdapterBulkActionsFeature,
  createAdapterSelectionFeature,
} from "../adapterFeatures/selection";
import { createAdapterTreeFeature } from "../adapterFeatures/tree";
import type { ColumnDef, ColumnInput } from "../columnDef";
import {
  MultiSelectEditorChrome,
  type MultiSelectEditorSlots,
} from "../editing/MultiSelectEditorChrome";
import {
  cellNavigation as coreCellNavigation,
  type CellNavigationOptions,
} from "../features/cell-navigation";
import { densityChooser as coreDensity } from "../features/density";
import {
  collapsibleColumnGroups as coreCollapsibleColumnGroups,
  columnMenu as coreColumnMenu,
  columnSelectionCheckbox as coreColumnSelection,
  headerFilters as coreHeaderFilters,
  print as corePrint,
  savedViews as coreSavedViews,
} from "../features/factories";
import { useTableFeatures } from "../features/featureHost";
import { filters as coreFilters } from "../features/filters";
import { findInTable as coreFindInTable } from "../features/find-in-table";
import { fullscreen as coreFullscreen } from "../features/fullscreen";
import {
  extendFeature,
  FeatureProviders,
  slotRender,
} from "../features/providers";
import {
  ACTIVE_FILTER_CHIPS,
  COLUMN_GROUP_TOGGLE,
  COLUMN_HEADER_RENAME,
  COLUMN_MENU,
  COLUMN_SELECT,
  FILL_HANDLE,
  FILTER_HEADER,
  FILTER_POPOVER,
  FIND_BAR,
  SAVED_VIEWS,
  TOOLBAR_EXTRAS,
} from "../features/slotKeys";
import type {
  StaticTableFeature,
  TableFeature,
} from "../features/tableFeature";
import { urlState } from "../features/url-state";
import {
  ColumnSelectCheckboxChrome,
  type ColumnSelectSlots,
} from "../focus/ColumnSelectCheckbox";
import { FillHandleChrome, type FillHandleSlots } from "../focus/FillHandle";
import { editableCellTestSlots } from "../internal/chromeTestSlots";
import { testPrimitives } from "../internal/testPrimitives";
import { useFrontendData } from "../source/useFrontendData";
import { createMemoryAdapter } from "../url/adapter";
import { createBulkBar } from "./bulkBar";
import {
  createCellEditor,
  createEditableCell,
  type KitCellEditorProps,
} from "./cellEditor";
import { createColumnMenu } from "./columnMenu";
import { createColumnHeaderRename } from "./columnRename";
import {
  createColumnGroupToggle,
  createFindBar,
  createGroupMoreButton,
  createRowEditActions,
  createRowReorderButtons,
  createRowReorderHandle,
  createTreeCell,
  createTreeToggle,
} from "./controls";
import { createDesktopTable, type KitDesktopPaint } from "./desktopTable";
import { createFiltersControl } from "./filtersControl";
import { FILTERS_CONTROL } from "./filtersRegion";
import { createGroupHeader } from "./groupHeader";
import { createMobileCards } from "./mobileCards";
import { createRowActionButtons } from "./rowActions";
import { createSavedViewsMenu } from "./savedViewsMenu";
import { createSortChoice } from "./sortChoice";
import {
  type KitTable,
  type KitTableProps,
  TableComposition,
} from "./tableComposition";
import { createToolbar } from "./toolbar";
import {
  createCommandPaletteButton,
  createDensityButton,
  createExportCsvButton,
  createFindButton,
  createFullscreenButton,
  createPrintButton,
  createUndoRedoButtons,
} from "./toolbarExtras";

const { Button, Checkbox } = testPrimitives;

const RowActionButtons = createRowActionButtons({
  Action: ({
    label,
    icon,
    color,
    disabled,
    reason,
    minTargetSize,
    onClick,
  }) => (
    <button
      type="button"
      aria-label={label}
      title={reason}
      disabled={disabled}
      data-color={color}
      style={{ minHeight: minTargetSize }}
      onClick={onClick}
    >
      {icon ?? label}
    </button>
  ),
  Strip: ({ children }) => <span data-testid="strip">{children}</span>,
  // Entries that are clicked while disabled, as a library's menu items are.
  Menu: ({ label, items }) => (
    <ul aria-label={label}>
      {items.map((item) => (
        <li key={item.key} title={item.reason}>
          <button
            type="button"
            aria-disabled={item.disabled}
            onClick={item.onSelect}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  ),
  iconFor: (action) => (action.key === "delete" ? "🗑" : undefined),
});

const PAINT: KitDesktopPaint = {
  rail: () => undefined,
  cell: () => undefined,
  selectedCell: {},
  headRail: () => undefined,
  leaf: (leaf) => leaf.style,
  group: () => ({}),
  resizeHandle: (style) => style,
};

const DesktopTable = createDesktopTable<object>({
  widths: { expansion: 40, selection: 40, actions: 80 },
  Row: ({ kind: _kind, elementRef, selected: _selected, ...rest }) => (
    <tr ref={elementRef} {...rest} />
  ),
  Cell: ({ kind: _kind, ...rest }) => <td {...rest} />,
  HeaderCell: ({ kind: _kind, railWidth: _railWidth, ...rest }) => (
    <th {...rest} />
  ),
  Foot: (props) => <tfoot {...props} />,
  SortLabel: ({ buttonProps, children }) => (
    <button {...buttonProps} type="button">
      {children}
    </button>
  ),
  usePaint: () => PAINT,
  useChrome: () => ({}),
});

const LOOK = { grid: () => ({}), field: () => ({}), actions: {}, detail: {} };

const MobileCards = createMobileCards<object>({
  CardFrame: ({
    tree: treeToggle,
    select,
    expand,
    body,
    reorder,
    rowEdit,
    actions,
    detail,
  }) => (
    <>
      {treeToggle}
      {select}
      {expand}
      {body}
      {reorder}
      {rowEdit}
      {actions}
      {detail}
    </>
  ),
  FieldLabel: ({ labelled: _labelled, ...rest }) => <span {...rest} />,
  FieldValue: ({ labelled: _labelled, ...rest }) => <span {...rest} />,
  Select: ({ checked, onToggle, "aria-label": label }) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={onToggle}
    />
  ),
  SummaryCard: ({ totals }) => <div data-testid="totals">{totals}</div>,
  summaryPlacement: "after-list",
  useLook: () => LOOK,
  compact: () => false,
  cardProps: () => ({}),
  extraCell: (_part, content) => content,
  useChrome: () => ({}),
});

const { GroupHeaderRow, GroupHeaderCard } = createGroupHeader({
  Row: ({ kind: _kind, elementRef, selected: _selected, ...rest }) => (
    <tr ref={elementRef} {...rest} />
  ),
  Cell: ({ kind: _kind, ...rest }) => <td {...rest} />,
  Checkbox,
  Toggle: ({ expanded, label, onToggle }) => (
    <button
      type="button"
      aria-expanded={expanded}
      aria-label={label}
      onClick={onToggle}
    />
  ),
  Text: ({ kind: _kind, ...rest }) => <span {...rest} />,
  Card: ({ compact: _compact, head, aggregates, ...data }) => (
    <div {...data}>
      {head}
      {aggregates}
    </div>
  ),
  MoreButton: createGroupMoreButton(testPrimitives),
  useLook: () => ({
    row: {},
    labelCell: {},
    head: {},
    cardHead: {},
    cardAggregate: {},
  }),
});

const BulkBar = createBulkBar({
  Frame: ({ count, scope, clear, actions, error, ...data }) => (
    <div {...data}>
      {count}
      {scope ? (
        <div {...scope.attributes}>
          {scope.text}
          {scope.button}
        </div>
      ) : null}
      {clear}
      {actions}
      {error}
    </div>
  ),
  Text: ({ kind: _kind, ...rest }) => <span {...rest} />,
  Button: ({ kind: _kind, busy, icon, color, reason, children, ...rest }) => (
    <button
      type="button"
      aria-busy={busy}
      title={reason}
      data-color={color}
      {...rest}
    >
      {icon}
      {children}
    </button>
  ),
});

/** The options of a choice of one, in a native select. */
function Choice({
  ctrl,
  label,
  className,
  aria,
  onKeyDown,
}: Readonly<KitCellEditorProps>) {
  return (
    <select
      ref={ctrl.focusRef}
      aria-label={label}
      className={className}
      value={ctrl.draft}
      {...aria}
      onChange={(event) => ctrl.setDraft(event.currentTarget.value)}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
    >
      {ctrl.selectOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

const MULTI_SLOTS: MultiSelectEditorSlots = {
  Checkbox: ({ label, checked, onToggle, onKeyDown, focusRef }) => (
    <label>
      <input
        ref={focusRef}
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        onKeyDown={onKeyDown}
      />
      {label}
    </label>
  ),
};

/** A kit's cell editors; `rendersError` puts the message in the input. */
function editorsOf(rendersError: boolean) {
  const Editor = createCellEditor({
    Checkbox: ({ ctrl, label, aria, checked, onCheckedChange, onKeyDown }) => (
      <input
        ref={ctrl.focusRef}
        type="checkbox"
        aria-label={label}
        {...aria}
        checked={checked}
        onChange={(event) => onCheckedChange(event.currentTarget.checked)}
        onKeyDown={onKeyDown}
      />
    ),
    MultiSelect: ({ ctrl, label, onKeyDown }) => (
      <MultiSelectEditorChrome
        ctrl={ctrl}
        label={label}
        onKeyDown={onKeyDown}
        slots={MULTI_SLOTS}
      />
    ),
    Select: Choice,
    Input: ({ ctrl, label, className, aria, error, type, onKeyDown }) => (
      <>
        <input
          ref={ctrl.focusRef}
          type={type}
          aria-label={label}
          className={className}
          {...aria}
          value={ctrl.draft}
          onChange={(event) => ctrl.setDraft(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          onBlur={ctrl.commitOnBlur}
        />
        {rendersError && error ? (
          <span data-testid="kit-message">{error}</span>
        ) : null}
      </>
    ),
    rendersError,
  });
  return createEditableCell({
    Editor,
    slots: editableCellTestSlots,
    rendersError,
  });
}

/** Edit a cell in place. */
export const editing = createAdapterEditing(editorsOf(false));
/** Edit a cell in place, with a kit whose input shows its own message. */
export const editingWithMessage = createAdapterEditing(editorsOf(true));
/** Keep the edits, to take them back. */
export const editHistory = createAdapterEditHistory();
/** Undo and redo. */
export const undoRedoButtons = createAdapterUndoRedoButtons(
  createUndoRedoButtons(Button)
);
/** Undo and redo held together by the kit's group. */
export const groupedUndoRedoButtons = createAdapterUndoRedoButtons(
  createUndoRedoButtons(Button, ({ children }) => (
    <div role="group" aria-label="History">
      {children}
    </div>
  ))
);
/** Group the rows. */
export const grouping = createAdapterGroupingFeature({
  GroupHeaderRow,
  GroupHeaderCard,
});
/** Export the rows. */
export const exportCsv = createAdapterExportCsvFeature(
  createExportCsvButton(
    ({ busy: _busy, variant: _variant, ...rest }) => (
      <button type="button" {...rest} />
    ),
    ({ status, message }) => (
      <output data-testid="export-progress">{`${status}: ${message}`}</output>
    )
  )
);

/** Run actions over the selected rows. */
export const bulkActions = createAdapterBulkActionsFeature({
  Checkbox,
  BulkBar,
});
/** Select the rows. */
export const selection = createAdapterSelectionFeature(Checkbox);

/** The toolbar's filters button, its popover anchored to it or around it. */
const filtersControl = (filtersPopover: "anchor" | "wrap") => {
  const FiltersControl = createFiltersControl({
    FiltersButton: ({ elementRef, label, count, expanded, open, ...rest }) => (
      <button
        ref={elementRef}
        type="button"
        aria-expanded={expanded}
        data-open={open}
        data-count={count}
        {...rest}
      >
        {label}
      </button>
    ),
    filtersPopover,
  });
  return slotRender(FILTERS_CONTROL, (props) => <FiltersControl {...props} />);
};
const FILTERS_CONTROLS = {
  anchor: filtersControl("anchor"),
  wrap: filtersControl("wrap"),
};

/** A hand-built filter form, opened from the toolbar in a native dialog. */
export const filters = (
  form: ReactNode,
  popover: "anchor" | "wrap" = "anchor",
  mode?: "popover" | "drawer"
): StaticTableFeature =>
  extendFeature(coreFilters(form, { mode }), [
    FILTERS_CONTROLS[popover],
    slotRender(FILTER_POPOVER, (props) => (
      <>
        {props.children}
        {props.open ? (
          <div
            role="dialog"
            aria-label={props.labels.filters}
            data-anchored={props.anchorEl?.textContent ?? undefined}
          >
            {props.filters}
            <button type="button" onClick={props.onClose}>
              Done
            </button>
          </div>
        ) : null}
      </>
    )),
  ]);

/** Edit a whole row in a form of its own. */
export const rowEditing = createAdapterRowEditing(
  editorsOf(false),
  createRowEditActions(testPrimitives, () => undefined)
);

/** Declared filters, their chips above the table. */
export const chipFilters = (
  defs: readonly FilterDef<Person>[]
): TableFeature<Person> =>
  extendFeature(coreFilters<Person>(defs), [
    FILTERS_CONTROLS.anchor,
    slotRender(ACTIVE_FILTER_CHIPS, ({ chips, onClearAll }) => (
      <div data-adapttable-part="chips">
        {chips.map((chip) => (
          <button key={chip.key} type="button" onClick={chip.onRemove}>
            Remove {chip.label}
          </button>
        ))}
        {chips.length > 0 ? (
          <button type="button" onClick={onClearAll}>
            Clear chips
          </button>
        ) : null}
      </div>
    )),
  ]);

/** A filter's text field in each column's header. */
export const headerFilters = (): StaticTableFeature =>
  extendFeature(coreHeaderFilters(), [
    slotRender(FILTER_HEADER, ({ def, source }) => {
      const value = source.extra[def.key];
      return (
        <input
          aria-label={`Filter ${def.key}`}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => {
            source.setExtra(def.key, event.currentTarget.value);
          }}
        />
      );
    }),
  ]);

/** Rows under rows. */
export const tree = createAdapterTreeFeature({
  TreeCell: createTreeCell(testPrimitives),
  TreeToggle: createTreeToggle(testPrimitives),
});

/** A panel under an open row. */
export const { rowDetail } = createAdapterRowDetailFeatures({
  ExpandToggle: ({ id, expanded, onToggle, expandLabel, collapseLabel }) => (
    <button
      type="button"
      aria-expanded={expanded}
      aria-label={expanded ? collapseLabel : expandLabel}
      onClick={() => {
        onToggle(id);
      }}
    />
  ),
});

/** Actions on each row. */
export const rowActions = createAdapterRowActionsFeature(RowActionButtons);
/** Keep rows at an edge. */
export const rowPinning = createAdapterRowPinningFeature(RowActionButtons);

/** Move the rows. */
export const rowReorder = createAdapterRowReorderFeature({
  RowReorderHandle: createRowReorderHandle(testPrimitives),
  RowReorderButtons: createRowReorderButtons(testPrimitives),
});

const ColumnGroupToggle = createColumnGroupToggle(testPrimitives);
/** Fold the columns of a group. */
export const collapsibleColumnGroups = (): StaticTableFeature =>
  extendFeature(coreCollapsibleColumnGroups(), [
    slotRender(COLUMN_GROUP_TOGGLE, (props) => (
      <ColumnGroupToggle {...props} />
    )),
  ]);

const MENU_LOOK = {
  panel: {},
  heading: {},
  search: {},
  bulk: {},
  row: {},
  rowSpacer: {},
  grip: {},
  divider: {},
  submenu: {},
  choice: {},
  renameForm: {},
  renameActions: {},
  accent: "red",
};
const ColumnMenu = createColumnMenu(testPrimitives, () => MENU_LOOK);
const RENAME_LOOK = { root: {}, form: {}, actions: {} };
const HeaderRename = createColumnHeaderRename(
  { ...testPrimitives, editIcon: "\u270e" },
  () => RENAME_LOOK
);
/** Manage the columns, and rename them from their headers. */
export const columnMenu = (
  ...options: Parameters<typeof coreColumnMenu>
): StaticTableFeature =>
  extendFeature(coreColumnMenu(...options), [
    slotRender(COLUMN_MENU, (props) => <ColumnMenu {...props} />),
    slotRender(COLUMN_HEADER_RENAME, (props) => <HeaderRename {...props} />),
  ]);

const VIEWS_LOOK = {
  panel: {},
  row: {},
  divider: {},
  saveRow: {},
  nameInput: {},
};
const SavedViewsMenu = createSavedViewsMenu(
  { ...testPrimitives, deleteIcon: "\u00d7" },
  () => VIEWS_LOOK
);
/** Keep the table's state under a name. */
export const savedViews = (
  ...options: Parameters<typeof coreSavedViews>
): StaticTableFeature =>
  extendFeature(coreSavedViews(...options), [
    slotRender(SAVED_VIEWS, (props) => <SavedViewsMenu {...props} />),
  ]);

const FILL_SLOTS: FillHandleSlots = {
  Handle: ({ label, handleProps }) => (
    <span data-testid="fill-handle" title={label} {...handleProps} />
  ),
};
/** Move from cell to cell, and fill from a selection's corner. */
export const cellNavigation = (
  options?: CellNavigationOptions
): StaticTableFeature =>
  extendFeature(coreCellNavigation(options), [
    slotRender(FILL_HANDLE, (props) => (
      <FillHandleChrome {...props} slots={FILL_SLOTS} />
    )),
  ]);

const COLUMN_SELECT_SLOTS: ColumnSelectSlots = {
  Checkbox: ({ label, checked, onToggle }) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={onToggle}
    />
  ),
};
/** Select a whole column from its header. */
export const columnSelectionCheckbox = (): StaticTableFeature =>
  extendFeature(coreColumnSelection(), [
    slotRender(COLUMN_SELECT, (props) => (
      <ColumnSelectCheckboxChrome {...props} slots={COLUMN_SELECT_SLOTS} />
    )),
  ]);

const CONTEXT_MENU_SLOTS: ContextMenuSlots = {
  Surface: ({ label, children }) => (
    <div role="menu" aria-label={label}>
      {children}
    </div>
  ),
  Item: ({ item, onSelect }) => (
    <button
      type="button"
      role="menuitem"
      aria-disabled={item.disabled}
      onClick={onSelect}
    >
      {item.label}
    </button>
  ),
  Separator: () => <hr />,
};
function NativeContextMenu(props: Readonly<AdapterContextMenuProps>) {
  return <ContextMenuChrome {...props} slots={CONTEXT_MENU_SLOTS} />;
}
/** The menu a right-click opens. */
export const contextMenu = createAdapterContextMenuFeature(NativeContextMenu);

const PALETTE_SLOTS: CommandPaletteSlots = {
  Surface: ({ label, children }) => (
    <div role="dialog" aria-label={label}>
      {children}
    </div>
  ),
  Input: ({ inputProps: { onChange, ref, ...bind } }) => (
    <input
      {...bind}
      ref={ref}
      onChange={(event) => {
        onChange(event.currentTarget.value);
      }}
    />
  ),
  Item: ({ command, itemProps }) => (
    <button type="button" {...itemProps}>
      {command.label}
    </button>
  ),
  Empty: ({ message }) => <p>{message}</p>,
};
function NativePalette(props: Readonly<AdapterCommandPaletteProps>) {
  return <CommandPaletteChrome {...props} slots={PALETTE_SLOTS} />;
}
/** Every action of the table, by typing; opened from the toolbar too. */
export const commandPalette = createAdapterCommandPaletteFeature(
  NativePalette,
  createCommandPaletteButton(Button)
);

const FindBar = createFindBar(testPrimitives);
/** Find in the rows, from the toolbar's button. */
export const findInTable = (): StaticTableFeature =>
  extendFeature(coreFindInTable(), [
    slotRender(FIND_BAR, (props) => <FindBar {...props} />),
    findButtonRender(createFindButton(Button)),
  ]);

const DensityButton = createDensityButton(Button);
/** Choose how tall the rows are. */
export const densityChooser = (): StaticTableFeature =>
  extendFeature(coreDensity(), [
    slotRender(TOOLBAR_EXTRAS, (props) => <DensityButton {...props} />),
  ]);

const FullscreenButton = createFullscreenButton(Button);
/** Fill the screen with the table. */
export const fullscreen = (): StaticTableFeature =>
  extendFeature(coreFullscreen(), [
    slotRender(TOOLBAR_EXTRAS, (props) => <FullscreenButton {...props} />),
  ]);

const PrintButton = createPrintButton(Button);
/** Print the table. */
export const print = (
  ...options: Parameters<typeof corePrint>
): StaticTableFeature =>
  extendFeature(corePrint(...options), [
    slotRender(TOOLBAR_EXTRAS, (props) => <PrintButton {...props} />),
  ]);

/** Rows as cards on a phone. */
export const cards = createAdapterCardsFeature({
  Cards: ({ view }) => <MobileCards {...view.tableProps} />,
  SortChoice: createSortChoice({
    SortSelect: ({ label, value, options, onValueChange }) => (
      <select
        aria-label={label}
        value={value}
        onChange={(event) =>
          onValueChange(event.currentTarget.value || undefined)
        }
      >
        <option value="" />
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    ),
    Button,
  }),
});

/** The search field. */
export const search = createAdapterSearchFeature(({ input }) => (
  <input {...input} />
));

/** The kit's toolbar. */
const Toolbar = createToolbar({
  Frame: ({ start, search, controls }) => (
    <div role="toolbar">
      {start}
      {search}
      {controls}
    </div>
  ),
  Button,
  RowsPerPage: ({ label, value, options, onValueChange }) => (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onValueChange(Number(event.currentTarget.value))}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  ),
});

const kitOf = (showRowsPerPage = false): KitTable => {
  return {
    Frame: ({ rootProps, rootRef, announcers, toolbar, bars, main }) => (
      <div ref={rootRef} {...rootProps}>
        {announcers}
        {toolbar}
        {bars}
        {main}
      </div>
    ),
    toolbar: (props) => (
      <Toolbar {...props} showRowsPerPage={showRowsPerPage} />
    ),
    body: (view) => <DesktopTable {...view.tableProps} />,
    skeleton: () => null,
    empty: (labels) => <p>{labels.noData}</p>,
    error: () => null,
    footer: () => null,
    loadingLine: (width) => <i data-testid="loading-line" style={{ width }} />,
  };
};

/** The ways a kit may set its toolbar up. */
const KITS = {
  plain: kitOf(),
  paged: kitOf(true),
  windowed: { ...kitOf(), windowsLongLists: true },
};

/** The row the tests show. */
export interface Person {
  readonly id: string;
  readonly name: string;
  readonly team: string;
  readonly age: number;
  readonly active: boolean;
  readonly tags: readonly string[];
}

/** What a test gives {@link NativeTable}. */
export type NativeTableProps = Partial<
  Omit<KitTableProps<Person>, "mode" | "source" | "columns">
> & {
  /** The rows. */
  readonly rows: readonly Person[];
  /** The columns. */
  readonly columns: ColumnDef<Person>[];
  /** The address the table opens at. */
  readonly url?: string;
  /**
   * The toolbar as it is, with a page size too, or a kit that draws a window
   * of a long list.
   */
  readonly toolbarKit?: keyof typeof KITS;
  /** The columns as the host nests them, in place of {@link columns}. */
  readonly columnTree?: ColumnInput<Person>[];
  /** Whether the rows are on their way. */
  readonly isLoading?: boolean;
  /** Rows on an endless page, this many at a time. */
  readonly endless?: number;
  /** Exactly the features to compose, without the ones every test table has. */
  readonly composes?: readonly TableFeature<Person>[];
};

/** The kit's table over rows held in the browser. */
export function NativeTable({
  rows,
  columns,
  url = "",
  toolbarKit = "plain",
  columnTree,
  isLoading,
  endless,
  composes,
  ...rest
}: Readonly<NativeTableProps>) {
  const [urlAdapter] = useState(() => createMemoryAdapter(url));
  const source = useFrontendData<Person>({
    data: rows,
    urlAdapter,
    columns,
    isLoading,
    ...(endless === undefined
      ? {}
      : { paginationMode: "infinite" as const, defaults: { limit: endless } }),
  });
  const props = useTableFeatures<KitTableProps<Person>>({
    rowKey: (row) => row.id,
    forceMobile: false,
    ...rest,
    features: composes ?? [
      cards(),
      search(),
      urlState({ adapter: urlAdapter }),
      ...(rest.features ?? []),
    ],
    columns: columnTree ?? columns,
    source,
  });
  return (
    <FeatureProviders props={props}>
      <TableComposition<Person> props={props} kit={KITS[toolbarKit]} />
    </FeatureProviders>
  );
}
