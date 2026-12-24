import type { ExportWriteContext } from "@adapttable/core/export";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import {
  type DataTableShellResult,
  useDataTableShell,
} from "../useDataTableShell";
import { RowScrollContext } from "../virtual/rowScroll";
import { cellNavigation } from "./cell-navigation";
import { DataTableShellView } from "./chromeBodyGate";
import { editing } from "./editing";
import { exportCsv } from "./export-csv";
import { useFeatureState } from "./featureState";
import { findInTable } from "./find-in-table";
import { grouping } from "./grouping";
import { FeatureProviders } from "./providers";
import { selectionStats } from "./selection-stats";
import { EXPORT_STATE } from "./stateKeys";
import { applyTableFeatures, type TableFeature } from "./tableFeature";
import { tree } from "./tree";
import { virtualize } from "./virtualize";

/**
 * A cell's row number counts the rows as they are drawn. Groups and trees
 * draw them in another order than the source holds them, and a tree draws
 * rows the source does not list, so whatever turns the number back into a row
 * reads the drawn ones.
 */
interface Row {
  id: string;
  name: string;
  team: string;
  points: number;
  children?: Row[];
}
const row = (id: string, team: string, points: number): Row => ({
  id,
  name: `Name ${id}`,
  team,
  points,
});
/** Drawn by team: a, c, then b. */
const TEAMS: Row[] = [
  row("a", "Core", 1),
  row("b", "Platform", 20),
  row("c", "Core", 300),
];
/** Drawn: p, its children x and y, then q. */
const NESTED: Row[] = [
  {
    ...row("p", "Core", 1),
    children: [row("x", "Core", 20), row("y", "Core", 300)],
  },
  row("q", "Platform", 4000),
];
const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name, editable: true },
  { key: "points", header: "Points", accessor: (r) => r.points },
];

/** The rows in the order the body draws them. */
function drawn(view: DataTableShellResult<Row>): readonly Row[] {
  const { grouping: groups, tree: nodes } = view.tableProps;
  if (nodes) return nodes.entries.map((entry) => entry.row);
  if (!groups) return view.chrome.source.rows;
  return groups.entries.flatMap((entry) =>
    entry.kind === "row" ? [entry.row] : []
  );
}

/** The export button a toolbar draws. */
function ExportButton() {
  const state = useFeatureState(EXPORT_STATE);
  return (
    <button type="button" onClick={() => state?.onExportCsv?.()}>
      Export
    </button>
  );
}

