<!--
  Row callbacks written inline in a template, exactly as a consumer writes them.

  Every callback reads a field of the table's row. This must compile without a
  type argument, annotation, cast or ignore directive. The check compiles it
  once for each kit, with the kit's name in place of `vuetify`.
-->
<script setup lang="ts">
import { aggregate } from "@adapttable/vue";
import { feature } from "@adapttable/vue/features";
import { type ColumnDef, DataTable } from "@adapttable/vuetify";
import { batchEditing } from "@adapttable/vuetify/batch-editing";
import { cellSpan } from "@adapttable/vuetify/cell-span";
import { contextMenu } from "@adapttable/vuetify/context-menu";
import {
  editing,
  editingFamily,
  rowEditing,
} from "@adapttable/vuetify/editing";
import { exportCsv } from "@adapttable/vuetify/export";
import { filteringFamily } from "@adapttable/vuetify/filtering";
import { filters } from "@adapttable/vuetify/filters";
import { grouping } from "@adapttable/vuetify/grouping";
import { groupingPanel } from "@adapttable/vuetify/grouping-panel";
import { nestedTable } from "@adapttable/vuetify/nested-table";
import { pinnedSummaryRows } from "@adapttable/vuetify/pinned-summary-rows";
import { standardFeatures } from "@adapttable/vuetify/preset";
import { rowActions } from "@adapttable/vuetify/row-actions";
import { rowAppearance } from "@adapttable/vuetify/row-appearance";
import { rowDetail } from "@adapttable/vuetify/row-detail";
import { rowReorder } from "@adapttable/vuetify/row-reorder";
import { selection } from "@adapttable/vuetify/selection";
import { tree } from "@adapttable/vuetify/tree";
import { h } from "vue";

interface Person {
  id: string;
  name: string;
  team: string;
  reports?: Person[];
}

declare function save(...change: unknown[]): void;

const rows: Person[] = [{ id: "1", name: "Ada", team: "Core" }];
const columns: ColumnDef<Person>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name, editable: true },
  { key: "team", header: "Team", accessor: (row) => row.team },
];
const table = { data: rows, columns, rowKey: (row: Person) => row.id };
</script>

<template>
  <DataTable
    v-bind="table"
    :features="[editing((row, key, value) => save(row.id, key, value))]"
  />
  <DataTable
    v-bind="table"
    :features="[rowEditing((row, patch) => save(row.id, patch['name']))]"
  />
  <DataTable
    v-bind="table"
    :features="[batchEditing((edits) => save(edits[0]?.row.id))]"
  />
  <DataTable
    v-bind="table"
    :features="[editingFamily((row) => save(row.id))]"
  />
  <DataTable
    v-bind="table"
    :features="[
      rowAppearance({
        rowClassName: (row) => (row.team === 'Core' ? 'core' : undefined),
      }),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[
      cellSpan(({ row }) => (row.team === 'Core' ? { colSpan: 2 } : undefined)),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[
      grouping('team', {
        groupAggregates: (people) => ({
          name: people.filter((person) => person.name !== '').length,
        }),
      }),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[
      groupingPanel('team', {
        groupAggregates: (people) => ({
          name: people.filter((person) => person.name !== '').length,
        }),
      }),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[
      groupingPanel('team', {
        groupAggregates: aggregate({ name: 'count' }, { columns }),
      }),
    ]"
    :summary-row="aggregate({ name: 'count' }, { columns })"
  />
  <DataTable
    v-bind="table"
    :features="[rowDetail((row) => h('p', row.name))]"
  />
  <DataTable
    v-bind="table"
    :features="[
      nestedTable((row) => ({
        label: row.name,
        table: () => h('p', row.team),
      })),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[tree({ getChildren: (row) => row.reports })]"
  />
  <DataTable
    v-bind="table"
    :features="[
      rowActions(
        [{ key: 'open', label: 'Open', onClick: (row) => save(row.id) }],
        { onDeleteRow: (row) => save(row.id) }
      ),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[rowReorder((from, to, row) => save(row.id, from, to))]"
  />
  <DataTable
    v-bind="table"
    :features="[selection({ getId: (row) => row.name })]"
  />
  <DataTable
    v-bind="table"
    :features="[
      filters([
        {
          key: 'team',
          type: 'select',
          label: 'Team',
          getValue: (row) => row.team,
        },
      ]),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[
      filteringFamily([
        {
          key: 'team',
          type: 'select',
          label: 'Team',
          getValue: (row) => row.team,
        },
      ]),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="
      standardFeatures({
        filters: [
          {
            key: 'team',
            type: 'select',
            label: 'Team',
            getValue: (row) => row.team,
          },
        ],
      })
    "
  />
  <DataTable
    v-bind="table"
    :features="[
      pinnedSummaryRows({ bottom: [{ id: 'total', name: 'Total', team: '' }] }),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[
      exportCsv({
        onAfterExport: ({ rows: written }) => save(written[0]?.id),
      }),
    ]"
  />
  <DataTable v-bind="table" :features="[exportCsv()]" />
  <DataTable
    v-bind="table"
    :features="[
      contextMenu({
        items: (target) =>
          target.kind === 'header'
            ? []
            : [
                {
                  key: 'open',
                  label: target.row.name,
                  onSelect: () => save(target.row.id),
                },
              ],
      }),
    ]"
  />
  <DataTable
    v-bind="table"
    :features="[
      feature('open-row', {}, (host) => {
        host.registerContextMenuItems((target) =>
          target.kind === 'header'
            ? []
            : [
                {
                  key: 'open',
                  label: target.row.name,
                  onSelect: () => save(target.row.id),
                },
              ]
        );
      }),
    ]"
  />
</template>
