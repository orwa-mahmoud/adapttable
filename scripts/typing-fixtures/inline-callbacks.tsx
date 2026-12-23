/**
 * Row callbacks written inline, exactly as a consumer writes them.
 *
 * Every callback reads a field of the table's row. This must compile without
 * a type argument, annotation, cast or ignore directive. The script compiles
 * it once for each kit, with the kit's name in place of `mui`.
 */
import { type ColumnDef, DataTable } from "@adapttable/mui";
import { batchEditing } from "@adapttable/mui/batch-editing";
import { cellSpan } from "@adapttable/mui/cell-span";
import { contextMenu } from "@adapttable/mui/context-menu";
import { editing, rowEditing } from "@adapttable/mui/editing";
import { exportCsv } from "@adapttable/mui/export";
import { filteringFamily } from "@adapttable/mui/filtering";
import { filters } from "@adapttable/mui/filters";
import { grouping } from "@adapttable/mui/grouping";
import { groupingPanel } from "@adapttable/mui/grouping-panel";
import { nestedTable } from "@adapttable/mui/nested-table";
import { pinnedSummaryRows } from "@adapttable/mui/pinned-summary-rows";
import { rowActions } from "@adapttable/mui/row-actions";
import { rowAppearance } from "@adapttable/mui/row-appearance";
import { rowDetail } from "@adapttable/mui/row-detail";
import { rowReorder } from "@adapttable/mui/row-reorder";
import { selection } from "@adapttable/mui/selection";
import { tree } from "@adapttable/mui/tree";
import { aggregate } from "@adapttable/react";
import { feature } from "@adapttable/react/features";

interface Person {
  id: string;
  name: string;
  team: string;
  reports?: Person[];
}

declare function save(id: string, key?: string, value?: unknown): void;

const rows: Person[] = [{ id: "1", name: "Ada", team: "Core" }];
const columns: ColumnDef<Person>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name, editable: true },
  { key: "team", header: "Team", accessor: (row) => row.team },
];
const table = { data: rows, columns, rowKey: (row: Person) => row.id };

export const edited = (
  <DataTable
    {...table}
    features={[
      editing((row, key, value) => {
        save(row.id, key, value);
      }),
    ]}
  />
);

export const editedByRow = (
  <DataTable
    {...table}
    features={[
      rowEditing((row, patch) => {
        save(row.id, "name", patch["name"]);
      }),
    ]}
  />
);

export const editedInBatches = (
  <DataTable
    {...table}
    features={[
      batchEditing((edits) => {
        for (const edit of edits) save(edit.row.id);
      }),
    ]}
  />
);

export const styled = (
  <DataTable
    {...table}
    features={[
      rowAppearance({
        rowClassName: (row) => (row.team === "Core" ? "core" : undefined),
      }),
    ]}
  />
);

export const spanned = (
  <DataTable
    {...table}
    features={[
      cellSpan(({ row }) => (row.team === "Core" ? { colSpan: 2 } : undefined)),
    ]}
  />
);

export const grouped = (
  <DataTable
    {...table}
    features={[
      grouping("team", {
        groupAggregates: (people) => ({
          name: people.filter((person) => person.name !== "").length,
        }),
      }),
    ]}
  />
);

export const groupedFromPanel = (
  <DataTable
    {...table}
    features={[
      groupingPanel("team", {
        groupAggregates: (people) => ({
          name: people.filter((person) => person.name !== "").length,
        }),
      }),
    ]}
  />
);

export const groupedByDeclaration = (
  <DataTable
    {...table}
    features={[
      groupingPanel("team", {
        groupAggregates: aggregate({ name: "count" }, { columns }),
      }),
    ]}
    summaryRow={aggregate({ name: "count" }, { columns })}
  />
);

export const detailed = (
  <DataTable {...table} features={[rowDetail((row) => <p>{row.name}</p>)]} />
);

export const nested = (
  <DataTable
    {...table}
    features={[
      nestedTable((row) => ({
        label: row.name,
        table: () => <DataTable {...table} data={row.reports ?? []} />,
      })),
    ]}
  />
);

export const treed = (
  <DataTable
    {...table}
    features={[tree({ getChildren: (row) => row.reports })]}
  />
);

export const acted = (
  <DataTable
    {...table}
    features={[
      rowActions(
        [
          {
            key: "open",
            label: "Open",
            onClick: (row) => {
              save(row.id);
            },
          },
        ],
        {
          onDeleteRow: (row) => {
            save(row.id);
          },
        }
      ),
    ]}
  />
);

export const reordered = (
  <DataTable
    {...table}
    features={[
      rowReorder((from, to, row) => {
        save(row.id, String(from), to);
      }),
    ]}
  />
);

export const selected = (
  <DataTable {...table} features={[selection({ getId: (row) => row.name })]} />
);

export const filtered = (
  <DataTable
    {...table}
    features={[
      filters([
        {
          key: "team",
          type: "select",
          label: "Team",
          getValue: (row) => row.team,
        },
      ]),
    ]}
  />
);

export const filteredByFamily = (
  <DataTable
    {...table}
    features={[
      filteringFamily([
        {
          key: "team",
          type: "select",
          label: "Team",
          getValue: (row) => row.team,
        },
      ]),
    ]}
  />
);

export const summarised = (
  <DataTable
    {...table}
    features={[
      pinnedSummaryRows({
        bottom: [{ id: "total", name: "Total", team: "" }],
      }),
    ]}
  />
);

export const exported = (
  <DataTable
    {...table}
    features={[
      exportCsv({
        onAfterExport: ({ rows: written }) => {
          save(written[0]?.id ?? "");
        },
      }),
    ]}
  />
);

export const withMenu = (
  <DataTable
    {...table}
    features={[
      contextMenu({
        items: (target) =>
          target.kind === "header"
            ? []
            : [
                {
                  key: "open",
                  label: target.row.name,
                  onSelect: () => {
                    save(target.row.id);
                  },
                },
              ],
      }),
    ]}
  />
);

export const ofTheHost = (
  <DataTable
    {...table}
    features={[
      feature("open-row", {}, (host) => {
        host.registerContextMenuItems((target) =>
          target.kind === "header"
            ? []
            : [
                {
                  key: "open",
                  label: target.row.name,
                  onSelect: () => {
                    save(target.row.id);
                  },
                },
              ]
        );
      }),
    ]}
  />
);
