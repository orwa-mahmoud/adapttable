/**
 * Kits of a host's own, written without the binding's table builders: the
 * table draws the rows it is handed and leaves no room for the ones it is not.
 */
import { render, screen } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { describe, expect, it } from "vitest";

import type { ColumnDef } from "../columnDef";
import { DataTableShellView } from "../features/chromeBodyGate";
import { headerFilters } from "../features/factories";
import { useTableFeatures } from "../features/featureHost";
import { FeatureProviders } from "../features/providers";
import { useFrontendData } from "../source/useFrontendData";
import type { SharedTableRenderProps } from "../tableRenderProps";
import { createMemoryAdapter } from "../url/adapter";
import { useDataTableShell } from "../useDataTableShell";
import {
  type KitTable,
  type KitTableProps,
  TableComposition,
} from "./tableComposition";

interface Row {
  id: string;
  name: string;
}

const COLUMNS: ColumnDef<Row>[] = [{ key: "name", header: "Name" }];
/** As many rows as a built-in kit windows by itself. */
const MANY: Row[] = Array.from({ length: 500 }, (_, index) => ({
  id: String(index),
  name: `Row ${String(index)}`,
}));
const noForm = (): ReactNode => null;

/** The rows as handed over, with no space before or after them. */
function OwnTable<TRow>({
  table,
  rows,
  rowEntries,
  getRowId,
}: Readonly<
  Pick<
    SharedTableRenderProps<TRow>,
    "table" | "rows" | "rowEntries" | "getRowId"
  >
>) {
  const entries =
    rowEntries ?? rows.map((row) => ({ row, key: getRowId(row) }));
  return (
    <table>
      <thead>
        <tr>
          {table.columns.map((column) => (
            <th key={column.key}>{column.key}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {entries.map(({ key }) => (
          <tr key={key} data-testid="own-row" />
        ))}
      </tbody>
    </table>
  );
}

const KIT: KitTable = {
  Frame: ({ rootProps, rootRef, main }) => (
    <div ref={rootRef} {...rootProps}>
      {main}
    </div>
  ),
  toolbar: noForm,
  body: (view) => {
    if (view.chrome.body === "desktop")
      return <OwnTable {...view.tableProps} />;
    if (view.chrome.body === "mobile") return <ul data-testid="own-cards" />;
    return null;
  },
  skeleton: (_rows, _columns, labels) => <p>{labels.loading}</p>,
  empty: () => <p data-testid="own-empty" />,
  error: () => <p />,
  footer: noForm,
};

/** A root that lays the shell out by hand. */
function ByHand({ props }: Readonly<{ props: KitTableProps<Row> }>) {
  const shell = useDataTableShell<Row>(props, noForm);
  return (
    <DataTableShellView shell={shell}>
      {(view) => (
        <div ref={view.rootRef}>
          <OwnTable {...view.tableProps} />
        </div>
      )}
    </DataTableShellView>
  );
}

function Host({
  byHand = false,
  url = "",
  override,
}: Readonly<{
  byHand?: boolean;
  url?: string;
  override?: Partial<Omit<KitTableProps<Row>, "mode" | "source">>;
}>) {
  const [urlAdapter] = useState(() => createMemoryAdapter(url));
  const source = useFrontendData<Row>({
    data: MANY,
    columns: COLUMNS,
    urlAdapter,
    paginationMode: "infinite",
    defaults: { limit: MANY.length },
  });
  const props = useTableFeatures<KitTableProps<Row>>({
    columns: COLUMNS,
    rowKey: (row) => row.id,
    source,
    ...override,
  });
  return (
    <FeatureProviders props={props}>
      {byHand ? (
        <ByHand props={props} />
      ) : (
        <TableComposition<Row> props={props} kit={KIT} />
      )}
    </FeatureProviders>
  );
}

describe("a kit that draws its own table", () => {
  it("is handed every row of a long list by the composition", () => {
    render(<Host />);
    expect(screen.getAllByTestId("own-row")).toHaveLength(MANY.length);
  });

  it("is handed every row of a long list by a root laid out by hand", () => {
    render(<Host byHand />);
    expect(screen.getAllByTestId("own-row")).toHaveLength(MANY.length);
  });

  it("draws its desktop table under a header filter that matches nothing", () => {
    render(<Host url="q=nobody" override={{ features: [headerFilters()] }} />);
    expect(screen.getByRole("columnheader", { name: "name" })).toBeVisible();
    expect(screen.queryByTestId("own-row")).toBeNull();
    expect(screen.queryByTestId("own-cards")).toBeNull();
    expect(screen.getByTestId("own-empty")).toBeInTheDocument();
  });
});
