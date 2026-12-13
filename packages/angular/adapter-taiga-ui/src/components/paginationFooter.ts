import {
  AdaptIcon,
  expandChevronIcon,
  type IconDescriptor,
  type PaginationControl,
  paginationSlots,
  resolveTableLabels,
  type TableLabels,
  type DataTable,
  pagingOf,
} from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type Signal,
} from "@angular/core";

import { TAIGA_CONTROLS } from "../taigaControls";

/**
 * Row count and the windowed pager.
 */

/**
 * Prev/next pager with a rows-per-page select.
 *
 * @public
 */
@Component({
  selector: "adapt-pagination-footer",
  imports: [...TAIGA_CONTROLS, AdaptIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = control();
    @let l = resolvedLabels();
    <div data-adapttable-part="footer">
      <label>
        {{ l.rowsPerPage }}
        <tui-textfield [tuiTextfieldCleaner]="false"
          ><input
            tuiSelect
            data-taiga-part="rows-per-page"
            [attr.aria-label]="l.rowsPerPage"
            (ngModelChange)="$event !== null && p.onLimitChange($event)"
            [ngModel]="p.limit"
          /><tui-data-list *tuiDropdown>
            @for (size of p.pageSizeOptions; track size) {
              <button tuiOption type="button" [value]="size">
                {{ size }}
              </button>
            }
          </tui-data-list></tui-textfield
        >
      </label>
      @if ((p.total ?? 0) > 0) {
        <span>{{
          l.showing({
            from: p.fromIndex,
            to: p.toIndex,
            total: p.total ?? 0,
          })
        }}</span>
      }
      <div data-taiga-part="pager">
        <span>{{
          l.pageOf({
            page: p.page,
            total: p.totalPages,
          })
        }}</span>
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-taiga-part="page-prev"
          [attr.aria-label]="l.previousPage"
          [disabled]="p.page <= 1"
          (click)="p.onPageChange(p.page - 1)"
        >
          <svg [adaptIcon]="previousIcon()"></svg>
        </button>
        @for (slot of slots(); track slot.key) {
          @if (slot.item === "ellipsis") {
            <span data-taiga-part="page-ellipsis" aria-hidden="true">…</span>
          } @else {
            <button
              tuiButton
              size="s"
              appearance="secondary"
              type="button"
              data-taiga-part="page-number"
              [attr.aria-label]="l.goToPage(+slot.item)"
              [attr.aria-current]="slot.item === p.page ? 'page' : null"
              (click)="p.onPageChange(+slot.item)"
            >
              {{ slot.item }}
            </button>
          }
        }
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-taiga-part="page-next"
          [attr.aria-label]="l.nextPage"
          [disabled]="p.page >= p.totalPages"
          (click)="p.onPageChange(p.page + 1)"
        >
          <svg [adaptIcon]="nextIcon()"></svg>
        </button>
      </div>
    </div>
  `,
})
export class AdaptPaginationFooter<TRow = unknown> {
  /** The paging, from `injectPagination(link).control()` when the page draws the pager. */
  readonly pagination = input<PaginationControl>();
  /** The table, when the table draws its own pager. */
  readonly table = input<DataTable<TRow>>();
  protected readonly control = computed((): PaginationControl => {
    const pagination = this.pagination();
    if (pagination) return pagination;
    const table = this.table();
    if (!table)
      throw new Error(
        "adapt-pagination-footer needs [pagination] or [table] to draw a pager."
      );
    return pagingOf(table);
  });
  /** The table's labels; the built-in strings when omitted. */
  readonly labels = input<TableLabels>();
  /** Reading direction, which turns the previous and next arrows. */
  readonly dir = input<"ltr" | "rtl">("ltr");

  protected readonly resolvedLabels = computed(() =>
    resolveTableLabels(this.labels())
  );
  /** The numbered pages and gaps. */
  protected readonly slots = computed(() =>
    paginationSlots(this.control().page, this.control().totalPages)
  );

  /** Pagination follows reading order, including live direction changes. */
  protected readonly previousIcon: Signal<IconDescriptor> = computed(() =>
    expandChevronIcon({
      open: false,
      dir: this.dir() === "rtl" ? "ltr" : "rtl",
    })
  );
  protected readonly nextIcon: Signal<IconDescriptor> = computed(() =>
    expandChevronIcon({ open: false, dir: this.dir() })
  );
}
