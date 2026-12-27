/**
 * Thin host-only seams: mount the selected kit's real components while sharing
 * the demos' rows, host callbacks and templates. No control or feature slot is
 * supplied here; the bootstrap-selected kit owns all rendered table UI.
 */
import type {
  AdaptTableFeature,
  ColumnInput,
  ColumnLayoutState,
  Direction,
  EditConflictPolicy,
  ExtraFilters,
  MobileCardRenderer,
  PaginationMode,
  SummaryRowFn,
  TableAssistantProps,
  TableDensity,
  TableLabels,
  TableQueryHandler,
  TableQueryParams,
  TableSource,
} from "@adapttable/angular";
import type {
  TableAssistantButtonProps,
  TableAssistantLanguageChipProps,
} from "@adapttable/angular/adapter";
import type { PivotConfig, PivotField } from "@adapttable/angular/pivot";
import { NgComponentOutlet } from "@angular/common";
import {
  Component,
  computed,
  inject,
  input,
  inputBinding,
  type OnInit,
  output,
  outputBinding,
  type Signal,
  ViewChild,
  ViewContainerRef,
} from "@angular/core";

import type { ConnectionFieldProps } from "./connectionField";
import { ShowcaseBudget, ShowcaseEmail, ShowcaseTimeline } from "./mobileCells";
import { SHOWCASE_DARK, SHOWCASE_KIT } from "./showcaseKit";

/** The demo's table inputs, forwarded reactively to its actual kit table. */
@Component({
  selector: "adapt-showcase-table",
  template: `<ng-container #mount />`,
  host: { style: "display: contents" },
})
export class AdaptShowcaseTable<TRow> implements OnInit {
  private readonly kit = inject(SHOWCASE_KIT);
  private readonly dark = inject(SHOWCASE_DARK);
  @ViewChild("mount", { read: ViewContainerRef, static: true })
  private mount?: ViewContainerRef;

  readonly data = input<readonly TRow[]>();
  readonly source = input<Signal<TableSource<TRow>> | TableSource<TRow>>();
  readonly onViewChange = input<TableQueryHandler>();
  readonly isCellFlashing =
    input<(rowId: string, columnKey: string) => boolean>();
  readonly loading = input<boolean>();
  readonly error = input<Error | null>();
  readonly skeletonRows = input<number>();
  readonly columns = input.required<readonly ColumnInput<TRow>[]>();
  readonly rowKey = input.required<(row: TRow) => string>();
  private readonly nativeColumns = computed(() => {
    const decorate = (
      columns: readonly ColumnInput<TRow>[]
    ): readonly ColumnInput<TRow>[] =>
      columns.map((column) => {
        if ("children" in column) {
          return { ...column, children: decorate(column.children) };
        }
        if (column.cell) return column;
        // The people columns read as the kit draws them on every page: the
        // person over their role, the status as a tag, the load as a bar,
        // the email muted, the timeline's start over its due date, the budget in
        // tabular figures.
        if (column.key === "person")
          return { ...column, cell: this.kit.personCell };
        if (column.key === "status")
          return { ...column, cell: this.kit.statusCell };
        if (column.key === "load")
          return { ...column, cell: this.kit.loadCell };
        if (column.key === "timeline")
          return { ...column, cell: ShowcaseTimeline };
        if (column.key === "budget") return { ...column, cell: ShowcaseBudget };
        if (column.key === "email") return { ...column, cell: ShowcaseEmail };
        return column;
      });
    return decorate(this.columns());
  });
  readonly tableLabel = input<string>();
  readonly dir = input<Direction>();
  readonly labels = input<TableLabels>();
  /** Keep the view in the address bar. */
  readonly urlSync = input(true);
  /** This table's names there. */
  readonly urlKey = input<string>();
  readonly defaults = input<
    Partial<TableQueryParams> & { extra?: ExtraFilters }
  >();
  readonly paginationMode = input<PaginationMode>();
  readonly renderCard = input<MobileCardRenderer<TRow>>();
  readonly maxHeight = input<number | string>();
  readonly filtersMode = input<"popover" | "drawer">("popover");
  readonly forceMobile = input<boolean>();
  readonly selectable = input(false);
  readonly searchable = input(true);
  readonly features = input<readonly AdaptTableFeature[]>([]);
  private readonly tableFeatures = computed(() => {
    const mode = this.filtersMode();
    const fields = this.filterFields();
    const policy = this.editConflictPolicy();
    const rest = this.features().map((feature) => {
      const editing =
        feature.id === "editing" ||
        feature.id === "row-editing" ||
        feature.id === "batch-editing";
      let extra: Record<string, unknown> | undefined;
      if (feature.id === "filters") {
        extra = { filtersMode: mode, filterFields: fields };
      } else if (editing) {
        extra = {
          ...(policy === undefined ? {} : { editConflictPolicy: policy }),
        };
      }
      if (!extra || Object.keys(extra).length === 0) return feature;
      const apply = feature.apply?.bind(feature);
      return {
        ...feature,
        apply: (input: object) => ({ ...apply?.(input), ...extra }),
      };
    });
    return [
      this.kit.search(),
      this.kit.cards(),
      ...(this.urlSync() ? [this.kit.urlState({ key: this.urlKey() })] : []),
      ...(this.selectable() ? [this.kit.selection()] : []),
      ...rest,
    ];
  });
  readonly onRowClick = input<(row: TRow) => void>();
  readonly density = input<TableDensity>();
  readonly animate = input(false);
  readonly densityChange = output<TableDensity>();
  readonly summaryRow = input<SummaryRowFn<TRow>>();
  readonly editConflictPolicy = input<EditConflictPolicy>();
  readonly columnLayout = input<ColumnLayoutState>();
  readonly defaultColumnLayout = input<Partial<ColumnLayoutState>>();
  readonly filterFields = input(true);
  readonly columnLayoutChange = output<ColumnLayoutState>();

