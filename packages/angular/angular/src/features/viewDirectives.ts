/**
 * Template helpers for a custom view layout: the items' container, one item,
 * one windowed line, and a column's cell as the table renders it.
 */
import { columnPathText } from "@adapttable/core/binding";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
} from "@angular/core";

import { cellContext, resolveRenderer } from "../cellRendering";
import type { CustomLayoutView, CustomLayoutVirtual } from "./viewsContract";

/** Attributes a record writes; a key that leaves it, or reads `undefined`, is removed. */
function writeAttributes(
  renderer: Renderer2,
  element: HTMLElement,
  record: object,
  written: Set<string>
): void {
  // Listeners and refs are not attributes; the directives bind those.
  const next = new Map(
    Object.entries(record).filter(
      ([, value]) => value !== undefined && typeof value !== "function"
    )
  );
  for (const name of written) {
    if (!next.has(name)) {
      renderer.removeAttribute(element, name);
      written.delete(name);
    }
  }
  for (const [name, value] of next) {
    renderer.setAttribute(element, name, String(value));
    written.add(name);
  }
}

/** The element a ref hands over, and the ref it hands back to on destroy. */
function holdRef(
  element: HTMLElement,
  ref: () => ((element: Element | null) => void) | undefined
): void {
  let held: ((element: Element | null) => void) | undefined;
  effect(() => {
    const next = ref();
    if (next === held) return;
    held?.(null);
    held = next;
    held?.(element);
  });
  inject(DestroyRef).onDestroy(() => held?.(null));
}

/**
 * The element that holds a custom layout's items:
 * `<div [adaptViewItems]="view">`. Names the list and measures the layout.
 *
 * @public
 */
@Directive({ selector: "[adaptViewItems]" })
export class AdaptViewItems {
  /** The layout's view. */
  readonly adaptViewItems = input.required<CustomLayoutView<unknown>>();
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const renderer = inject(Renderer2);
    const written = new Set<string>();
    const props = computed(() => this.adaptViewItems().containerProps);
    effect(() =>
      writeAttributes(renderer, this.element.nativeElement, props(), written)
    );
    holdRef(this.element.nativeElement, () => props().ref);
  }
}

/**
 * One item of a custom layout:
 * `<article [adaptViewItem]="{ view, row, index }">`. Roving focus, keyboard
 * movement, Enter for the active row, Space for selection, a click for the
 * active row.
 *
 * @public
 */
@Directive({
  selector: "[adaptViewItem]",
  host: {
    "(keydown)": "props().onKeyDown($event)",
    "(click)": "props().onClick($event)",
    "(focus)": "props().onFocus()",
  },
})
export class AdaptViewItem {
  /** The layout's view, the row and its index. */
  readonly adaptViewItem = input.required<{
    readonly view: CustomLayoutView<unknown>;
    readonly row: unknown;
    readonly index: number;
  }>();
  /** The item's attributes and listeners. */
  protected readonly props = computed(() => {
    const { view, row, index } = this.adaptViewItem();
    return view.itemProps(row, index);
  });

  constructor() {
    const renderer = inject(Renderer2);
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const written = new Set<string>();
    effect(() => writeAttributes(renderer, element, this.props(), written));
  }
}

/**
 * One line of a windowed custom layout:
 * `<div [adaptViewLine]="{ view, line }">`. Hands the line to the window so
 * lines of any height are measured.
 *
 * @public
 */
@Directive({ selector: "[adaptViewLine]" })
export class AdaptViewLine {
  /** The layout's view and the line. */
  readonly adaptViewLine = input.required<{
    readonly view: CustomLayoutView<unknown>;
    readonly line: { readonly index: number };
  }>();

  constructor() {
    const renderer = inject(Renderer2);
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const written = new Set<string>();
    const props = computed(() => {
      const { view, line } = this.adaptViewLine();
      const virtual: CustomLayoutVirtual<unknown> | undefined = view.virtual;
      return virtual?.lineProps(line);
    });
    effect(() => {
      const current = props();
      if (current !== undefined)
        writeAttributes(renderer, element, current, written);
    });
    holdRef(element, () => props()?.ref);
  }
}

/**
 * A column's cell for one row, exactly as the table's body renders it:
 * `<adapt-view-cell [view]="view" [row]="row" column="amount" />`.
 *
 * @public
 */
@Component({
  selector: "adapt-view-cell",
  imports: [NgTemplateOutlet, NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `@if (context(); as current) {
    @if (template(); as template) {
      <ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletContext]="current"
      />
    } @else {
      @if (component(); as component) {
        <ng-container
          [ngComponentOutlet]="component"
          [ngComponentOutletInputs]="inputs()"
        />
      } @else {
        {{ text() }}
      }
    }
  }`,
})
export class AdaptViewCell {
  /** The layout's view. */
  readonly view = input.required<CustomLayoutView<unknown>>();
  /** The row. */
  readonly row = input.required<unknown>();
  /** The column's key. */
  readonly column = input.required<string>();
  /** What the column's renderer receives, when the key names a column. */
  protected readonly context = computed(() => {
    const cell = this.view().cell(this.row(), this.column());
    return cell === undefined
      ? undefined
      : cellContext(cell.column, cell.row, cell.index);
  });
  /** The column's cell renderer, resolved. */
  private readonly renderer = computed(() => {
    const context = this.context();
    return context === undefined
      ? null
      : resolveRenderer(context.column.cell, context);
  });
  /** The renderer's template, when it is one. */
  protected readonly template = computed(
    () => this.renderer()?.template ?? null
  );
  /** The renderer's component, when it is one. */
  protected readonly component = computed(
    () => this.renderer()?.component ?? null
  );
  /** The context fields the component declares as inputs. */
  protected readonly inputs = computed(() => this.renderer()?.inputs ?? {});
  /** The cell's text when the column has no renderer. */
  protected readonly text = computed(
    () => columnPathText(this.context()?.value) ?? ""
  );
}
