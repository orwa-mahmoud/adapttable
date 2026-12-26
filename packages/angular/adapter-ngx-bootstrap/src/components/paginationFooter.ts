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
} from "@adapttable/angular/adapter";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  output,
  Renderer2,
  type Signal,
  untracked,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { PaginationComponent } from "ngx-bootstrap/pagination";

/**
 * Put semantics on ngx-bootstrap's actionable anchor, not its template span.
 * @internal
 */
@Directive({ selector: "[adaptPaginationLink]" })
export class AdaptPaginationLink {
  readonly state = input.required<{
    readonly "data-adapttable-part": string;
    readonly label: string;
    readonly page: number;
    readonly disabled?: boolean;
    readonly current?: boolean;
  }>({ alias: "adaptPaginationLink" });
  readonly adaptPageSelect = output<number>();
  readonly selected = this.adaptPageSelect;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly destroy = inject(DestroyRef);

  constructor() {
    // The link's state is written onto ngx-bootstrap's own anchor, on the
    // server too, so assistive tech reads it from the first paint.
    effect(() => {
      const state = this.state();
      untracked(() => {
        this.describe(state);
      });
    });
    // Activation listeners are browser work: the server has no pointer.
    afterNextRender(() => {
      const link = this.element.nativeElement.parentElement;
      if (!link) return;
      // Native pageChanged also fires for model writes. Only activation writes
      // back to the host; rendering or clamping the native pager must not.
      this.destroy.onDestroy(
        this.renderer.listen(link, "click", () => {
          const state = this.state();
          if (!state.disabled) this.selected.emit(state.page);
        })
      );
      // Enter already activates an anchor. A button role also promises Space.
      this.destroy.onDestroy(
        this.renderer.listen(link, "keydown", (event: KeyboardEvent) => {
          if (event.key !== " ") return;
          event.preventDefault();
          if (!this.state().disabled) link.click();
        })
      );
    });
  }

  private describe(state: ReturnType<typeof this.state>): void {
    const link = this.element.nativeElement.parentElement;
    if (!link) return;
    this.renderer.setAttribute(link, "role", "button");
    const part = state["data-adapttable-part"];
    this.renderer.setAttribute(link, "data-adapttable-part", part);
    this.renderer.setAttribute(link, "data-ngx-bootstrap-part", part);
    this.renderer.setAttribute(link, "aria-label", state.label);
    this.renderer.setAttribute(link, "aria-disabled", String(!!state.disabled));
    this.renderer.setAttribute(link, "tabindex", state.disabled ? "-1" : "0");
    if (state.current) this.renderer.setAttribute(link, "aria-current", "page");
    else this.renderer.removeAttribute(link, "aria-current");
  }
}

/**
 * Prev/next pager with a rows-per-page select.
 *
 * @public
 */
@Component({
  selector: "adapt-pagination-footer",
  imports: [
    AdaptAttrs,
    AdaptIcon,
    AdaptPaginationLink,
    PaginationComponent,
    FormsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = pagination();
    @let l = resolvedLabels();
    <div data-adapttable-part="footer">
      <label>
        {{ l.rowsPerPage }}
        <select
          class="form-select form-select-sm"
          data-ngx-bootstrap-part="rows-per-page"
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
      <div data-ngx-bootstrap-part="pager" data-adapttable-part="pager">
        <span>{{
          l.pageOf({
            page: p.page,
            total: p.totalPages,
          })
        }}</span>
        <pagination
          class="pagination-sm"
          [totalItems]="p.totalPages"
          [itemsPerPage]="1"
          [ngModel]="p.page"
          [maxSize]="5"
          [rotate]="false"
          [directionLinks]="true"
          [boundaryLinks]="false"
          [previousText]="l.previousPage"
          [nextText]="l.nextPage"
          [customPreviousTemplate]="previous"
          [customNextTemplate]="next"
          [customPageTemplate]="page"
        />
        <ng-template #previous let-disabled="disabled">
          <span
            (adaptPageSelect)="selectPage($event)"
            [adaptPaginationLink]="{
              'data-adapttable-part': 'page-prev',
              page: p.page - 1,
              label: l.previousPage,
              disabled,
            }"
          >
            <svg [adaptIcon]="previousIcon()"></svg>
          </span>
        </ng-template>
        <ng-template #next let-disabled="disabled">
          <span
            (adaptPageSelect)="selectPage($event)"
            [adaptPaginationLink]="{
              'data-adapttable-part': 'page-next',
              page: p.page + 1,
              label: l.nextPage,
              disabled,
            }"
          >
            <svg [adaptIcon]="nextIcon()"></svg>
          </span>
        </ng-template>
        <ng-template #page let-page let-currentPage="currentPage">
          @if (page.text === "...") {
            <span
              (adaptPageSelect)="selectPage($event)"
              [adaptPaginationLink]="{
                'data-adapttable-part': 'page-ellipsis',
                page: page.number,
                label: l.goToPage(page.number),
              }"
              >{{ page.text }}</span
            >
          } @else {
            <span
              (adaptPageSelect)="selectPage($event)"
              [adaptPaginationLink]="{
                'data-adapttable-part': 'page-number',
                page: page.number,
                label: l.goToPage(page.number),
                current: page.number === currentPage,
              }"
              >{{ page.text }}</span
            >
          }
        </ng-template>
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
  /** The numbered pages and gaps. */
  protected readonly slots = computed(() =>
    paginationSlots(this.pagination().page, this.pagination().totalPages)
  );

  protected selectPage(page: number): void {
    const pagination = this.pagination();
    if (page !== pagination.page) pagination.onPageChange(page);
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
