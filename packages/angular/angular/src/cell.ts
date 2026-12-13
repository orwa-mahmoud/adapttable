import {
  type CellContext,
  type ColumnDef,
  type FooterContext,
  type HeaderContext,
} from "@adapttable/angular";
import { cellPaintText } from "@adapttable/core/binding";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";

import { cellContext, resolveRenderer } from "./cellRendering";

export { type ResolvedRenderer, resolveRenderer } from "./cellRendering";

/**
 * Renders a body cell's content into the element it sits on:
 * `<td [adaptCell]="column" [adaptCellRow]="row" [adaptCellIndex]="i">`.
 *
 * @public
 */
@Component({
  selector: "[adaptCell]",
  imports: [NgTemplateOutlet, NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let content = renderer();
    @if (content?.template; as template) {
      <ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletContext]="context()"
      />
    } @else {
      @if (content?.component; as component) {
        <ng-container
          [ngComponentOutlet]="component"
          [ngComponentOutletInputs]="content?.inputs"
        />
      } @else {
        {{ text() }}
      }
    }`,
})
export class AdaptCell<TRow> {
  /** The column. */
  readonly column = input.required<ColumnDef<TRow>>({ alias: "adaptCell" });
  /** The row. */
  readonly row = input.required<TRow>({ alias: "adaptCellRow" });
  /** The row's position in the rendered window. */
  readonly adaptCellIndex = input(0);
  /** The row position signal, also exposed under its established TypeScript name. */
  readonly rowIndex = this.adaptCellIndex;

  /** What the renderer receives. */
  protected readonly context = computed<CellContext<TRow>>(() =>
    cellContext(this.column(), this.row(), this.rowIndex())
  );

  /** The column's cell renderer, resolved. */
  protected readonly renderer = computed(() =>
    resolveRenderer(this.column().cell, this.context())
  );

  /** The cell's text when the column has no renderer. */
  protected readonly text = computed(() => {
    return cellPaintText(this.context().value) ?? "";
  });
}

/**
 * Renders a header cell's content into the element it sits on:
 * `<th [adaptHeader]="column">`. The column's `headerCell` when it has one,
 * its `header` text otherwise.
 *
 * @public
 */
@Component({
  selector: "[adaptHeader]",
  imports: [NgTemplateOutlet, NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let content = renderer();
    @if (content?.template; as template) {
      <ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletContext]="context()"
      />
    } @else {
      @if (content?.component; as component) {
        <ng-container
          [ngComponentOutlet]="component"
          [ngComponentOutletInputs]="content?.inputs"
        />
      } @else {
        {{ column().header ?? "" }}
      }
    }`,
})
export class AdaptHeader<TRow> {
  /** The column. */
  readonly column = input.required<ColumnDef<TRow>>({ alias: "adaptHeader" });

  /** What the renderer receives. */
  protected readonly context = computed<HeaderContext<TRow>>(() => ({
    $implicit: this.column(),
    column: this.column(),
  }));

  /** The column's header renderer, resolved. */
  protected readonly renderer = computed(() =>
    resolveRenderer(this.column().headerCell, this.context())
  );
}

/**
 * Renders a column's extra header content into its host element:
 * `<span [adaptHeaderActions]="column">`. Kits place this after the header
 * caption, outside the sort button, so host-provided controls stay independent.
 *
 * @public
 */
@Component({
  selector: "[adaptHeaderActions]",
  imports: [NgTemplateOutlet, NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let content = renderer();
    @if (content?.template; as template) {
      <ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletContext]="context()"
      />
    } @else {
      @if (content?.component; as component) {
        <ng-container
          [ngComponentOutlet]="component"
          [ngComponentOutletInputs]="content?.inputs"
        />
      } @else {
        {{ text() }}
      }
    }`,
})
export class AdaptHeaderActions<TRow> {
  /** The column. */
  readonly column = input.required<ColumnDef<TRow>>({
    alias: "adaptHeaderActions",
  });

  /** What the renderer receives. */
  protected readonly context = computed<HeaderContext<TRow>>(() => ({
    $implicit: this.column(),
    column: this.column(),
  }));

  /** The column's extra header renderer, resolved. */
  protected readonly renderer = computed(() => {
    const actions = this.column().headerActions;
    return resolveRenderer(
      typeof actions === "string" ? undefined : actions,
      this.context()
    );
  });

  /** Plain text remains supported without being interpreted as markup. */
  protected readonly text = computed(() => {
    const actions = this.column().headerActions;
    return typeof actions === "string" ? actions : "";
  });
}

/**
 * Renders a footer cell's content into the element it sits on:
 * `<td [adaptFooter]="column" [adaptFooterValue]="summary[column.key]">`.
 * The column's `footer` when it has one, the summary value otherwise.
 *
 * @public
 */
@Component({
  selector: "[adaptFooter]",
  imports: [NgTemplateOutlet, NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@let content = renderer();
    @if (content?.template; as template) {
      <ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletContext]="context()"
      />
    } @else {
      @if (content?.component; as component) {
        <ng-container
          [ngComponentOutlet]="component"
          [ngComponentOutletInputs]="content?.inputs"
        />
      } @else {
        {{ text() }}
      }
    }`,
})
export class AdaptFooter<TRow> {
  /** The column. */
  readonly column = input.required<ColumnDef<TRow>>({ alias: "adaptFooter" });
  /** The summary row's value for the column. */
  readonly value = input<unknown>(undefined, { alias: "adaptFooterValue" });

  /** What the renderer receives. */
  protected readonly context = computed<FooterContext<TRow>>(() => ({
    $implicit: this.column(),
    column: this.column(),
    value: this.value(),
  }));

  /** The column's footer renderer, resolved. */
  protected readonly renderer = computed(() =>
    resolveRenderer(this.column().footer, this.context())
  );

  /** The value as text when the column has no footer renderer. */
  protected readonly text = computed(() => cellPaintText(this.value()) ?? "");
}
