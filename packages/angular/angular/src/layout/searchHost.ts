/** The toolbar's search box, which `search()` brings. */
import { SEARCH_ICON } from "@adapttable/core/binding";
import { Directive, input } from "@angular/core";

import type { TableView } from "./dataTableShell";

/**
 * What a kit's search box reads. The kit draws the field.
 *
 * @public
 */
@Directive({})
export abstract class AdaptSearchHost<TRow> {
  /** The table's view. */
  readonly view = input.required<TableView<TRow>>();
  /** The box's glyph. */
  protected readonly searchIcon = SEARCH_ICON;
}
