/**
 * Row count and the windowed pager.
 */
import {
  AdaptAttrs,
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
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";

/**
 * Prev/next pager with a rows-per-page select.
 *
 * @public
 */
@Component({
  selector: "adapt-pagination-footer",
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    AdaptAttrs,
    AdaptIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = pagination();
    @let l = resolvedLabels();
    <div data-adapttable-part="footer">
      <label>
        {{ l.rowsPerPage }}
        <mat-form-field appearance="outline" subscriptSizing="dynamic"
          ><select
            matNativeControl
            class="adapt-material-rows-per-page"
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
          </select></mat-form-field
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
      <div class="adapt-material-pager" data-adapttable-part="pager">
        <span>{{
          l.pageOf({
            page: p.page,
            total: pagesInAll(),
          })
        }}</span>
        <button
          mat-button
          type="button"
          class="adapt-material-page-prev"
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
              class="adapt-material-page-ellipsis"
              data-adapttable-part="page-ellipsis"
              aria-hidden="true"
              >…</span
            >
          } @else {
            <button
              [matButton]="slot.item === p.page ? 'tonal' : 'text'"
              type="button"
              class="adapt-material-page-number"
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
          mat-button
          type="button"
          class="adapt-material-page-next"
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
