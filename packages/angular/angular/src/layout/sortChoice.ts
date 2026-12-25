/** The toolbar's sort choice, which `cards()` brings: a card has no header to click. */
import { toolbarSortOptions } from "@adapttable/core/binding";
import { computed, Directive, input } from "@angular/core";

import type { TableView } from "./dataTableShell";

/**
 * What a kit's sort choice reads and does. The kit draws the select, and on
 * cards the button that turns the direction around.
 *
 * @public
 */
@Directive({})
export abstract class AdaptSortChoiceHost<TRow> {
  /** The table's view. */
  readonly view = input.required<TableView<TRow>>();
  /** The columns on offer; empty while the choice is hidden. */
  protected readonly options = computed(() => {
    const { sortByOptions, table } = this.view();
    return toolbarSortOptions(
      sortByOptions(),
      table.isMobile(),
      table.sortByOptions()
    );
  });

  /** Sort by the chosen column, or by none. */
  protected sortBy(event: Event | string): void {
    const { table } = this.view();
    const value =
      typeof event === "string"
        ? event
        : (event.target as HTMLSelectElement).value;
    table
      .source()
      .setSort(value === "" ? undefined : value, table.sortDir() ?? "asc");
  }

  /** Reverse the sort and keep its column. */
  protected sortDirection(): void {
    const { table } = this.view();
    const sorted = table.sortBy();
    if (!sorted) return;
    table.source().setSort(sorted, table.sortDir() === "desc" ? "asc" : "desc");
  }
}
