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
  effect,
  ElementRef,
  inject,
  input,
  type Signal,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzFlexModule } from "ng-zorro-antd/flex";
import { NzI18nService } from "ng-zorro-antd/i18n";
import { NzPaginationModule } from "ng-zorro-antd/pagination";
import { NzSelectModule } from "ng-zorro-antd/select";

import { AdaptOverlayOrigin } from "./overlayPlacement";

/**
 * Prev/next pager with a rows-per-page select.
 *
 * @public
 */
@Component({
  selector: "adapt-pagination-footer",
  imports: [
    AdaptOverlayOrigin,
    AdaptAttrs,
    AdaptIcon,
    FormsModule,
    NzButtonModule,
    NzFlexModule,
    NzPaginationModule,
    NzSelectModule,
  ],
  providers: [NzI18nService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = pagination();
    @let l = resolvedLabels();
    <div
      nz-flex
      nzAlign="center"
      nzJustify="space-between"
      nzWrap="wrap"
      [nzGap]="8"
      data-adapttable-part="footer"
    >
      <span>
        {{ l.rowsPerPage }}
        <nz-select
          adaptOverlayOrigin
          #pageSize
          [attr.aria-label]="l.rowsPerPage"
          [adaptAttrs]="{
            'aria-label': l.rowsPerPage,
            'data-adapttable-part': 'rows-per-page',
          }"
          [adaptAttrsTarget]="selectInput"
          [ngModel]="p.limit"
          [ngModelOptions]="{ standalone: true }"
          (ngModelChange)="p.onLimitChange($event)"
        >
          @for (size of p.pageSizeOptions; track size) {
            <nz-option [nzValue]="size" [nzLabel]="size.toString()" />
          }
        </nz-select>
      </span>
      @if ((p.total ?? 0) > 0) {
        <span>{{
          l.showing({
            from: p.fromIndex,
            to: p.toIndex,
            total: p.total ?? 0,
          })
        }}</span>
      }
      <div nz-flex nzAlign="center" [nzGap]="4" data-adapttable-part="pager">
        <span>{{
          l.pageOf({
            page: p.page,
            total: pagesInAll(),
          })
        }}</span>
        <nz-pagination
          [nzPageIndex]="p.page"
          [nzPageSize]="1"
          [nzTotal]="p.totalPages"
          [nzShowSizeChanger]="false"
          [nzShowQuickJumper]="false"
          [nzItemRender]="paginationItem"
          (nzPageIndexChange)="changePage($event)"
        />
        <ng-template #paginationItem let-kind let-page="page">
          @switch (kind) {
            @case ("page") {
              <button
                nz-button
                nzType="text"
                type="button"
                data-adapttable-part="page-number"
                [attr.aria-label]="l.goToPage(page)"
                [attr.aria-current]="page === p.page ? 'page' : null"
              >
                <span>{{ page }}</span>
              </button>
            }
            @case ("prev") {
              <button
                nz-button
                nzType="text"
                type="button"
                data-adapttable-part="page-prev"
                [attr.aria-label]="l.previousPage"
                [disabled]="p.page <= 1"
              >
                <svg [adaptIcon]="previousIcon()"></svg>
              </button>
            }
            @case ("next") {
              <button
                nz-button
                nzType="text"
                type="button"
                data-adapttable-part="page-next"
                [attr.aria-label]="l.nextPage"
                [disabled]="p.page >= p.totalPages"
              >
                <svg [adaptIcon]="nextIcon()"></svg>
              </button>
            }
            @default {
              <button
                nz-button
                nzType="text"
                type="button"
                data-adapttable-part="page-ellipsis"
                [attr.aria-label]="l.goToPage(jumpPage(kind))"
              >
                <span>…</span>
              </button>
            }
          }
        </ng-template>
      </div>
    </div>
  `,
})
export class AdaptPaginationFooter {
  private readonly pageSize = viewChild<
    ElementRef<HTMLElement>,
    ElementRef<HTMLElement>
  >("pageSize", { read: ElementRef });
  protected readonly selectInput = (): HTMLElement | null =>
    this.pageSize()?.nativeElement.querySelector("input") ?? null;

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

  private readonly kitLabels = inject(NzI18nService);
  private readonly baseLocale = this.kitLabels.getLocale();
  private localeRevision = 0;

  constructor() {
    effect(() => {
      const labels = this.resolvedLabels();
      // NG-ZORRO deduplicates by locale id; custom labels can change within
      // the same language. This service is scoped to this footer only.
      this.kitLabels.setLocale({
        ...this.baseLocale,
        locale: `${this.baseLocale.locale}:pagination:${String(++this.localeRevision)}`,
        Pagination: {
          ...this.baseLocale.Pagination,
          items_per_page: labels.rowsPerPage,
          prev_page: labels.previousPage,
          next_page: labels.nextPage,
          prev_5: labels.goToPage(this.jumpPage("prev_5")),
          next_5: labels.goToPage(this.jumpPage("next_5")),
        },
      });
    });
  }

  /** NG-ZORRO also emits when a changed total clamps its controlled input. */
  protected changePage(page: number): void {
    const pagination = this.pagination();
    // A pending query can temporarily report total 0. Echoing that rendered
    // page back would cancel the requested page before its response arrives.
    // The source owns clamping once the host's total has settled.
    if (page !== pagination.page) pagination.onPageChange(page);
  }

  /** The kit's five-page jump still announces the binding's bounded destination. */
  protected jumpPage(kind: string): number {
    const pagination = this.pagination();
    return Math.min(
      pagination.totalPages,
      Math.max(1, pagination.page + (kind === "prev_5" ? -5 : 5))
    );
  }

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
