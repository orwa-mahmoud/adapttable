<script setup lang="ts">
/**
 * A table that leaves its own pager out, and the kit's pager drawn by the page
 * in its own footer, fed through the table's link.
 */
import "../hostControls.css";

import { usePagination, useTableLink } from "@adapttable/vue/features";
import { DataTable, PaginationFooter } from "@adapttable/vue-unstyled";
import { cards } from "@adapttable/vue-unstyled/cards";
import { columnLayout } from "@adapttable/vue-unstyled/column-layout";
import { search as searchField } from "@adapttable/vue-unstyled/search";
import { urlState } from "@adapttable/vue-unstyled/url-state";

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

const columns = [
  ...PAGER_COLUMN_KEYS.map((key) => ({ key })),
  {
    ...PAGER_BALANCE,
    accessor: (row: HostInvoice) => PAGER_BALANCES.get(row.id),
  },
];
const search = globalThis.location?.search ?? "";
const dir = pagerDirection(search);
const layout = pagerColumnLayout(search);
const rowKey = (row: HostInvoice) => row.id;
const defaults = { limit: PAGER_PAGE_SIZE };
const link = useTableLink<HostInvoice>();
const pagination = usePagination(link);
const features = layout ? [link.feature, columnLayout()] : [link.feature];
</script>

<template>
  <div class="host-controls">
    <header>
      <h1>Host-drawn pager</h1>
      <p>
        The table leaves its own pager out; the pager below is the kit's, placed
        by the page and fed through the table's link.
      </p>
    </header>
    <main>
      <DataTable
        :data="PAGER_INVOICES"
        :columns="columns"
        :row-key="rowKey"
        :dir="dir"
        :default-column-layout="layout"
        pagination-mode="paged"
        :pager="false"
        :defaults="defaults"
        :features="[
          urlState({ key: PAGER_URL_KEY }),
          searchField(),
          cards(),
          ...features,
        ]"
      />
      <footer data-testid="host-pager">
        <PaginationFooter v-bind="pagination" />
      </footer>
    </main>
  </div>
</template>
