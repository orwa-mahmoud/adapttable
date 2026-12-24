/**
 * Compact per-column filter row under the header. Structure only — the kit
 * passes the search, select, range and multi controls the reader uses. The
 * same definitions and extra bag the panel uses.
 */
import { injectFilterOptions } from "@adapttable/angular";
import {
  type BooleanChoice,
  defaultFilterRegistry,
  type FilterDef,
  type FilterFormSource,
  type FilterOption,
  type FilterTypeRegistry,
  renderRegisteredFilter,
  type TableLabels,
  type TextOp,
} from "@adapttable/core";
import {
  booleanFilterWidget,
  drawnFilterDefs,
  filterDefForColumn,
  type FilterHeaderClassNames,
  type FilterHeaderMultiProps,
  type FilterHeaderRangeProps,
  type FilterHeaderSearchProps,
  type FilterHeaderSelectProps,
  headerFilterBooleanOptions,
  headerFilterCellKind,
  headerFilterMultiModel,
  headerFilterRangeModel,
  headerFilterSelectModel,
  initialRangeFilterOp,
  initialTextFilterOp,
  rangeFilterWidget,
  textFilterWidget,
} from "@adapttable/core/binding";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  type OnInit,
  signal,
  TemplateRef,
  type Type,
} from "@angular/core";

import { resolveRenderer } from "../cell";
import { isComponentType } from "../componentType";
import { AdaptControl } from "../control";
import { AdaptColumnSpacer } from "../virtual/columnSpacer";

/**
 * The kit's controls for one header-filter cell. Each is a standalone
 * component with one `props` input: `FilterHeaderSearchProps`,
 * `FilterHeaderSelectProps`, `FilterHeaderRangeProps` or
 * `FilterHeaderMultiProps`.
 *
 * @public
 */
export interface FilterHeaderSlots {
  /** A text search box. */
  readonly Search: Type<unknown>;
  /** A single-choice select, also used for a boolean. */
  readonly Select: Type<unknown>;
  /** One bound of a number or date range. */
  readonly Range: Type<unknown>;
  /** A compact multi-select menu. */
  readonly Multi: Type<unknown>;
}

/** Class names that are actually set, joined for a `class` attribute. */
function joinClass(
  ...names: readonly (string | undefined)[]
): string | undefined {
  const present = names.filter((name): name is string => Boolean(name));
  return present.length > 0 ? present.join(" ") : undefined;
}

/**
 * Compact control for one filter definition — one cell of the header row,
 * or a single column title.
 *
 * @public
 */
