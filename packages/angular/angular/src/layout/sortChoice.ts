/** The toolbar's sort choice, which `cards()` brings: a card has no header to click. */
import { singleSort, toolbarSortOptions } from "@adapttable/core/binding";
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

  /** The sort while it is one column; several columns show no single choice. */
  protected readonly sorted = computed(() =>
    singleSort(this.view().table.sortLevels())
  );

  /** Sort by the chosen column, or by none. */
  protected choose(event: Event | string): void {
    const key =
      typeof event === "string"
        ? event
        : (event.target as HTMLSelectElement).value;
    this.view()
      .table.source()
      .setSortLevels(
        key === "" ? [] : [{ key, dir: this.sorted()?.dir ?? "asc" }]
      );
  }

  /** Reverse the sort and keep its column. */
  protected reverse(): void {
    const sorted = this.sorted();
    if (!sorted) return;
    this.view()
      .table.source()
      .setSortLevels([
        { key: sorted.key, dir: sorted.dir === "desc" ? "asc" : "desc" },
      ]);
  }
}
