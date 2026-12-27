import { type DataTable, filterChipsFor } from "@adapttable/angular";
import {
  type ActiveFilterChip,
  type Direction,
  type FilterRuntime,
  type TableSource,
} from "@adapttable/core";
import {
  type ActiveFilterChipsSlotProps,
  drawnFilterDefs,
  filterDefForColumn,
  type FilterHeaderControlProps,
  type FilterOverlaySlotProps,
  type FiltersFormSlotProps,
  FilterTriggerToggleState,
  showSimpleFilterFields,
} from "@adapttable/core/binding";
import {
  computed,
  type Injector,
  type Signal,
  signal,
  type TemplateRef,
} from "@angular/core";

import { keepFocusBeside, keepFocusNear } from "../focus/focusNear";
import { keptHeader } from "./keptHeader";

/** Where the Filters button's panel opens. @public */
export type FiltersMode = "popover" | "drawer";

/** The templates a kit's Filters control hands the overlay. @public */
export interface FiltersControlParts {
  /** The filter form. */
  readonly form: TemplateRef<unknown> | undefined;
  /** The Filters button, which a popover anchors to. */
  readonly trigger: TemplateRef<unknown> | undefined;
}

/**
 * Everything the template draws for filters.
 *
 * @public
 */
export interface FiltersView {
  /** Whether the Filters button and its overlay show. */
  readonly button: boolean;
  /** Where the panel opens. */
  readonly mode: FiltersMode;
  /** Whether the panel is open. */
  readonly open: Signal<boolean>;
  /** How many filters are set. */
  readonly count: Signal<number>;
  /** The button's press, recorded so a click on an open popover closes it. */
  readonly pointerDown: () => void;
  /** The button's click. */
  readonly click: () => void;
  /** Open the panel. A context-menu Filter uses this. */
  readonly show: () => void;
  /** Told what the overlay holds, by the control that draws the button. */
  readonly drawnWith: (parts: FiltersControlParts) => void;
  /** The form's props. */
  readonly form: Signal<FiltersFormSlotProps<unknown>>;
  /** The popover's or the drawer's props. */
  readonly overlay: Signal<FilterOverlaySlotProps<TemplateRef<unknown>>>;
  /** The chips' props. */
  readonly chips: Signal<ActiveFilterChipsSlotProps>;
  /** Whether header funnels show. */
  readonly header: boolean;
  /** A column's header funnel props, when the column has a filter. */
  readonly headerProps: Signal<
    ReadonlyMap<string, FilterHeaderControlProps<unknown>>
  >;
  /**
   * Whether the header, with the filters it holds, stands over no rows. Not
   * given when header funnels are off.
   */
  readonly keepsHeader?: Signal<boolean>;
}

/** What the wiring reads from the table. @public */
export interface FiltersViewInput<TRow> {
  readonly table: DataTable<TRow>;
  readonly source: Signal<TableSource<TRow>>;
  readonly runtime: Signal<FilterRuntime<TRow>>;
  readonly mode: FiltersMode;
  readonly button: boolean;
  readonly header: boolean;
  /**
   * Mount the per-field form in the Filters panel. Off keeps only the AND/OR
   * tree there, opened. Not given, the fields show unless header cells carry
   * them; a table drawn as cards has none.
   */
  readonly fields?: boolean;
  readonly closeHeaderFilterOnSelect: boolean;
  readonly dir: Signal<Direction>;
  readonly extraChips: Signal<readonly ActiveFilterChip[]>;
  /** Waits for the drawing that removes a chip, so focus stays near it. */
  readonly injector?: Injector;
}

/**
 * The filter wiring for one table.
 *
 * @param input - See {@link FiltersViewInput}.
 * @returns See {@link FiltersView}.
 * @public
 */
export function filtersViewFor<TRow>(
  input: FiltersViewInput<TRow>
): FiltersView {
  const { table, source, runtime } = input;
  const open = signal(false);
  const parts = signal<FiltersControlParts>({
    form: undefined,
    trigger: undefined,
  });
  const toggle = new FilterTriggerToggleState();
  const chips = filterChipsFor(source, runtime, table.labels, input.extraChips);
  const close = (): void => {
    open.set(false);
  };
  const keepFocus = (): void => {
    if (input.injector) keepFocusNear("chips", input.injector);
  };
  // Header filters own the fields while there are header cells to hold them.
  const simpleFields = computed(() =>
    showSimpleFilterFields(input.header && !table.isMobile(), input.fields)
  );

  return {
    // Hidden only once every declared filter is drawn by the host.
    get button() {
      const defs = runtime().defs;
      return (
        input.button && (defs.length === 0 || drawnFilterDefs(defs).length > 0)
      );
    },
    mode: input.mode,
    open: open.asReadonly(),
    count: computed(() => chips().count),
    pointerDown: () => {
      toggle.pointerDown(open());
    },
    click: () => {
      if (toggle.click(open())) open.update((value) => !value);
    },
    show: () => {
      open.set(true);
    },
    drawnWith: (next) => {
      parts.set(next);
    },
    form: computed(() => ({
      defs: drawnFilterDefs(runtime().defs) as never,
      source: source() as never,
      registry: runtime().registry,
      labels: table.labels(),
      defaultExpanded: !simpleFields(),
      showSimpleFields: simpleFields(),
    })),
    overlay: computed(() => ({
      open: open(),
      onClose: close,
      filters: parts().form!,
      activeFilterCount: chips().count,
      onClearFilters: () => {
        if (input.injector) keepFocusBeside(input.injector);
        table.clearFilters();
      },
      labels: table.labels(),
      dir: input.dir(),
      children: parts().trigger,
    })),
    chips: computed(() => ({
      chips: chips().chips.map((chip) => ({
        ...chip,
        onRemove: () => {
          keepFocus();
          chip.onRemove();
        },
      })),
      onClearAll: () => {
        keepFocus();
        table.clearFilters();
      },
      labels: table.labels(),
    })),
    header: input.header,
    keepsHeader: input.header ? keptHeader(table) : undefined,
    headerProps: computed(() => {
      const byColumn = new Map<string, FilterHeaderControlProps<unknown>>();
      const { defs, registry } = runtime();
      for (const column of table.columns()) {
        const def = filterDefForColumn(defs, column.key);
        if (!def) continue;
        byColumn.set(column.key, {
          def: def,
          source: source(),
          labels: table.labels(),
          registry,
          closeOnSelect: input.closeHeaderFilterOnSelect,
        });
      }
      return byColumn;
    }),
  };
}
