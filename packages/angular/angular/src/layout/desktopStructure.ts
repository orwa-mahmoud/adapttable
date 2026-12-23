/**
 * The one desktop table structure every Angular kit renders.
 *
 * The loops, the group rows, the pinned rails, the keyboard attrs and the
 * part names live here. A kit fills the slots with its own elements: the
 * table, head, body, row, header cell and cell, plus the controls those
 * cells host. The kit's public `AdaptDesktopTable` keeps the same inputs
 * and forwards them here.
 */
import type { Attrs } from "@adapttable/angular";
import type { CssProperties } from "@adapttable/core";
import { PIN_Z, rowReorderDropCellStyle } from "@adapttable/core/binding";
import { NgTemplateOutlet } from "@angular/common";
import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  type Injector,
  input,
  signal,
  type TemplateRef,
  ViewChild,
} from "@angular/core";

import { AdaptAttrs } from "../attrs";
import {
  AdaptCell,
  AdaptFooter,
  AdaptHeader,
  AdaptHeaderActions,
} from "../cell";
import { AdaptExtraRowContent } from "../rows/extraRowContent";
import { AdaptSlot } from "../slots";
import { AdaptRowDetail } from "../tree/nestedTable";
import { AdaptColumnSpacer } from "../virtual/columnSpacer";
import { AdaptDesktopTableModel } from "./desktopTableModel";
import { RAIL_ROOM_PROPERTY } from "./railRoom";
import { type BodyRow } from "./tableSurfaceHost";

type RailPart = "expand" | "reorder" | "selection";

/** The row parts this structure writes, named once for its template. */
const STRUCTURE_ROW_PARTS = {
  header: "header-row",
  headerGroup: "header-group-row",
  detail: "detail-row",
} as const;

/**
 * A row's or a cell's own style with a drag's paint over it. A property the
 * paint leaves open stays the element's, and a drop line is drawn over the
 * shadow the element already has.
 */
function withPaint(own: unknown, paint: CssProperties): CssProperties {
  const style = { ...(own as CssProperties | undefined) };
  if (paint.opacity !== undefined) style.opacity = paint.opacity;
  if (paint.boxShadow !== undefined) {
    style.boxShadow =
      style.boxShadow && style.boxShadow !== "none"
        ? `${paint.boxShadow}, ${style.boxShadow}`
        : paint.boxShadow;
  }
  return style;
}

/** A rail the structure measures: a leading rail, or the trailing actions. */
type MeasuredRail = RailPart | "actions";

/** Writes the measured rail widths onto the table, without another render. */
function publishRailLead(
  row: HTMLTableRowElement,
  table: HTMLTableElement
): void {
  const width = (part: MeasuredRail): number => {
    const rail = row.querySelector<HTMLElement>(
      `[data-adapttable-part="${part}-header"]`
    );
    return rail ? rail.getBoundingClientRect().width : 0;
  };
  const expand = width("expand");
  const reorder = width("reorder");
  const selection = width("selection");
  const values: Readonly<Record<string, number>> = {
    [RAIL_ROOM_PROPERTY]: expand + reorder + selection + width("actions"),
    "--at-start-lead": expand + reorder + selection,
    "--at-offset-expand": 0,
    "--at-offset-reorder": expand,
    "--at-offset-selection": expand + reorder,
  };
  for (const [name, value] of Object.entries(values)) {
    const next = `${String(Math.round(value * 100) / 100)}px`;
    if (table.style.getPropertyValue(name) !== next)
      table.style.setProperty(name, next);
  }
}

/**
 * Measures the rails so a pinned column can stick past the leading ones and
 * the table's minimum width holds them all.
 * The width comes from layout, because kit padding changes the rail the
 * shared minimum describes. The result is a custom property on the table,
 * so measuring does not render the table again. Rails are measured when one
 * arrives, leaves or changes size: reading them on every render would force
 * a layout each time.
 */
@Directive({ selector: "[adaptRail]" })
class AdaptRailProbe {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let row: HTMLTableRowElement | null = null;
    let table: HTMLTableElement | null = null;
    let observer: ResizeObserver | undefined;
    let frame = 0;
    const publish = (): void => {
      if (row && table?.isConnected) publishRailLead(row, table);
    };
    afterEveryRender(() => {
      if (table) {
        // A kit that binds the table's whole style attribute drops the
        // custom properties with it; noticing that reads no layout.
        if (!table.style.getPropertyValue(RAIL_ROOM_PROPERTY)) publish();
        return;
      }
      row = element.closest("tr");
      table = element.closest("table");
      publish();
      if (typeof ResizeObserver === "undefined") return;
      // Publishing writes layout custom properties on the table, which can
      // resize the observed rail. Doing that inside ResizeObserver delivery
      // makes the browser report a ResizeObserver loop, so coalesce the
      // publish into the next animation frame instead.
      observer = new ResizeObserver(() => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          publish();
        });
      });
      observer.observe(element, { box: "border-box" });
    });
    inject(DestroyRef).onDestroy(() => {
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      // The rail has left its row by now, so the rest are measured alone.
      publish();
    });
  }
}

