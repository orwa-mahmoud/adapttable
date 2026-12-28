import {
  AdaptIcon,
  expandChevronIcon,
  type IconDescriptor,
  pagesInAll,
  type PaginationControl,
  paginationSlots,
  resolveTableLabels,
  type TableLabels,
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
    @let p = pagination();
    @let l = resolvedLabels();
    <div data-adapttable-part="footer">
      <label
        style="display: inline-flex; align-items: center; gap: 0.5rem; white-space: nowrap"
      >
        {{ l.rowsPerPage }}
        <tui-textfield
          tuiTextfieldSize="s"
          style="inline-size: 5rem"
          [tuiTextfieldCleaner]="false"
          ><input
            tuiSelect
            data-taiga-part="rows-per-page"
            data-adapttable-part="rows-per-page"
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
      <div
        data-taiga-part="pager"
        data-adapttable-part="pager"
        style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; margin-inline-start: auto"
      >
        <span>{{
          l.pageOf({
            page: p.page,
            total: pagesInAll(),
          })
        }}</span>
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-taiga-part="page-prev"
          data-adapttable-part="page-prev"
          [attr.aria-label]="l.previousPage"
          [disabled]="p.page <= 1"
          (click)="p.onPageChange(p.page - 1)"
        >
          <svg [adaptIcon]="previousIcon()"></svg>
        </button>
        @for (slot of slots(); track slot.key) {
          @if (slot.item === "ellipsis") {
            <span
              data-taiga-part="page-ellipsis"
              data-adapttable-part="page-ellipsis"
              aria-hidden="true"
              >…</span
            >
          } @else {
            <button
              tuiButton
              size="s"
              [appearance]="slot.item === p.page ? 'primary' : 'secondary'"
              type="button"
              data-taiga-part="page-number"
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
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-taiga-part="page-next"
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
export class AdaptPaginationFooter {
  /** The paging, from the table's `paging()` or `injectPagination(link).control()`. */
  readonly pagination = input.required<PaginationControl>();
  /** The table's labels; the built-in strings when omitted. */
  readonly labels = input<TableLabels>();
  /** Reading direction, which turns the previous and next arrows. */
  readonly dir = input<"ltr" | "rtl">("ltr");

  protected readonly resolvedLabels = computed(() =>
    resolveTableLabels(this.labels())
  );
  /** Every page the rows fill, also those a cursor cannot open yet. */
  protected readonly pagesInAll = computed(() => pagesInAll(this.pagination()));
  /** The numbered pages and gaps. */
  protected readonly slots = computed(() =>
    paginationSlots(this.pagination().page, this.pagination().totalPages)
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
