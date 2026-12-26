import {
  type ColumnDef,
  createMemoryAdapter,
  type TableQuery,
  useServerData,
} from "@adapttable/react";
import { act, fireEvent, waitFor, within } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { cards } from "./cards";
import { DataTable } from "./DataTable";
import { search } from "./search";
import { selection } from "./selection";
import { urlState } from "./url-state";

interface Row {
  readonly id: string;
  readonly name: string;
}

const ROWS: readonly Row[] = [{ id: "m", name: "Mia" }];
const UPDATED: readonly Row[] = [{ id: "m", name: "Mia Chen" }];
const COLUMNS: ColumnDef<Row>[] = [
  {
    key: "name",
    header: "Name",
    sortable: true,
    Cell: ({ row }) => <strong>{row.name}</strong>,
  },
];
const getRowId = (row: Row) => row.id;
const FEATURES = [cards(), search(), selection()];
const breakpoint = 720;

it.each([false, true])(
  "hydrates the explicit layout against an opposite viewport (mobile %s)",
  (mobile) => {
    vi.stubGlobal("matchMedia", () => ({
      matches: !mobile,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const table = (
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={getRowId}
        forceMobile={mobile}
        features={[cards()]}
      />
    );
    const host = document.createElement("div");
    const recoverable = vi.fn();
    let root: Root | undefined;
    try {
      host.innerHTML = renderToString(table);
      document.body.append(host);
      const content = within(host);
      const body = mobile
        ? content.getByRole("list")
        : content.getByRole("table");
      expect(body).toHaveTextContent("Mia");

      act(() => {
        root = hydrateRoot(host, table, { onRecoverableError: recoverable });
      });

      expect(
        mobile ? content.getByRole("list") : content.getByRole("table")
      ).toBe(body);
      expect(body).toHaveTextContent("Mia");
      expect(recoverable).not.toHaveBeenCalled();
    } finally {
      act(() => root?.unmount());
      host.remove();
      vi.unstubAllGlobals();
    }
  }
);

it("hydrates a restored server table and keeps its view when the layout changes", async () => {
  const urlAdapter = createMemoryAdapter(
    "page=2&limit=1&sortBy=name&sortDir=desc"
  );
  const queries: TableQuery[] = [];
  const listeners = new Set<() => void>();
  let mobile = false;
  vi.stubGlobal("matchMedia", (query: string) => {
    const layout = query === `(max-width: ${String(breakpoint)}px)`;
    return {
      get matches() {
        return layout && mobile;
      },
      addEventListener: (_event: string, listener: () => void) => {
        if (layout) listeners.add(listener);
      },
      removeEventListener: (_event: string, listener: () => void) => {
        listeners.delete(listener);
      },
    };
  });

  function Table({ rows }: Readonly<{ rows: readonly Row[] }>) {
    const source = useServerData({
      rows,
      total: 3,
      urlAdapter,
      mobileBreakpoint: breakpoint,
      paginationMode: "paged",
      onQueryChange: (query) => {
        queries.push(query);
      },
    });
    return (
      <DataTable
        source={source}

        columns={COLUMNS}
        rowKey={getRowId}
        mobileBreakpoint={breakpoint}
        features={[urlState({ adapter: urlAdapter }), ...FEATURES]}
      />
    );
  }

  const host = document.createElement("div");
  const recoverable = vi.fn();
  let root: Root | undefined;
  try {
    host.innerHTML = renderToString(<Table rows={ROWS} />);
    document.body.append(host);
    const table = within(host);
    expect(table.getByRole("table")).toHaveTextContent("Mia");
    act(() => {
      root = hydrateRoot(host, <Table rows={ROWS} />, {
        onRecoverableError: recoverable,
      });
    });
    await waitFor(() => expect(queries).toHaveLength(1));
    expect(queries[0]).toMatchObject({
      page: 2,
      sortLevels: [{ key: "name", dir: "desc" }],
    });
    expect(recoverable).not.toHaveBeenCalled();

    const row = table.getByRole("row", { name: /Mia/ });
    fireEvent.click(within(row).getByRole("checkbox"));
    const field = table.getByRole("searchbox");
    field.focus();

    act(() => {
      mobile = true;
      listeners.forEach((listener) => listener());
    });
    expect(table.queryByRole("table")).toBeNull();
    const card = host.querySelector<HTMLElement>(
      '[data-adapttable-part="card"]'
    )!;
    expect(within(card).getByRole("checkbox")).toBeChecked();
    expect(card.querySelector("strong")).toHaveTextContent("Mia");
    expect(field).toHaveFocus();
    expect(queries).toHaveLength(1);

    act(() => root?.render(<Table rows={UPDATED} />));
    expect(within(card).getByText("Mia Chen")).toBeInTheDocument();
    expect(within(card).getByRole("checkbox")).toBeChecked();
    act(() => {
      mobile = false;
      listeners.forEach((listener) => listener());
    });
    expect(table.getByRole("table")).toHaveTextContent("Mia Chen");
    expect(field).toHaveFocus();
    expect(queries).toHaveLength(1);

    fireEvent.click(table.getByRole("button", { name: "Next page" }));
    await waitFor(() => expect(queries).toHaveLength(2));
    expect(queries[1]?.page).toBe(3);
  } finally {
    act(() => root?.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