@Component({
  selector: "adapt-filter-header-control-chrome",
  imports: [AdaptControl, NgComponentOutlet, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let content = custom();
    @if (content.renderer?.template; as template) {
      <ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletContext]="content.context"
      />
    } @else {
      @if (content.renderer?.component; as component) {
        <ng-container
          [ngComponentOutlet]="component"
          [ngComponentOutletInputs]="content.renderer.inputs"
        />
      } @else {
        @if (content.text; as text) {
          {{ text }}
        } @else {
          @switch (kind()) {
            @case ("text") {
              <ng-container
                [adaptControl]="slots().Search"
                [adaptControlProps]="textProps()"
              />
            }
            @case ("select") {
              <ng-container
                [adaptControl]="slots().Select"
                [adaptControlProps]="selectProps()"
              />
            }
            @case ("boolean") {
              <ng-container
                [adaptControl]="slots().Select"
                [adaptControlProps]="booleanProps()"
              />
            }
            @case ("multi") {
              <ng-container
                [adaptControl]="slots().Multi"
                [adaptControlProps]="multiProps()"
              />
            }
            @case ("range") {
              <span
                data-adapttable-part="filter-header-input"
                [class]="className()"
              >
                <ng-container
                  [adaptControl]="slots().Range"
                  [adaptControlProps]="rangeLower()"
                />
                @if (rangeUpper(); as upper) {
                  <ng-container
                    [adaptControl]="slots().Range"
                    [adaptControlProps]="upper"
                  />
                }
              </span>
            }
          }
        }
      }
    }
  `,
})
export class AdaptFilterHeaderControlChrome<TRow> implements OnInit {
  /** The filter this control edits. */
  readonly def = input.required<FilterDef<TRow>>();
  /** Reads and writes the active filter values. */
  readonly source = input.required<FilterFormSource<TRow>>();
  /** Resolved labels, every key filled. */
  readonly labels = input.required<Required<TableLabels>>();
  /** The kit's controls for each filter shape. */
  readonly slots = input.required<FilterHeaderSlots>();
  /** Class for the control. */
  readonly className = input<string>();
  /** Class for a multi-select menu. */
  readonly menuClassName = input<string>();
  /** Custom filter types, beyond the built-ins. */
  readonly registry = input<FilterTypeRegistry>();

  /** Choices for a select or multi cell. Empty until `ngOnInit`. */
  protected readonly options = signal<readonly FilterOption[]>([]);

  private readonly injector = inject(Injector);
  private readonly textOp = signal<TextOp | undefined>(undefined);
  private readonly resolved = computed(
    () => this.registry() ?? defaultFilterRegistry
  );

  /** A host template, component, or text takes precedence over the kit widget. */
  protected readonly custom = computed(() => {
    const props = {
      def: this.def(),
      source: this.source(),
      labels: this.labels(),
      className: this.className(),
    };
    const value = renderRegisteredFilter(
      props.def,
      props.source,
      props.labels,
      this.resolved(),
      props.className
    );
    const context = { ...props, $implicit: props };
    const renderer: TemplateRef<typeof context> | Type<unknown> | undefined =
      value instanceof TemplateRef || isComponentType(value)
        ? value
        : undefined;
    return {
      context,
      renderer: resolveRenderer(renderer, context),
      text:
        value && (typeof value === "string" || typeof value === "number")
          ? String(value)
          : null,
    };
  });

  /** Which built-in control this definition draws. */
  protected readonly kind = computed(() =>
    headerFilterCellKind(this.def(), this.resolved())
  );

  /** Props for a text search. */
  protected readonly textProps = computed((): FilterHeaderSearchProps => {
    const def = this.def();
    const source = this.source();
    const op = this.textOp() ?? initialTextFilterOp(def, source.extra);
    const widget = textFilterWidget(def, source, op, (next) => {
      this.textOp.set(next);
    });
    return {
      label: widget.label,
      placeholder: this.labels().search,
      value: widget.value,
      className: this.className(),
      onChange: (value) => widget.write(widget.op, value),
    };
  });

  /** Props for a single-choice select. */
  protected readonly selectProps = computed((): FilterHeaderSelectProps => {
    const model = headerFilterSelectModel(
      this.def(),
      this.source(),
      this.options(),
      this.labels()
    );
    return {
      label: model.label,
      value: model.value,
      options: model.options,
      className: this.className(),
      onChange: model.write,
    };
  });

  /** Props for a yes / no / any select. */
  protected readonly booleanProps = computed((): FilterHeaderSelectProps => {
    const widget = booleanFilterWidget(this.def(), this.source());
    return {
      label: widget.label,
      value: widget.choice,
      options: headerFilterBooleanOptions(this.labels()),
      className: this.className(),
      onChange: (value) => widget.write(value as BooleanChoice),
    };
  });

  /** Props for a compact multi-select menu. */
  protected readonly multiProps = computed((): FilterHeaderMultiProps => {
    const model = headerFilterMultiModel(
      this.def(),
      this.source(),
      this.options(),
      this.labels()
    );
    return {
      label: model.label,
      summary: model.summary,
      options: model.options,
      selected: model.selected,
      className: this.className(),
      menuClassName: this.menuClassName(),
      onToggle: model.toggle,
    };
  });

  private readonly range = computed(() => {
    const def = this.def();
    const source = this.source();
    const widget = rangeFilterWidget(
      def,
      source,
      initialRangeFilterOp(def, source.extra)
    );
    const model = headerFilterRangeModel(widget);
    const labels = this.labels();
    const field = (
      label: string,
      value: string,
      onChange: (next: string) => void
    ): FilterHeaderRangeProps => ({
      label,
      type: widget.inputType,
      value,
      onChange,
    });
    return {
      // Two bounds are two fields, so each says which one it is.
      lower: field(
        model.showUpper ? `${widget.label} ${labels.from}` : widget.label,
        widget.a,
        model.writeLower
      ),
      upper: model.showUpper
        ? field(`${widget.label} ${labels.to}`, widget.b, model.writeUpper)
        : null,
    };
  });

  /** The lower bound, or the only bound. */
  protected readonly rangeLower = computed(() => this.range().lower);
  /** The upper bound, present only for a between pair. */
  protected readonly rangeUpper = computed(() => this.range().upper);

  /** Follow the definition's choices once its input is bound. */
  ngOnInit(): void {
    const state = injectFilterOptions(this.def, { injector: this.injector });
    this.options.set(state().options);
    effect(
      () => {
        this.options.set(state().options);
      },
      { injector: this.injector }
    );
  }
}

/**
 * How a part that may sit on its own tag or on a native table element lays
 * out. Its own tag has no box, so the rows and cells inside it join the table
 * around it; a `<thead>` or `<tr>` keeps the display the table gives it.
 *
 * @returns The host's `display`, or null to leave it alone.
 *
 * @public
 */
export function injectTableHostDisplay(): "contents" | null {
  const { localName } =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  return localName.includes("-") ? "contents" : null;
}

/**
 * Second header row of per-column quick filters. Pads and spacers match the
 * leaf header so sticky, pin offsets and column windowing stay aligned.
 * Renders nothing when the row is disabled or there is no definition.
 *
 * On a `<tr adaptFilterHeaderChrome>` that element is the row itself, which a
 * server-rendered table needs: a browser moves an unknown tag out of a table
 * while it reads the page.
 *
 * @public
 */
@Component({
  selector: "adapt-filter-header-chrome, tr[adaptFilterHeaderChrome]",
  imports: [
    AdaptColumnSpacer,
    AdaptFilterHeaderControlChrome,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[style.display]": "display",
    "[attr.data-adapttable-part]": "isRow() ? 'filter-header-row' : null",
    "[attr.aria-label]": "isRow() ? labels().headerFilters : null",
    "[attr.hidden]": "display === null && !shown() ? '' : null",
    "[class]": "isRow() ? rowClass() : undefined",
  },
  template: `
    @if (isRow()) {
      <ng-container [ngTemplateOutlet]="cells" />
    } @else if (shown()) {
      <tr
        data-adapttable-part="filter-header-row"
        [attr.aria-label]="labels().headerFilters"
        [class]="rowClass()"
      >
        <ng-container [ngTemplateOutlet]="cells" />
      </tr>
    }
    <ng-template #cells>
      @if (expandable()) {
        <td
          data-adapttable-part="expand-header"
          [class]="padClass(classNames()?.expandHeader)"
          [attr.data-sticky]="stickyAttr() ? 'true' : null"
          [style]="padStyle()"
        ></td>
      }
      @if (showReorder()) {
        <td
          data-adapttable-part="reorder-header"
          [class]="padClass(classNames()?.reorderHeader)"
          [attr.data-sticky]="stickyAttr() ? 'true' : null"
          [style]="padStyle()"
        ></td>
      }
      @if (selection()) {
        <td
          data-adapttable-part="selection-header"
          [class]="padClass(classNames()?.selectionHeader)"
          [attr.data-sticky]="stickyAttr() ? 'true' : null"
          [style]="padStyle()"
        ></td>
      }
      @if (columnSpacers(); as spacers) {
        <adapt-column-spacer [width]="spacers.start" side="start" as="th" />
      }
      @for (column of columns(); track column.key) {
        <th
          data-adapttable-part="filter-header-cell"
          [attr.data-column-key]="column.key"
          [attr.data-sticky]="stickyAttr() ? 'true' : null"
          [attr.data-pinned]="pinned(column.key)"
          [class]="cellClass()"
          [style]="styled(column)"
        >
          @if (defFor(column.key); as def) {
            <adapt-filter-header-control-chrome
              [def]="def"
              [source]="source()"
              [labels]="labels()"
              [slots]="slots()"
              [className]="classNames()?.filterHeaderInput"
              [menuClassName]="classNames()?.filterHeaderMenu"
              [registry]="registry()"
            />
          }
        </th>
      }
      @if (columnSpacers(); as spacers) {
        <adapt-column-spacer [width]="spacers.end" side="end" as="th" />
      }
      @if (showActions()) {
        <td
          data-adapttable-part="actions-header"
          [class]="padClass(classNames()?.actionsHeader)"
          [attr.data-sticky]="stickyAttr() ? 'true' : null"
          [style]="padStyle()"
        ></td>
      }
    </ng-template>
  `,
})
export class AdaptFilterHeaderChrome<TRow> {
  /** When false the row does not render, even if definitions exist. */
  readonly enabled = input(true);
  /** Visible columns, so each filter lands under its own header. */
  readonly columns = input.required<readonly { readonly key: string }[]>();
  /** Filter definitions to render. */
  readonly defs = input.required<readonly FilterDef<TRow>[]>();
  /** Reads and writes the active filter values. */
  readonly source = input.required<FilterFormSource<TRow>>();
  /** Resolved labels, every key filled. */
  readonly labels = input.required<Required<TableLabels>>();
  /** The kit's controls for each filter shape. */
  readonly slots = input.required<FilterHeaderSlots>();
  /** Custom filter types, beyond the built-ins. */
  readonly registry = input<FilterTypeRegistry>();
  /** Whether an expansion column is injected. */
  readonly expandable = input(false);
  /** Whether a reorder column is injected. */
  readonly showReorder = input(false);
  /** Whether a selection column is injected. */
  readonly selection = input(false);
  /** Whether an actions column is injected. */
  readonly showActions = input(false);
  /** Widths standing in for columns outside the window. */
  readonly columnSpacers = input<{
    readonly start: number;
    readonly end: number;
  }>();
  /** Width and sticky offsets for a column's filter cell. */
  readonly cellStyle =
    input<
      (column: {
        readonly key: string;
      }) => Readonly<Record<string, string>> | undefined
    >();
  /** Edge a column is pinned to, absent when it floats. */
  readonly pinSide = input<(key: string) => "start" | "end" | undefined>();
  /** Style for the spacer cells at either end. */
  readonly padStyle = input<Readonly<Record<string, string>>>();
  /** Present only when the row sticks, for styling hooks. */
  readonly stickyAttr = input<true>();
  /** Per-part classes for the row. */
  readonly classNames = input<FilterHeaderClassNames>();

  /** The host's `display`: null when the host is a table row. */
  protected readonly display = injectTableHostDisplay();

  /** The row is drawn only when it is enabled and has a definition. */
  protected readonly shown = computed(
    () => this.enabled() && drawnFilterDefs(this.defs()).length > 0
  );

  /** Whether the host element is the row, and there is a row to draw. */
  protected readonly isRow = computed(
    () => this.display === null && this.shown()
  );

  /** Class for the row. */
  protected rowClass(): string | undefined {
    return this.classNames()?.filterHeaderRow;
  }

  /** Class for one filter cell. */
  protected cellClass(): string | undefined {
    return joinClass(
      this.classNames()?.headerCell,
      this.classNames()?.filterHeaderCell
    );
  }

  /** Class for a pad, sharing the header-cell class. */
  protected padClass(extra: string | undefined): string | undefined {
    return joinClass(this.classNames()?.headerCell, extra);
  }

  /** The definition under this column, if the column is filterable. */
  protected defFor(key: string): FilterDef<TRow> | undefined {
    return filterDefForColumn(this.defs(), key);
  }

  /** Pin edge for a column key. */
  protected pinned(key: string): "start" | "end" | undefined {
    return this.pinSide()?.(key);
  }

  /** Inline style for one filter cell. */
  protected styled(column: {
    readonly key: string;
  }): Readonly<Record<string, string>> | undefined {
    return this.cellStyle()?.(column);
  }
}