function Cells({ view }: { readonly view: DataTableShellResult<Row> }) {
  const grid = view.gridFocus;
  return (
    <div ref={view.rootRef}>
      <table {...grid.getGridProps()}>
        <tbody>
          {drawn(view).map((item, index) => (
            <tr key={item.id} {...grid.getRowPropsAt(index)}>
              {columns.map((column, col) => (
                <td
                  key={column.key}
                  data-testid={`${item.id}-${column.key}`}
                  {...grid.getCellPropsAt(index, col)}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ExportButton />
    </div>
  );
}

function mount(
  data: Row[],
  features: readonly TableFeature<Row>[],
  scrollToRow: ((row: Row) => void) | null = null
) {
  const props = applyTableFeatures({
    features,
    data,
    columns,
    rowKey: (r: Row) => r.id,
    urlSync: false,
    forceMobile: false,
  });
  let latest: DataTableShellResult<Row> | undefined;
  function Shell() {
    return (
      <DataTableShellView<Row> shell={useDataTableShell(props, () => null)}>
        {(view) => {
          latest = view;
          return <Cells view={view} />;
        }}
      </DataTableShellView>
    );
  }
  render(
    <FeatureProviders props={props}>
      <RowScrollContext.Provider value={scrollToRow}>
        <Shell />
      </RowScrollContext.Provider>
    </FeatureProviders>
  );
  return () => latest!;
}

const cell = (id: string) => screen.getByTestId(id);

/** Two tables whose second drawn row is not the source's second row. */
const CASES = [
  {
    kind: "grouped",
    data: TEAMS,
    feature: () => grouping("team"),
    first: "a",
    second: "c",
    sum: 301,
    count: 3,
  },
  {
    kind: "tree",
    data: NESTED,
    feature: () =>
      tree<Row>({
        getChildren: (r) => r.children,
        expandedIds: ["p"],
      }),
    first: "p",
    second: "x",
    sum: 21,
    count: 4,
  },
] as const;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each(CASES)(
  "the drawn rows of a $kind table",
  ({ data, feature, first, second, sum, count }) => {
    const focusSecond = (view: () => DataTableShellResult<Row>) => {
      act(() => view().gridFocus.focusCell({ row: 1, col: 0 }));
      return cell(`${second}-name`);
    };
    const selectTwo = (view: () => DataTableShellResult<Row>, col = 0) => {
      act(() => view().gridFocus.focusCell({ row: 0, col }));
      const name = col === 0 ? "name" : "points";
      fireEvent.keyDown(cell(`${first}-${name}`), {
        key: "ArrowDown",
        shiftKey: true,
      });
      return cell(`${second}-${name}`);
    };

    it("opens the editor of the focused row", () => {
      const view = mount(data, [
        feature(),
        cellNavigation(),
        editing<Row>(vi.fn()),
      ]);
      fireEvent.keyDown(focusSecond(view), { key: "Enter" });
      expect(view().tableProps.editing?.state.active).toMatchObject({
        rowId: second,
        columnKey: "name",
      });
    });

    it("walks to its last row and names how many there are", () => {
      const view = mount(data, [feature(), cellNavigation()]);
      fireEvent.keyDown(focusSecond(view), { key: "End", ctrlKey: true });
      expect(view().gridFocus.active?.row).toBe(count - 1);
      expect(screen.getByRole("grid")).toHaveAttribute(
        "aria-rowcount",
        String(count)
      );
    });

    it("scrolls a window to the focused row", () => {
      const scrollToRow = vi.fn();
      const view = mount(data, [feature(), cellNavigation()], scrollToRow);
      focusSecond(view);
      expect(scrollToRow).toHaveBeenLastCalledWith(
        expect.objectContaining({ id: second })
      );
    });

    it("pastes into the focused row", async () => {
      vi.stubGlobal("navigator", {
        clipboard: { readText: () => Promise.resolve("New") },
      });
      const onPaste = vi.fn();
      const view = mount(data, [feature(), cellNavigation({ onPaste })]);
      fireEvent.keyDown(focusSecond(view), { key: "v", ctrlKey: true });
      await vi.waitFor(() => expect(onPaste).toHaveBeenCalledOnce());
      expect(onPaste.mock.calls[0]?.[0]).toMatchObject([
        { row: { id: second }, columnKey: "name", value: "New" },
      ]);
    });

    it("fills the row below with the first row's value", () => {
      const onFill = vi.fn();
      const view = mount(data, [feature(), cellNavigation({ onFill })]);
      fireEvent.keyDown(selectTwo(view), { key: "d", ctrlKey: true });
      expect(onFill.mock.calls[0]?.[0]).toMatchObject([
        { row: { id: second }, columnKey: "name", value: `Name ${first}` },
      ]);
    });

    it("copies the selected rows", async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal("navigator", { clipboard: { writeText } });
      const view = mount(data, [feature(), cellNavigation()]);
      fireEvent.keyDown(selectTwo(view), { key: "c", ctrlKey: true });
      await vi.waitFor(() => expect(writeText).toHaveBeenCalledOnce());
      expect(writeText.mock.calls[0]?.[0]).toBe(
        `Name ${first}\nName ${second}`
      );
    });

    it("marks a match on the row that holds it", () => {
      const view = mount(data, [feature(), findInTable()]);
      act(() => {
        view().find.setOpen(true);
        view().find.setQuery(`Name ${second}`);
      });
      expect(cell(`${second}-name`)).toHaveAttribute("data-cell-match", "");
      expect(document.querySelectorAll("[data-cell-match]")).toHaveLength(1);
    });

    it("totals the selected cells", () => {
      const view = mount(data, [feature(), cellNavigation(), selectionStats()]);
      selectTwo(view, 1);
      expect(view().selectionStats).toMatchObject({ cells: 2, sum });
    });

    it("exports the selected range", async () => {
      // `false` stops the download once the rows are known.
      const onBeforeExport = vi.fn((_file: { rows: readonly Row[] }) => false);
      const view = mount(data, [
        feature(),
        cellNavigation(),
        exportCsv<Row>({ scope: "range", onBeforeExport }),
      ]);
      selectTwo(view);
      fireEvent.click(screen.getByRole("button", { name: "Export" }));
      await vi.waitFor(() => expect(onBeforeExport).toHaveBeenCalledOnce());
      expect(onBeforeExport.mock.calls[0]?.[0].rows).toMatchObject([
        { id: first },
        { id: second },
      ]);
    });
  }
);

/** Two hundred rows, drawn a screenful at a time. */
const LONG: Row[] = Array.from({ length: 200 }, (_, index) =>
  row(`r${String(index)}`, "Core", index)
);

describe.each([
  { kind: "grouped", data: LONG, feature: () => grouping<Row>("team") },
  {
    kind: "tree",
    data: [{ ...row("p", "Core", 0), children: LONG.slice(1) }],
    feature: () =>
      tree<Row>({ getChildren: (r) => r.children, expandedIds: ["p"] }),
  },
])("a $kind table that draws a window of its rows", ({ data, feature }) => {
  it("numbers every row, not the ones in the window", () => {
    const view = mount(data, [feature(), virtualize(), cellNavigation()]);
    expect(drawn(view()).length).toBeLessThan(200);
    act(() => view().gridFocus.focusCell({ row: 0, col: 0 }));
    fireEvent.keyDown(screen.getByRole("grid"), { key: "End", ctrlKey: true });
    expect(view().gridFocus.active?.row).toBe(199);
  });

  it("exports every row, not the ones in the window", async () => {
    const build = vi.fn((_context: ExportWriteContext) => ({
      parts: [],
      mimeType: "text/plain",
      text: "",
    }));
    mount(data, [
      feature(),
      virtualize(),
      exportCsv<Row>({ writer: { extension: "txt", build } }),
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await vi.waitFor(() => expect(build).toHaveBeenCalledOnce());
    const names = build.mock.calls[0]![0].table.rows.map(([name]) => name);
    expect(names).toContain("Name r199");
  });

  it("finds a row outside the window", () => {
    const view = mount(data, [
      feature(),
      virtualize(),
      cellNavigation(),
      findInTable(),
    ]);
    act(() => {
      view().find.setOpen(true);
      view().find.setQuery("Name r199");
    });
    expect(view().find.matches).toHaveLength(1);
  });
});