/**
 * The elements and controls a kit draws inside {@link AdaptDesktopStructure}.
 *
 * Each template outlets `content` where the structure places the cell's
 * interior. `row` is every `<tr>`, including the header, spacer, detail and
 * summary rows.
 *
 * @public
 */
export interface AdaptDesktopSlots {
  /**
   * Wraps the table. `grid` is true while cell navigation is on. Absent when
   * the kit places the structure inside its own table element.
   */
  readonly frame?: TemplateRef<unknown>;
  /**
   * The table element. Outlets the head, body and summary. Absent when the
   * kit draws that element itself.
   */
  readonly table?: TemplateRef<unknown>;
  /** The head element. */
  readonly head: TemplateRef<unknown>;
  /** The body element. */
  readonly body: TemplateRef<unknown>;
  /** One row element. */
  readonly row: TemplateRef<unknown>;
  /** One header cell, leaf or group. */
  readonly headerCell: TemplateRef<unknown>;
  /** One body cell. */
  readonly cell: TemplateRef<unknown>;
  /** The selection checkbox, in the header and on a row. */
  readonly checkbox: TemplateRef<unknown>;
  /** The sort control. Outlets the caption the structure built. */
  readonly sortButton: TemplateRef<unknown>;
  /** The column resize control. */
  readonly resizeHandle: TemplateRef<unknown>;
  /** Wraps the header caption, sortable or not. */
  readonly headerCaption: TemplateRef<unknown>;
  /** The rename control. Outlets the caption. */
  readonly headerRename: TemplateRef<unknown>;
  /** The row's action controls. */
  readonly rowActions: TemplateRef<unknown>;
}

/**
 * Desktop table layout shared by every Angular kit.
 *
 * @public
 */
