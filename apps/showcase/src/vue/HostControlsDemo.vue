<script setup lang="ts">
/**
 * Host-drawn controls and a custom layout: the page's own status select,
 * sort control, search box and mode buttons drive the table through its link,
 * and a list mode draws the invoices three to a line in a window.
 */
import "../hostControls.css";

import { tableAgent } from "@adapttable/ai-vue";
import {
  useFilter,
  useSearch,
  useSort,
  useTableLink,
  useViews,
  views,
} from "@adapttable/vue/features";
import { DataTable } from "@adapttable/vue-unstyled";
import { cards } from "@adapttable/vue-unstyled/cards";
import { filters } from "@adapttable/vue-unstyled/filters";
import { urlState } from "@adapttable/vue-unstyled/url-state";
import { virtualize } from "@adapttable/vue-unstyled/virtualize";
import { computed } from "vue";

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
import { invoiceList } from "./hostControlsList";

const columns = [
  { key: "number", header: "Invoice" },
  { key: "customer" },
  { key: "status" },
  { key: "team" },
  { key: "date", sortable: true },
  { key: "amount", sortable: true },
];

const link = useTableLink<HostInvoice>();
const status = useFilter(link, "status");
const sort = useSort(link);
const search = useSearch(link);
const modes = useViews(link);

const features = [
  urlState(),
  cards(),
  filters<HostInvoice>([
    {
      key: "status",
      type: "select",
      label: "Status",
      external: true,
      options: [...INVOICE_STATUSES],
    },
    { key: "team", type: "select", label: "Team", options: [...INVOICE_TEAMS] },
  ]),
  virtualize(),
  views<HostInvoice>({
    modes: [
      {
        key: "list",
        label: "List",
        itemsPerLine: LIST_ITEMS_PER_LINE,
        render: invoiceList,
      },
    ],
  }),
  tableAgent({
    tableId: INVOICE_TABLE_ID,
    writePolicy: "allow",
    approval: "never",
    columns: ASSISTANT_COLUMNS,
    bridge: { attach: exposeSession },
  }),
  link.feature,
];

const statusValue = computed(() =>
  typeof status.value === "string" ? status.value : ""
);

function setStatus(event: Event): void {
  const value = (event.target as HTMLSelectElement).value;
  if (value === "") status.clear();
  else status.set(value);
}

function setSortKey(event: Event): void {
  const value = (event.target as HTMLSelectElement).value;
  if (value === "") sort.clear();
  else sort.set(value, sort.direction);
}

const rowKey = (row: HostInvoice) => row.id;
const defaults = { limit: INVOICE_COUNT };
const intro = `${INVOICE_COUNT.toLocaleString("en-US")} invoices.`;
</script>

<template>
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
          <select aria-label="Status" :value="statusValue" @change="setStatus">
            <option value="">Any</option>
            <option
              v-for="option in status.options"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </label>
        <label>
          Sort by
          <select
            aria-label="Sort by"
            :value="sort.value ?? ''"
            @change="setSortKey"
          >
            <option value="">None</option>
            <option
              v-for="option in sort.options"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </label>
        <div class="host-controls__modes" role="group" aria-label="Direction">
          <button
            v-for="direction in SORT_DIRECTIONS"
            :key="direction.value"
            type="button"
            :disabled="sort.value === undefined"
            :aria-pressed="sort.direction === direction.value"
            @click="sort.set(sort.value, direction.value)"
          >
            {{ direction.label }}
          </button>
        </div>
        <label>
          Search
          <input
            v-model="search.value"
            type="search"
            aria-label="Search invoices"
          />
        </label>
        <div class="host-controls__modes" role="group" aria-label="View">
          <button
            v-for="mode in modes.modes"
            :key="mode.key"
            type="button"
            :aria-pressed="modes.mode === mode.key"
            @click="modes.setMode(mode.key)"
          >
            {{ mode.label }}
          </button>
        </div>
      </div>
      <DataTable
        :data="HOST_INVOICES"
        :columns="columns"
        :row-key="rowKey"
        pagination-mode="infinite"
        :max-height="INVOICE_BOX_HEIGHT"
        :searchable="false"
        :defaults="defaults"
        :features="features"
      />
    </main>
  </div>
</template>
