/**
 * Row count and the windowed pager.
 */
import {
  AdaptAttrs,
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
import { A11yModule } from "@angular/cdk/a11y";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type Signal,
} from "@angular/core";

/**
 * Prev/next pager with a rows-per-page select.
 *
 * @public
 */
@Component({
  selector: "adapt-pagination-footer",
  imports: [A11yModule, AdaptAttrs, AdaptIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = control();
    @let l = resolvedLabels();
    <div data-adapttable-part="footer">
      <label>
        {{ l.rowsPerPage }}
        <select
          cdkMonitorElementFocus
          data-adapttable-cdk-control
          data-adapttable-part="rows-per-page"
          [attr.aria-label]="l.rowsPerPage"
          [adaptAttrs]="{ value: p.limit }"
          (change)="p.onLimitChange(+$any($event.target).value)"
        >
          @for (size of p.pageSizeOptions; track size) {
            <option
              [value]="size"
              [attr.selected]="size === p.limit ? '' : null"
            >
              {{ size }}
            </option>
          }
        </select>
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
      <div data-adapttable-part="pager">
        <span>{{
          l.pageOf({
            page: p.page,
            total: p.totalPages,
          })
        }}</span>
        <button
          cdkMonitorElementFocus
          data-adapttable-cdk-control
          type="button"
          data-adapttable-part="page-prev"
          [attr.aria-label]="l.previousPage"
          [disabled]="p.page <= 1"
          (click)="p.onPageChange(p.page - 1)"
        >
          <svg [adaptIcon]="previousIcon()"></svg>
        </button>
        @for (slot of slots(); track slot.key) {
          @if (slot.item === "ellipsis") {
            <span data-adapttable-part="page-ellipsis" aria-hidden="true"
              >…</span
            >
          } @else {
            <button
              cdkMonitorElementFocus
              data-adapttable-cdk-control
              type="button"
              data-adapttable-part="page-number"
              [attr.aria-label]="l.goToPage(+slot.item)"
              [attr.aria-current]="slot.item === p.page ? 'page' : null"
              (click)="p.onPageChange(+slot.item)"
            >
              {{ slot.item }}
            </button>
          }
        }
        <button
          cdkMonitorElementFocus
          data-adapttable-cdk-control
          type="button"
          data-adapttable-part="page-next"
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