@Component({
  selector: "adapt-desktop-structure",
  imports: [
    AdaptAttrs,
    AdaptCell,
    AdaptColumnSpacer,
    AdaptExtraRowContent,
    AdaptFooter,
    AdaptHeader,
    AdaptHeaderActions,
    AdaptRailProbe,
    AdaptRowDetail,
    AdaptSlot,
    NgTemplateOutlet,
  ],
  templateUrl: "./desktopStructure.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptDesktopStructure<TRow> extends AdaptDesktopTableModel<TRow> {
  /** The row parts the template writes. */
  protected readonly rowParts = STRUCTURE_ROW_PARTS;
  /** The kit's table elements and controls. */
  readonly slots = input.required<AdaptDesktopSlots>();
  /**
   * The kit draws the scroll box and the table, and stamps
   * `bodyTemplate` inside that table. The structure's own host stays
   * outside it: a custom element between a table and its sections is moved
   * out by the HTML parser.
   */
  readonly embedded = input(false);
  /**
   * Where a kit slot looks up its services. `"outlet"` uses this structure's
   * injector, so a row stamped here still sees the table that contains it.
   * Absent, a slot keeps the injector of the component that declared it.
   */
  readonly slotInjector = input<Injector | "outlet" | undefined>(undefined);
  /**
   * Static: the template is the first node of this view. A signal query over
   * the view is dirtied by every row and cell the window inserts, and its next
   * read walks them all.
   */
  @ViewChild("insideTable", { static: true })
  private readonly insideTable: TemplateRef<unknown> | undefined;
  private readonly box = signal<HTMLElement | null>(null);
  /** Reports the box the structure draws, without a query over the rows. */
  protected readonly boxAttrs: Attrs = {
    ref: (element: HTMLElement | null) => {
      this.box.set(element);
    },
  };

  override scrollElement(): HTMLElement | null {
    return this.box();
  }

  /**
   * The head, body and summary, for a kit that stamps them inside its own
   * table element. A custom element between that table and these sections
   * is moved out by the HTML parser and breaks hydration.
   */
  bodyTemplate(): TemplateRef<unknown> | undefined {
    return this.insideTable;
  }
  /**
   * The inline size of the expand, reorder and selection rails.
   * A kit that draws a larger checkbox passes its own.
   */
  readonly railMin = input(44);
  /**
   * Extra declarations on the selection rail. Absent, the rail is only the
   * shared inline size.
   */
  readonly selectionRail = input<string | null>(
    "padding: 8px 12px; text-align: center"
  );

  /** Each row's attributes with its drop handlers, held while the row stands. */
  private readonly dropRows = new WeakMap<BodyRow<TRow>, Attrs>();

  /**
   * One body row's attributes. While rows can be reordered they also take a
   * drop; a summary row never does.
   */
  protected bodyRowAttrs(entry: BodyRow<TRow>, summary: boolean): Attrs {
    if (summary || !this.view().reorder?.()) return entry.rowAttrs;
    const held = this.dropRows.get(entry);
    if (held !== undefined) return held;
    const target = () => {
      const view = this.view();
      return view
        .reorder?.()
        .dropProps(entry.index, entry.row, view.table.windowStart());
    };
    const attrs = {
      ...entry.rowAttrs,
      onDragOver: (event: DragEvent) => target()?.onDragOver(event),
      onDrop: (event: DragEvent) => target()?.onDrop(event),
    };
    this.dropRows.set(entry, attrs);
    return attrs;
  }

  /** Drag markers for one body row. A summary row carries none. */
  protected dragMarkers(entry: BodyRow<TRow>, summary: boolean) {
    const reorder = summary ? undefined : this.view().reorder?.();
    const marker = reorder?.rowAttrs(this.rowId(entry.row), entry.index);
    return {
      dragging: marker?.["data-dragging"] ?? null,
      drop: marker?.["data-drop"] ?? null,
      paint: marker?.style,
    };
  }

  /**
   * The drop edge for the cells of the row under the drag: a cell with a
   * background of its own covers what its row paints. Every other row has none.
   */
  protected cellPaint(
    entry: BodyRow<TRow>,
    summary: boolean
  ): CssProperties | undefined {
    const reorder = summary ? undefined : this.view().reorder?.();
    return rowReorderDropCellStyle(
      reorder?.rowAttrs(this.rowId(entry.row), entry.index)["data-drop"]
    );
  }

  /** A cell's attributes with the drop edge; the same record without one. */
  protected painted(attrs: Attrs, paint: CssProperties | undefined): Attrs {
    return paint ? { ...attrs, style: withPaint(attrs.style, paint) } : attrs;
  }

  /** The context a kit's row template renders. */
  protected rowBox(
    content: TemplateRef<unknown>,
    part: string | null,
    attrs: Attrs,
    wiring?: {
      readonly inert?: boolean;
      readonly dragging?: string | null;
      readonly drop?: string | null;
      readonly paint?: CssProperties;
    }
  ) {
    const own = part ? { ...attrs, "data-adapttable-part": part } : attrs;
    return {
      content,
      part,
      attrs: this.painted(own, wiring?.paint),
      inert: wiring?.inert === true,
      dragging: wiring?.dragging ?? null,
      drop: wiring?.drop ?? null,
      // The attributes carry the drop handlers; these stay for a kit that
      // binds them itself.
      onDragOver: null,
      onDrop: null,
    };
  }

  /** The shifted record of each pinned cell's own record. */
  private readonly shiftedPins = new WeakMap<Attrs, Attrs>();

  /**
   * A pinned cell's attributes, shifted past the leading rails. The pin
   * offset counts data columns only; the rails sit in front of them.
   */
  protected shiftedPin(attrs: Attrs): Attrs {
    const held = this.shiftedPins.get(attrs);
    if (held !== undefined) return held;
    const style = attrs.style;
    if (typeof style !== "object" || style === null) return attrs;
    const record = style as Record<string, unknown> & {
      insetInlineStart?: unknown;
    };
    const inset = record.insetInlineStart;
    if (typeof inset !== "number") return attrs;
    const shifted = {
      ...attrs,
      style: {
        ...record,
        insetInlineStart: `calc(var(--at-start-lead, 0px) + ${String(inset)}px)`,
      },
    };
    this.shiftedPins.set(attrs, shifted);
    return shifted;
  }

  /** Where a leading rail sticks once a data column is pinned to the start. */
  protected railOffset(rail: "expand" | "reorder" | "selection"): string {
    return `var(--at-offset-${rail}, 0px)`;
  }

  /** The style of a leading rail cell. Selection adds the kit's padding. */
  protected railStyle(
    selection: boolean,
    offset: string,
    header: boolean
  ): string {
    const size = `inline-size: 1%; min-inline-size: ${String(this.railMin())}px; white-space: nowrap`;
    const extra = selection ? this.selectionRail() : null;
    const base = extra ? `${size}; ${extra}` : size;
    if (!this.hasStartPin()) return base;
    const z = header ? PIN_Z.headerPinned : PIN_Z.body;
    return `${base}; position: sticky; inset-inline-start: ${offset}; z-index: ${String(z)}`;
  }

  /** A leading rail sticks with the start-pinned columns, and says so. */
  protected railPin(): "start" | null {
    return this.hasStartPin() ? "start" : null;
  }

  private hasStartPin(): boolean {
    const pinned = this.view().table.layout().state.pinned;
    return Object.values(pinned).includes("start");
  }
}
