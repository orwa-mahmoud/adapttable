/**
 * A table that leaves its own pager out, and the kit's pager drawn by the page
 * in its own footer, fed through the table's link.
 */
import type { ColumnDef } from "@adapttable/angular";
import {
  injectPagination,
  injectTableLink,
} from "@adapttable/angular/features";
import {
  AdaptDataTable,
  AdaptPaginationFooter,
} from "@adapttable/angular-unstyled";
import { cards } from "@adapttable/angular-unstyled/cards";
import { columnLayout } from "@adapttable/angular-unstyled/column-layout";
import { search } from "@adapttable/angular-unstyled/search";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { ChangeDetectionStrategy, Component } from "@angular/core";

import type { HostInvoice } from "../hostControls";
import {
  PAGER_BALANCE,
  PAGER_BALANCES,
  PAGER_COLUMN_KEYS,
  PAGER_INVOICES,
  PAGER_PAGE_SIZE,
  PAGER_URL_KEY,
  pagerColumnLayout,
  pagerDirection,
} from "../hostPager";

/** The Angular host-drawn pager page. */
@Component({
  selector: "adapt-host-pager-page",
  imports: [AdaptDataTable, AdaptPaginationFooter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="host-controls">
      <header>
        <h1>Host-drawn pager</h1>
        <p>
          The table leaves its own pager out; the pager below is the kit's,
          placed by the page and fed through the table's link.
        </p>
      </header>
      <main>
        <adapt-data-table
          [data]="rows"
          [columns]="columns"
          [rowKey]="rowKey"
          [dir]="dir"
          [defaultColumnLayout]="layout"
          paginationMode="paged"
          [pager]="false"
          [defaults]="defaults"
          [features]="features"
        />
        <footer data-testid="host-pager">
          <adapt-pagination-footer [pagination]="pagination.control()" />
        </footer>
      </main>
    </div>
  `,
})
export class AdaptHostPagerPage {
  readonly rows = PAGER_INVOICES;
  readonly columns: ColumnDef<HostInvoice>[] = [
    ...PAGER_COLUMN_KEYS.map((key) => ({ key })),
    { ...PAGER_BALANCE, accessor: (row) => PAGER_BALANCES.get(row.id) },
  ];
  readonly dir = pagerDirection(globalThis.location?.search ?? "");
  readonly layout = pagerColumnLayout(globalThis.location?.search ?? "");
  readonly rowKey = (row: HostInvoice) => row.id;
  readonly defaults = { limit: PAGER_PAGE_SIZE };
  readonly link = injectTableLink<HostInvoice>();
  readonly pagination = injectPagination(this.link);
  readonly features = [
    urlState({ key: PAGER_URL_KEY }),
    search(),
    cards(),
    this.link.feature,
    ...(this.layout ? [columnLayout()] : []),
  ];
}
