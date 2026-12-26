/**
 * What every filter header row and control takes, whichever kit draws it.
 *
 * Only inputs live here. A kit's public row and the row's structure both read
 * them, and a base class that reached the structure would load it with every
 * kit that names the row.
 */
import {
  type FilterDef,
  type FilterFormSource,
  type FilterTypeRegistry,
  type TableLabels,
} from "@adapttable/core";
import { type FilterHeaderClassNames } from "@adapttable/core/binding";
import { Directive, ElementRef, inject, input } from "@angular/core";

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
 * One compact header filter: the inputs a kit's control and its structure
 * share.
 *
 * @public
 */
@Directive({ host: { style: "display: contents" } })
export abstract class AdaptFilterHeaderControlModel<TRow> {
  /** The filter this control edits. */
  readonly def = input.required<FilterDef<TRow>>();
  /** Reads and writes the active filter values. */
  readonly source = input.required<FilterFormSource<TRow>>();
  /** Resolved labels, every key filled. */
  readonly labels = input.required<Required<TableLabels>>();
  /** Class for the control. */
  readonly className = input<string>();
  /** Custom filter types, beyond the built-ins. */
  readonly registry = input<FilterTypeRegistry>();
}

/**
 * The filter row under the column headers: the inputs a kit's row and its
 * structure share.
 *
 * @public
 */
@Directive({ host: { "[style.display]": "display" } })
export abstract class AdaptFilterHeaderRowModel<TRow> {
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

  /** The host's `display`: null when the host is a native table element. */
  protected readonly display = injectTableHostDisplay();
}