  /** Bind before the first render, including initial column-layout emissions. */
  ngOnInit(): void {
    if (!this.mount) throw new Error("The showcase table has no mount point");
    this.mount.createComponent(this.kit.table, {
      bindings: [
        ...(["ng-bootstrap", "ngx-bootstrap"].includes(this.kit.key)
          ? [inputBinding("theme", () => (this.dark() ? "dark" : "light"))]
          : []),
        inputBinding("data", this.data),
        inputBinding("source", this.source),
        inputBinding("isCellFlashing", this.isCellFlashing),
        inputBinding("onViewChange", this.onViewChange),
        inputBinding("loading", this.loading),
        inputBinding("error", this.error),
        inputBinding("skeletonRows", this.skeletonRows),
        inputBinding("columns", this.nativeColumns),
        inputBinding("rowKey", this.rowKey),
        inputBinding("tableLabel", this.tableLabel),
        inputBinding("dir", this.dir),
        inputBinding("labels", this.labels),
        inputBinding("defaults", this.defaults),
        inputBinding("paginationMode", this.paginationMode),
        inputBinding("maxHeight", this.maxHeight),
        inputBinding("renderCard", this.renderCard),
        inputBinding("forceMobile", this.forceMobile),
        inputBinding("searchable", this.searchable),
        inputBinding("features", this.tableFeatures),
        inputBinding("onRowClick", this.onRowClick),
        inputBinding("density", this.density),
        inputBinding("animate", this.animate),
        inputBinding("defaultColumnLayout", this.defaultColumnLayout),
        outputBinding<TableDensity>("densityChange", (density) =>
          this.densityChange.emit(density)
        ),
        inputBinding("summaryRow", this.summaryRow),
        inputBinding("columnLayout", this.columnLayout),
        outputBinding<ColumnLayoutState>("columnLayoutChange", (layout) =>
          this.columnLayoutChange.emit(layout)
        ),
      ],
    });
  }
}

/** The selected kit's pivot panel, including that kit's own field controls. */
@Component({
  selector: "adapt-showcase-pivot-panel",
  imports: [NgComponentOutlet],
  template: `<ng-container
    [ngComponentOutlet]="kit.pivotPanel"
    [ngComponentOutletInputs]="panelInputs()"
  />`,
  host: { style: "display: contents" },
})
export class AdaptShowcasePivotPanel {
  protected readonly kit = inject(SHOWCASE_KIT);
  readonly fields = input.required<readonly PivotField[]>();
  readonly config = input.required<PivotConfig>();
  readonly onChange = input.required<(next: PivotConfig) => void>();
  readonly labels = input<TableLabels>();
  protected readonly panelInputs = computed(() => ({
    fields: this.fields(),
    config: this.config(),
    onChange: this.onChange(),
    labels: this.labels(),
  }));
}

/** The selected kit's complete assistant, including its approval surfaces. */
@Component({
  selector: "adapt-showcase-assistant",
  imports: [NgComponentOutlet],
  template: `<ng-container
    [ngComponentOutlet]="kit.assistant"
    [ngComponentOutletInputs]="assistantInputs()"
  />`,
  host: { style: "display: contents" },
})
export class AdaptShowcaseAssistant {
  protected readonly kit = inject(SHOWCASE_KIT);
  readonly props = input.required<TableAssistantProps>();
  protected readonly assistantInputs = computed(() => ({
    props: this.props(),
  }));
}

/** Demo actions use the selected kit's existing public button component. */
@Component({
  selector: "adapt-showcase-action",
  imports: [NgComponentOutlet],
  template: `<ng-container
    [ngComponentOutlet]="kit.assistantButton"
    [ngComponentOutletInputs]="inputs()"
  />`,
  host: { style: "display: contents" },
})
export class AdaptShowcaseAction {
  protected readonly kit = inject(SHOWCASE_KIT);
  readonly props = input.required<TableAssistantButtonProps>();
  protected readonly inputs = computed(() => ({ props: this.props() }));
}

/** The kit's existing select also owns the demo's approval destination. */
@Component({
  selector: "adapt-showcase-choice",
  imports: [NgComponentOutlet],
  template: `<ng-container
    [ngComponentOutlet]="kit.assistantSelect"
    [ngComponentOutletInputs]="inputs()"
  />`,
  host: { style: "display: contents" },
})
export class AdaptShowcaseChoice {
  protected readonly kit = inject(SHOWCASE_KIT);
  readonly props = input.required<TableAssistantLanguageChipProps>();
  protected readonly inputs = computed(() => ({ props: this.props() }));
}

/** Endpoint and token fields are rendered by the active kit. */
@Component({
  selector: "adapt-showcase-connection-field",
  imports: [NgComponentOutlet],
  template: `<ng-container
    [ngComponentOutlet]="kit.connectionField"
    [ngComponentOutletInputs]="inputs()"
  />`,
})
export class AdaptShowcaseConnectionField {
  protected readonly kit = inject(SHOWCASE_KIT);
  readonly props = input.required<ConnectionFieldProps>();
  protected readonly inputs = computed(() => ({ props: this.props() }));
}
