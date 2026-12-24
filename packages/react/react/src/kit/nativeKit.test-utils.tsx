/**
 * A whole kit in native elements, put together the way a kit is: every piece
 * comes from the binding's own builders, and the features are the binding's
 * with these controls. A test mounts {@link NativeTable} and meets a table a
 * reader could use.
 */
import { type ReactNode, useState } from "react";

import {
  createAdapterEditHistory,
  createAdapterEditing,
  createAdapterUndoRedoButtons,
} from "../adapterFeatures/editing";
import { createAdapterExportCsvFeature } from "../adapterFeatures/exportCsv";
import { createAdapterGroupingFeature } from "../adapterFeatures/grouping";
import type { ColumnDef } from "../columnDef";
import {
  MultiSelectEditorChrome,
  type MultiSelectEditorSlots,
} from "../editing/MultiSelectEditorChrome";
import { densityChooser as coreDensity } from "../features/density";
import {
  bulkActions as coreBulkActions,
  print as corePrint,
} from "../features/factories";
import { useTableFeatures } from "../features/featureHost";
import { filters as coreFilters } from "../features/filters";
import { fullscreen as coreFullscreen } from "../features/fullscreen";
import {
  extendFeature,
  FeatureProviders,
  slotRender,
} from "../features/providers";
import { BULK_BAR, FILTER_POPOVER, TOOLBAR_EXTRAS } from "../features/slotKeys";
import type { StaticTableFeature } from "../features/tableFeature";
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
import { createGroupMoreButton } from "./controls";
import { createDesktopTable, type KitDesktopPaint } from "./desktopTable";
import { createGroupHeader } from "./groupHeader";
import { createMobileCards } from "./mobileCards";
import { createRowActionButtons } from "./rowActions";
import {
  type KitTable,
  type KitTableProps,
  TableComposition,
} from "./tableComposition";
import { createToolbar } from "./toolbar";
import {
  createDensityButton,
  createExportCsvButton,
  createFullscreenButton,
  createPrintButton,
  createUndoRedoButtons,
} from "./toolbarExtras";

const { Button, Checkbox } = testPrimitives;

const RowActions = createRowActionButtons({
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
  Checkbox,
  SortLabel: ({ buttonProps, children }) => (
    <button {...buttonProps} type="button">
      {children}
    </button>
  ),
  RowActions,
  usePaint: () => PAINT,
  useChrome: () => ({}),
});

const LOOK = { grid: () => ({}), field: () => ({}), actions: {}, detail: {} };

const MobileCards = createMobileCards<object>({
  CardFrame: ({ select, body, actions }) => (
    <>
      {select}
      {body}
      {actions}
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
  RowActions,
  SummaryCard: () => null,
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
export const bulkActions = (
  actions: Parameters<typeof coreBulkActions>[0]
): StaticTableFeature =>
  extendFeature(coreBulkActions(actions), [
    slotRender(BULK_BAR, (props) => <BulkBar {...props} />),
  ]);

/** A hand-built filter form, opened from the toolbar in a native dialog. */
export const filters = (form: ReactNode): StaticTableFeature =>
  extendFeature(coreFilters(form), [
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

/** The kit's toolbar, its filters popover anchored or wrapped. */
const toolbarOf = (filtersPopover: "anchor" | "wrap") =>
  createToolbar({
    Frame: ({ start, search, controls }) => (
      <div role="toolbar">
        {start}
        {search}
        {controls}
      </div>
    ),
    Search: ({ input }) => <input {...input} />,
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

const kitOf = (
  filtersPopover: "anchor" | "wrap",
  showRowsPerPage = false
): KitTable => {
  const Toolbar = toolbarOf(filtersPopover);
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
    body: (view) =>
      view.table.isMobile ? (
        <MobileCards {...view.tableProps} />
      ) : (
        <DesktopTable {...view.tableProps} />
      ),
    skeleton: () => null,
    empty: (labels) => <p>{labels.noData}</p>,
    error: () => null,
    footer: () => null,
  };
};

/** The ways a kit may set its toolbar up. */
const KITS = {
  anchor: kitOf("anchor"),
  wrap: kitOf("wrap"),
  paged: kitOf("anchor", true),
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
  /** Filters anchored to their button, wrapped around it, or a page size too. */
  readonly toolbarKit?: keyof typeof KITS;
};

/** The kit's table over rows held in the browser. */
export function NativeTable({
  rows,
  columns,
  url = "",
  toolbarKit = "anchor",
  ...rest
}: Readonly<NativeTableProps>) {
  const [urlAdapter] = useState(() => createMemoryAdapter(url));
  const source = useFrontendData<Person>({ data: rows, urlAdapter, columns });
  const props = useTableFeatures<KitTableProps<Person>>({
    rowKey: (row) => row.id,
    forceMobile: false,
    ...rest,
    columns,
    source,
  });
  return (
    <FeatureProviders props={props}>
      <TableComposition<Person> props={props} kit={KITS[toolbarKit]} />
    </FeatureProviders>
  );
}
