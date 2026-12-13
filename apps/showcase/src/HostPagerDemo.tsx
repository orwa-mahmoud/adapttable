/**
 * A table that leaves its own pager out, and the kit's pager drawn by the page
 * in its own footer, fed through the table's link.
 */
import type { ColumnDef } from "@adapttable/react";
import { usePagination, useTableLink } from "@adapttable/react/features";
import { DataTable, PaginationFooter } from "@adapttable/unstyled";

import type { HostInvoice } from "./hostControls";
import {
  PAGER_COLUMN_KEYS,
  PAGER_INVOICES,
  PAGER_PAGE_SIZE,
  PAGER_URL_KEY,
} from "./hostPager";

const COLUMNS: ColumnDef<HostInvoice>[] = PAGER_COLUMN_KEYS.map((key) => ({
  key,
}));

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
          paginationMode="paged"
          pager={false}
          urlKey={PAGER_URL_KEY}
          defaults={{ limit: PAGER_PAGE_SIZE }}
          features={[link.feature]}
        />
        <footer data-testid="host-pager">
          <PaginationFooter {...pagination} />
        </footer>
      </main>
    </div>
  );
}
