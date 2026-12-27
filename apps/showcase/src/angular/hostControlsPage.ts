/**
 * Host-drawn controls and a custom layout: the page's own status select,
 * sort control, search box and mode buttons drive the table through its link,
 * and a list mode draws the invoices three to a line in a window.
 */
import { tableAgent } from "@adapttable/ai-angular";
import type { ColumnDef } from "@adapttable/angular";
import {
  AdaptViewCell,
  AdaptViewItem,
  AdaptViewItems,
  AdaptViewLine,
  type CustomLayoutView,
  injectFilter,
  injectSearch,
  injectSort,
  injectTableLink,
  injectViews,
  views,
} from "@adapttable/angular/features";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { cards } from "@adapttable/angular-unstyled/cards";
import { filters } from "@adapttable/angular-unstyled/filters";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { virtualize } from "@adapttable/angular-unstyled/virtualize";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type TemplateRef,
  viewChild,
} from "@angular/core";

import {
  ASSISTANT_COLUMNS,
  exposeSession,
  HOST_INVOICES,
  type HostInvoice,
  INVOICE_BOX_HEIGHT,
  INVOICE_COUNT,
  INVOICE_STATUSES,
  INVOICE_TABLE_ID,
  INVOICE_TEAMS,
  LIST_ITEMS_PER_LINE,
  SORT_DIRECTIONS,
} from "../hostControls";

const COLUMNS: ColumnDef<HostInvoice>[] = [
  { key: "number", header: "Invoice" },
  { key: "customer" },
  { key: "status" },
  { key: "team" },
  { key: "date", sortable: true },
  { key: "amount", sortable: true },
];

/** The Angular host-controls page. */
@Component({
  selector: "adapt-host-controls-page",
  imports: [
    AdaptDataTable,
    AdaptViewItems,
    AdaptViewItem,
    AdaptViewLine,
    AdaptViewCell,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #list let-view>
      @if (view.virtual; as virtual) {
        <div [adaptViewItems]="view">
          <div [style.height.px]="virtual.before"></div>
          @for (line of virtual.lines; track line.key) {
            <div
              class="host-controls__line"
              [adaptViewLine]="{ view: view, line: line }"
            >
              @for (entry of line.items; track entry.row.id) {
                <article
                  class="host-controls__item"
                  [adaptViewItem]="{
                    view: view,
                    row: entry.row,
                    index: entry.index,
                  }"
                >
                  <h3>{{ entry.row.number }}</h3>
                  <span>{{ entry.row.customer }}</span>
                  <span>{{ entry.row.status }} · {{ entry.row.date }}</span>
                  <span>
                    <adapt-view-cell
                      [view]="view"
                      [row]="entry.row"
                      column="amount"
                    />
                  </span>
                </article>
              }
            </div>
          }
          <div [style.height.px]="virtual.after"></div>
        </div>
      } @else {
        <div class="host-controls__line" [adaptViewItems]="view">
          @for (row of view.rows; track row.id; let i = $index) {
            <article
              class="host-controls__item"
              [adaptViewItem]="{ view: view, row: row, index: i }"
            >
              <h3>{{ row.number }}</h3>
              <span>{{ row.customer }}</span>
              <span>{{ row.status }} · {{ row.date }}</span>
              <span>
                <adapt-view-cell [view]="view" [row]="row" column="amount" />
              </span>
            </article>
          }
        </div>
      }
    </ng-template>
    <div class="host-controls">
      <header>
        <h1>Host-drawn controls</h1>
        <p>
          {{ intro }} The status select, the sort, the search box and the mode
          buttons are the page's own controls, bound to the table; the list mode
          is the page's own layout.
        </p>
      </header>
      <main>
        <div class="host-controls__bar">
          <label>
            Status
            <select
              aria-label="Status"
              [value]="statusValue()"
              (change)="setStatus($event)"
            >
              <option value="">Any</option>
              @for (option of status.options(); track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </label>
          <label>
            Sort by
            <select
              aria-label="Sort by"
              [value]="sort.value() ?? ''"
              (change)="setSortKey($event)"
            >
              <option value="">None</option>
              @for (option of sort.options(); track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </label>
          <div class="host-controls__modes" role="group" aria-label="Direction">
            @for (direction of directions; track direction.value) {
              <button
                type="button"
                [disabled]="sort.value() === undefined"
                [attr.aria-pressed]="sort.direction() === direction.value"
                (click)="sort.set(sort.value(), direction.value)"
              >
                {{ direction.label }}
              </button>
            }
          </div>
          <label>
            Search
            <input
              type="search"
              aria-label="Search invoices"
              [value]="search.value()"
              (input)="setSearch($event)"
            />
          </label>
          <div class="host-controls__modes" role="group" aria-label="View">
            @for (mode of modes.modes(); track mode.key) {
              <button
                type="button"
                [attr.aria-pressed]="modes.mode() === mode.key"
                (click)="modes.setMode(mode.key)"
              >
                {{ mode.label }}
              </button>
            }
          </div>
        </div>
        <adapt-data-table
          [data]="rows"
          [columns]="columns"
          [rowKey]="rowKey"
          paginationMode="infinite"
          [maxHeight]="boxHeight"
          [searchable]="false"
          [defaults]="defaults"
          [features]="features()"
        />
      </main>
    </div>
  `,
})
export class AdaptHostControlsPage {
  protected readonly link = injectTableLink<HostInvoice>();
  protected readonly status = injectFilter(this.link, "status");
  protected readonly sort = injectSort(this.link);
  protected readonly search = injectSearch(this.link);
  protected readonly modes = injectViews(this.link);
  protected readonly rows = HOST_INVOICES;
  protected readonly columns = COLUMNS;
  protected readonly boxHeight = INVOICE_BOX_HEIGHT;
  protected readonly defaults = { limit: INVOICE_COUNT };
  protected readonly directions = SORT_DIRECTIONS;
  protected readonly intro = `${INVOICE_COUNT.toLocaleString("en-US")} invoices.`;
  protected readonly rowKey = (row: HostInvoice) => row.id;
  protected readonly statusValue = computed(() => {
    const value = this.status.value();
    return typeof value === "string" ? value : "";
  });
  private readonly list =
    viewChild<TemplateRef<{ $implicit: CustomLayoutView<HostInvoice> }>>(
      "list"
    );
  private readonly invoiceFilters = filters<HostInvoice>([
    {
      key: "status",
      type: "select",
      label: "Status",
      external: true,
      options: [...INVOICE_STATUSES],
    },
    { key: "team", type: "select", label: "Team", options: [...INVOICE_TEAMS] },
  ]);
  private readonly window = virtualize();
  private readonly agent = tableAgent({
    tableId: INVOICE_TABLE_ID,
    writePolicy: "allow",
    approval: "never",
    columns: ASSISTANT_COLUMNS,
    bridge: { attach: exposeSession },
  });
  /** The list mode needs its template, so the features wait for it. */
  protected readonly features = computed(() => {
    const list = this.list();
    const base = [urlState(), cards()];
    if (!list) return base;
    return [
      ...base,
      this.invoiceFilters,
      this.window,
      views<HostInvoice>({
        modes: [
          {
            key: "list",
            label: "List",
            itemsPerLine: LIST_ITEMS_PER_LINE,
            render: list,
          },
        ],
      }),
      this.agent,
      this.link.feature,
    ];
  });

  protected setStatus(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === "") this.status.clear();
    else this.status.set(value);
  }

  protected setSortKey(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === "") this.sort.clear();
    else this.sort.set(value, this.sort.direction());
  }

  protected setSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }
}
