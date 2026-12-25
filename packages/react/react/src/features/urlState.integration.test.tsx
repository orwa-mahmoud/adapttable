import { resetDevWarnings } from "@adapttable/core/binding";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { TestTable } from "../internal/testTable";
import type { KitTableProps } from "../kit/tableComposition";
import { createMemoryAdapter } from "../url/adapter";
import { useSavedViews, type UseSavedViewsResult } from "../url/useSavedViews";
import {
  type DataTableShellResult,
  useDataTableShell,
} from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";
import { densityChooser } from "./density";
import { savedViews } from "./factories";
import { FeatureProviders, useFeatureState } from "./providers";
import { applyTableFeatures, type TableFeature } from "./tableFeature";
import { urlState } from "./url-state";
import { QUERY_STRING_VIEW } from "./urlStateKey";

interface Row {
  readonly id: string;
  readonly name: string;
}

const ROWS: Row[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Bob" },
];
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", sortable: true },
];

type Captured = DataTableShellResult<Row> & {
  readonly savedViews: UseSavedViewsResult;
};

/** A table with exactly these features, read after each change. */
function mount(features: readonly TableFeature<Row>[]) {
  const props = applyTableFeatures({
    data: ROWS,
    columns: COLUMNS,
    rowKey: (row: Row) => row.id,
    forceMobile: false,
    features,
  });
  let latest: Captured | undefined;
  function Shell() {
    // What the saved-views control reads: the table's own query string.
    const query = useFeatureState(QUERY_STRING_VIEW);
    const views = useSavedViews({
      storageKey: "people",
      urlAdapter: query?.adapter,
      urlKey: query?.key,
    });
    return (
      <DataTableShellView<Row> shell={useDataTableShell(props, () => null)}>
        {(view) => {
          latest = { ...view, savedViews: views };
          return null;
        }}
      </DataTableShellView>
    );
  }
  render(
    <FeatureProviders props={props}>
      <Shell />
    </FeatureProviders>
  );
  return () => latest!;
}

const sortDown = (table: () => DataTableShellResult<Row>) => {
  act(() => {
    table().source.setSortLevels([{ key: "name", dir: "desc" }]);
  });
};

const warn = vi.fn<(message: string) => void>();
beforeEach(() => {
  resetDevWarnings();
  warn.mockReset();
  vi.spyOn(console, "warn").mockImplementation(warn);
  globalThis.history.replaceState(null, "", "/");
  globalThis.localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("a table without urlState()", () => {
  it("sorts in memory and leaves the address alone", () => {
    globalThis.history.replaceState(null, "", "/?q=Bob");
    const table = mount([densityChooser()]);

    expect(table().source.rows).toHaveLength(2);
    sortDown(table);
    act(() => {
      table().chromeProps.onDensityChange("compact");
    });
    expect(table().source.rows[0]?.name).toBe("Bob");
    expect(table().density).toBe("compact");
    cleanup();
    expect(globalThis.location.search).toBe("?q=Bob");
    // Features that can use an address and have none are not a mistake.
    expect(warn).not.toHaveBeenCalled();
  });

  it("says what a key or an adapter on the table needs", () => {
    const given = {
      data: ROWS,
      columns: COLUMNS,
      rowKey: (row: Row) => row.id,
      urlKey: "people",
    } satisfies KitTableProps<Row> & { urlKey: string };
    render(<TestTable<Row> {...given} />);

    expect(warn).toHaveBeenCalledTimes(1);
    const said = warn.mock.calls[0]?.[0];
    expect(said).toContain("urlState()");
    expect(said).toContain("/url-state");
    expect(said).toContain("urlKey");
  });

  it("says that a key beside urlState() belongs in it", () => {
    const given = {
      data: ROWS,
      columns: COLUMNS,
      rowKey: (row: Row) => row.id,
      features: [urlState()],
      urlKey: "people",
    } satisfies KitTableProps<Row> & { urlKey: string };
    render(<TestTable<Row> {...given} />);

    expect(warn.mock.calls[0]?.[0]).toContain("urlState({ key, adapter })");
  });
});

describe("urlState()", () => {
  it("opens the view the address holds and writes it back under its key", () => {
    const adapter = createMemoryAdapter("people.q=Bob&other.q=Ada");
    const table = mount([urlState({ adapter, key: "people" })]);

    expect(table().source.rows.map((row) => row.name)).toEqual(["Bob"]);
    sortDown(table);
    cleanup();
    const params = new URLSearchParams(adapter.getSearch());
    expect(params.get("people.sort")).toBe("name:desc");
    expect(params.get("other.q")).toBe("Ada");
  });

  it("uses the browser's own address when it is given none", () => {
    globalThis.history.replaceState(null, "", "/?q=Ada");
    const table = mount([urlState()]);

    expect(table().source.rows.map((row) => row.name)).toEqual(["Ada"]);
    sortDown(table);
    cleanup();
    expect(new URLSearchParams(globalThis.location.search).get("sort")).toBe(
      "name:desc"
    );
  });

  it("keeps the view when the host renders its features inline", () => {
    const adapter = createMemoryAdapter("");
    const inline = () => (
      <TestTable<Row>
        data={ROWS}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        features={[urlState({ adapter })]}
      />
    );
    const { container, rerender } = render(inline());
    const row = container.querySelector("tr");
    rerender(inline());
    expect(container.querySelector("tr")).toBe(row);
  });
});

describe("savedViews() without urlState()", () => {
  it("saves and applies a view, the density included, with no address", () => {
    const table = mount([
      densityChooser(),
      savedViews({ storageKey: "people" }),
    ]);
    const views = () => table().savedViews;
    sortDown(table);
    act(() => {
      table().chromeProps.onDensityChange("compact");
    });
    act(() => {
      views().save("Down");
    });
    act(() => {
      table().source.setSortLevels([]);
      table().chromeProps.onDensityChange("comfortable");
    });
    expect(table().density).toBe("comfortable");

    act(() => {
      views().apply("Down");
    });
    expect(table().density).toBe("compact");
    expect(table().source.sortLevels).toEqual([{ key: "name", dir: "desc" }]);
    expect(globalThis.location.search).toBe("");
  });
});
