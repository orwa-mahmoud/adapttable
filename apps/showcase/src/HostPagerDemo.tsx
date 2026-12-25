/**
 * A table that leaves its own pager out, and the kit's pager drawn by the page
 * in its own footer, fed through the table's link.
 */
import "./hostControls.css";

import type { ColumnDef } from "@adapttable/react";
import {
  resizableColumns,
  usePagination,
  useTableLink,
} from "@adapttable/react/features";
import { DataTable, PaginationFooter } from "@adapttable/unstyled";
import { cards } from "@adapttable/unstyled/cards";
import { search } from "@adapttable/unstyled/search";
import { urlState } from "@adapttable/unstyled/url-state";

import type { HostInvoice } from "./hostControls";
import {
  PAGER_BALANCE,
  PAGER_BALANCES,
  PAGER_COLUMN_KEYS,
  PAGER_INVOICES,
  PAGER_PAGE_SIZE,
  PAGER_URL_KEY,
  pagerColumnLayout,
  pagerDirection,
} from "./hostPager";

const COLUMNS: ColumnDef<HostInvoice>[] = [
  ...PAGER_COLUMN_KEYS.map((key) => ({ key })),
  { ...PAGER_BALANCE, accessor: (row) => PAGER_BALANCES.get(row.id) },
];
const SEARCH = globalThis.location?.search ?? "";
const DIR = pagerDirection(SEARCH);
const LAYOUT = pagerColumnLayout(SEARCH);
// A React table honours a column layout once a layout feature is composed.
const LAYOUT_FEATURES = LAYOUT ? [resizableColumns()] : [];

/** The React host-drawn pager page. */
export function HostPagerDemo() {
  const link = useTableLink<HostInvoice>();
  const pagination = usePagination(link);
  return (
    <div className="host-controls">
      <header>
        <h1>Host-drawn pager</h1>
        <p>
          The table leaves its own pager out; the pager below is the kit&apos;s,
          placed by the page and fed through the table&apos;s link.
        </p>
      </header>
      <main>
        <DataTable<HostInvoice>
          data={PAGER_INVOICES}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          dir={DIR}
          defaultColumnLayout={LAYOUT}
          paginationMode="paged"
          pager={false}
          defaults={{ limit: PAGER_PAGE_SIZE }}
          features={[
            urlState({ key: PAGER_URL_KEY }),
            search(),
            cards(),
            link.feature,
            ...LAYOUT_FEATURES,
          ]}
        />
        <footer data-testid="host-pager">
          <PaginationFooter {...pagination} />
        </footer>
      </main>
    </div>
  );
}
