/** A Vue mount adapter for the unchanged framework-neutral behavioral suite. */
import { type TableLabels } from "@adapttable/core";
import {
  CONFORMANCE_COLUMNS,
  CONFORMANCE_ROWS,
  type ConformanceDriver,
  type ConformanceMount,
  type ConformanceRow,
  type ConformanceScenario,
  type ConformanceTest,
  tableConformanceTests,
} from "@adapttable/core/conformance";
import { expect, vi } from "vitest";
import { type App, createApp, nextTick, ref, type VNode } from "vue";

import type { CellRange, DataTableProps } from "../src/adapter";
import type {
  cards,
  cellNavigation,
  editing,
  grouping,
  rowReorder,
  selection,
  virtualize,
} from "../src/features";
import type { createAdapterSearchFeature } from "../src/features/search";
import type { ColumnDef } from "../src/index";
import { useServerData } from "../src/source/useServerData";

interface NativeKit {
  name: string;
  render: (props: ScenarioProps) => VNode;
  install?: (app: App) => void;
  cards: typeof cards;
  cellNavigation: typeof cellNavigation;
  editing: typeof editing;
  grouping: typeof grouping;
  rowReorder: typeof rowReorder;
  search: ReturnType<typeof createAdapterSearchFeature>;
  selection: typeof selection;
  virtualize: typeof virtualize;
}

// The scenario sends only behavioral options, not a promise about a kit's
// independently typed styling/provider properties.
type ScenarioProps = Pick<
  DataTableProps<ConformanceRow>,
  | "data"
  | "columns"
  | "rowKey"
  | "tableLabel"
  | "dir"
  | "forceMobile"
  | "labels"
  | "defaults"
  | "features"
  | "paginationMode"
  | "onRowClick"
  | "isCellFlashing"
  | "searchPlaceholder"
  | "source"
  | "onViewChange"
>;

interface NativeScenario extends ConformanceScenario {
  onRangeChange?: (range: CellRange | null) => void;
  onRowClick?: (row: ConformanceRow) => void;
  isCellFlashing?: (rowId: string, columnKey: string) => boolean;
  searchPlaceholder?: string;
  total?: number;
  /** Table labels beyond the neutral suite's; they replace `labels`. */
  tableLabels?: TableLabels;
}
interface NativeDriver extends ConformanceDriver {
  mount: (scenario: NativeScenario) => ConformanceMount;
}

export function nativeConformanceDriver(kit: NativeKit): NativeDriver {
  return {
    name: kit.name,
    mount(scenario: NativeScenario) {
      const columns: ColumnDef<ConformanceRow>[] = scenario.columns.map(
        (column) => ({
          key: column.key,
          header: column.header,
          sortable: column.sortable,
          editable: scenario.onCellEdit !== undefined,
          accessor: (row) => row[column.key],
        })
      );
      const { onCellEdit, onRowReorder, groupBy } = scenario;
      const props: ScenarioProps = {
        data: scenario.rows,
        columns,
        rowKey: (row) => row.id,
        tableLabel: scenario.tableLabel,
        dir: scenario.dir,
        forceMobile: scenario.mobile,
        labels: scenario.tableLabels ?? scenario.labels,
        defaults:
          scenario.pageSize === undefined
            ? undefined
            : { limit: scenario.pageSize },
        features: [
          kit.cards(),
          kit.search(),
          ...(scenario.selectable ? [kit.selection()] : []),
          ...(scenario.navigable
            ? [kit.cellNavigation({ onRangeChange: scenario.onRangeChange })]
            : []),
          ...(onCellEdit
            ? [
                kit.editing<ConformanceRow>((row, key, value) => {
                  onCellEdit(row.id, key, value);
                }),
              ]
            : []),
          ...(onRowReorder
            ? [
                kit.rowReorder<ConformanceRow>((from, to, row) => {
                  onRowReorder(from, to, row.id);
                }),
              ]
            : []),
          ...(groupBy ? [kit.grouping(groupBy)] : []),
          ...(scenario.virtualize ? [kit.virtualize({ maxHeight: 200 })] : []),
        ],
        ...(scenario.virtualize ? { paginationMode: "infinite" } : {}),
        onRowClick: scenario.onRowClick,
        isCellFlashing: scenario.isCellFlashing,
        searchPlaceholder: scenario.searchPlaceholder,
        onViewChange: scenario.onViewChange,
      };
      const container = document.createElement("div");
      document.body.append(container);
      const tick = ref(0);
      const { onQueryChange } = scenario;
      const app = createApp({
        setup: () => {
          // A server scenario is served by a server source, as a host
          // builds one.
          const source = onQueryChange
            ? useServerData<ConformanceRow>({
                rows: scenario.rows,
                total: scenario.total ?? scenario.rows.length,
                urlSync: false,
                defaults: props.defaults,
                onQueryChange: (query, info) => {
                  onQueryChange(query, info);
                },
              })
            : undefined;
          return () => render(source);
        },
      });
      const render = (
        source: ReturnType<typeof useServerData<ConformanceRow>> | undefined
      ) => {
        const generation = tick.value;
        const flash = scenario.isCellFlashing;
        return kit.render({
          ...props,
          ...(source
            ? { data: undefined, defaults: undefined, source: source.value }
            : {}),
          isCellFlashing: flash
            ? (rowId, columnKey) =>
                generation >= 0 && flash(rowId, columnKey) === true
            : undefined,
        });
      };
      kit.install?.(app);
      app.mount(container);
      return {
        container,
        ready: nextTick(),
        refresh: () => {
          tick.value += 1;
          return nextTick();
        },
        unmount: () => {
          app.unmount();
          container.remove();
        },
      };
    },
  };
}

/** Native DOM events plus the runner's retry mechanism; no simulated model. */
export const nativeConformanceHarness = {
  fireEvent: {
    click(element: Element) {
      element.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true })
      );
    },
    keyDown(element: Element, init?: KeyboardEventInit) {
      element.dispatchEvent(
        new KeyboardEvent("keydown", {
          ...init,
          bubbles: true,
          cancelable: true,
        })
      );
    },
  },
  waitFor: <T>(callback: () => T): Promise<T> => vi.waitFor(callback),
};

/** Additional rendered range checks over the same real native mount. */
export type { ConformanceRow } from "@adapttable/core/conformance";

import { defaultLabels } from "@adapttable/core/binding";

/**
 * The neutral table conformance tests, mounted through a Vue kit's driver.
 *
 * @param driver - The kit's driver.
 * @returns The tests, for the kit's runner to register.
 */
export function nativeTableConformanceTests(
  driver: NativeDriver
): readonly ConformanceTest[] {
  return tableConformanceTests(driver, {
    expect,
    ...nativeConformanceHarness,
  });
}

export function nativeRangeConformanceTests(
  driver: NativeDriver
): readonly ConformanceTest[] {
  return [false, true].map((rtl) => ({
    name: `extends, shrinks and collapses a keyboard cell range (${rtl ? "RTL" : "LTR"})`,
    async run() {
      const report = vi.fn<(range: CellRange | null) => void>();
      const view = driver.mount({
        rows: CONFORMANCE_ROWS,
        columns: CONFORMANCE_COLUMNS,
        tableLabel: "People",
        dir: rtl ? "rtl" : "ltr",
        navigable: true,
        onRangeChange: report,
      });
      try {
        await view.ready;
        const grid = view.container.querySelector<HTMLElement>('[role="grid"]');
        if (!grid) throw new Error("Missing native grid");
        const cell = (row: number, col: number) =>
          view.container.querySelector<HTMLElement>(
            `[data-grid-cell="${row}:${col}"]`
          );
        cell(0, 0)?.focus();
        nativeConformanceHarness.fireEvent.keyDown(grid, {
          key: rtl ? "ArrowLeft" : "ArrowRight",
          shiftKey: true,
        });
        await vi.waitFor(() => expect(document.activeElement).toBe(cell(0, 1)));
        nativeConformanceHarness.fireEvent.keyDown(grid, {
          key: "ArrowDown",
          shiftKey: true,
        });
        await vi.waitFor(() => {
          expect(report).toHaveBeenLastCalledWith({
            anchor: { row: 0, col: 0 },
            head: { row: 1, col: 1 },
          });
          expect(document.activeElement).toBe(cell(1, 1));
          expect(
            view.container.querySelectorAll(
              '[data-grid-cell][aria-selected="true"]'
            )
          ).toHaveLength(4);
          expect(
            view.container.querySelector(
              '[data-adapttable-part="grid-announcer"]'
            )?.textContent
          ).toBe(
            defaultLabels.gridRangeSelection({
              fromRow: 1,
              toRow: 2,
              fromColumn: 1,
              toColumn: 2,
              cells: 4,
            })
          );
        });
        nativeConformanceHarness.fireEvent.keyDown(grid, {
          key: "ArrowUp",
          shiftKey: true,
        });
        await vi.waitFor(() => {
          expect(report).toHaveBeenLastCalledWith({
            anchor: { row: 0, col: 0 },
            head: { row: 0, col: 1 },
          });
          expect(
            view.container.querySelectorAll(
              '[data-grid-cell][aria-selected="true"]'
            )
          ).toHaveLength(2);
        });
        // An unmodified move collapses the rectangle to its destination cell.
        nativeConformanceHarness.fireEvent.keyDown(grid, { key: "ArrowDown" });
        await vi.waitFor(() => {
          // Public range callbacks normalize a single focused cell to null.
          expect(report).toHaveBeenLastCalledWith(null);
          expect(document.activeElement).toBe(cell(1, 1));
          expect(
            view.container.querySelectorAll(
              '[data-grid-cell][aria-selected="true"]'
            )
          ).toHaveLength(0);
        });
      } finally {
        view.unmount();
      }
    },
  }));
}

/** Row activation and changed-cell marks, on desktop rows and phone cards. */
export function nativeRowConformanceTests(
  driver: NativeDriver
): readonly ConformanceTest[] {
  const layout = (mobile: boolean) => (mobile ? "phone cards" : "desktop rows");
  const rowOf = (root: ParentNode, mobile: boolean, id: string) => {
    const row = root.querySelector<HTMLElement>(
      mobile
        ? `[data-adapttable-part="card"][data-row-id="${id}"]`
        : `tr[data-row-id="${id}"]`
    );
    if (!row) throw new Error(`Missing row ${id}`);
    return row;
  };
  return [false, true].flatMap((mobile) => [
    {
      name: `activates a row by click, Enter and Space (${layout(mobile)})`,
      async run() {
        const activate = vi.fn<(row: ConformanceRow) => void>();
        const view = driver.mount({
          rows: CONFORMANCE_ROWS,
          columns: CONFORMANCE_COLUMNS,
          tableLabel: "People",
          mobile,
          onRowClick: activate,
        });
        try {
          await view.ready;
          const row = rowOf(view.container, mobile, "r2");
          expect(row.hasAttribute("data-clickable")).toBe(true);
          expect(rowOf(view.container, mobile, "r1").tabIndex).toBe(0);
          expect(row.tabIndex).toBe(-1);
          const text = [...row.querySelectorAll<HTMLElement>("*")].find(
            (element) => element.textContent.trim() === "Grace"
          );
          nativeConformanceHarness.fireEvent.click(text ?? row);
          nativeConformanceHarness.fireEvent.keyDown(row, { key: "Enter" });
          nativeConformanceHarness.fireEvent.keyDown(row, { key: " " });
          expect(activate.mock.calls.map(([target]) => target.id)).toEqual([
            "r2",
            "r2",
            "r2",
          ]);
        } finally {
          view.unmount();
        }
      },
    },
    {
      name: `leaves rows inert without onRowClick (${layout(mobile)})`,
      async run() {
        const view = driver.mount({
          rows: CONFORMANCE_ROWS,
          columns: CONFORMANCE_COLUMNS,
          tableLabel: "People",
          mobile,
        });
        try {
          await view.ready;
          const row = rowOf(view.container, mobile, "r2");
          expect(row.hasAttribute("data-clickable")).toBe(false);
          expect(row.hasAttribute("data-adapttable-row")).toBe(false);
        } finally {
          view.unmount();
        }
      },
    },
    {
      name: `marks only the cells isCellFlashing names (${layout(mobile)})`,
      async run() {
        const view = driver.mount({
          rows: CONFORMANCE_ROWS,
          columns: CONFORMANCE_COLUMNS,
          tableLabel: "People",
          mobile,
          isCellFlashing: (rowId, columnKey) =>
            rowId === "r2" && columnKey === "age",
        });
        try {
          await view.ready;
          const marked = [
            ...view.container.querySelectorAll<HTMLElement>("[data-flash]"),
          ];
          expect(marked).toHaveLength(1);
          expect(marked[0]?.getAttribute("data-adapttable-part")).toBe(
            mobile ? "card-value" : "cell"
          );
          expect(marked[0]?.textContent.trim()).toBe("28");
          expect(rowOf(view.container, mobile, "r2").contains(marked[0]!)).toBe(
            true
          );
        } finally {
          view.unmount();
        }
      },
    },
  ]);
}

/** The search box's placeholder: the prop, ahead of the `searchPlaceholder` label. */
export function nativeSearchConformanceTests(
  driver: NativeDriver
): readonly ConformanceTest[] {
  const placeholders = (root: ParentNode) =>
    [...root.querySelectorAll<HTMLInputElement>("input[placeholder]")].map(
      (input) => input.placeholder
    );
  return [
    {
      name: "shows searchPlaceholder in the search box, ahead of the label",
      async run() {
        const view = driver.mount({
          rows: CONFORMANCE_ROWS,
          columns: CONFORMANCE_COLUMNS,
          tableLabel: "People",
          tableLabels: { searchPlaceholder: "From labels" },
          searchPlaceholder: "Search names",
        });
        try {
          await view.ready;
          expect(placeholders(view.container)).toContain("Search names");
          expect(placeholders(view.container)).not.toContain("From labels");
        } finally {
          view.unmount();
        }
      },
    },
    {
      name: "falls back to the searchPlaceholder label",
      async run() {
        const view = driver.mount({
          rows: CONFORMANCE_ROWS,
          columns: CONFORMANCE_COLUMNS,
          tableLabel: "People",
          tableLabels: { searchPlaceholder: "From labels" },
        });
        try {
          await view.ready;
          expect(placeholders(view.container)).toContain("From labels");
        } finally {
          view.unmount();
        }
      },
    },
  ];
}

/** A table served by a server source, and a frontend table's notice. */
export function nativeServerConformanceTests(
  driver: NativeDriver
): readonly ConformanceTest[] {
  const rowIds = (root: ParentNode) =>
    [...root.querySelectorAll<HTMLElement>('[data-adapttable-part="row"]')].map(
      (row) => row.dataset.rowId
    );
  const sortAge = (root: ParentNode) => {
    const header = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-adapttable-part="header-cell"]'
      ),
    ].find((cell) => cell.dataset.columnKey === "age");
    if (!header) throw new Error("Missing age header");
    nativeConformanceHarness.fireEvent.click(
      header.querySelector('button, [role="button"]') ?? header
    );
  };
  return [
    {
      name: "fetches the page from a server source and shows the host's rows",
      async run() {
        const fetch =
          vi.fn<NonNullable<ConformanceScenario["onQueryChange"]>>();
        const view = driver.mount({
          rows: CONFORMANCE_ROWS.slice(0, 2),
          columns: CONFORMANCE_COLUMNS,
          tableLabel: "People",
          pageSize: 1,
          total: 3,
          onQueryChange: (query, info) => {
            fetch(query, info);
          },
        });
        try {
          await view.ready;
          await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalledTimes(1);
          });
          expect(fetch.mock.calls[0]?.[0]).toMatchObject({ page: 1, limit: 1 });
          // The host's page is shown as sent: the table neither pages nor
          // sorts it.
          expect(rowIds(view.container)).toEqual(["r1", "r2"]);
          sortAge(view.container);
          await vi.waitFor(() => {
            expect(fetch.mock.lastCall?.[0]).toMatchObject({
              sortLevels: [{ key: "age", dir: "asc" }],
            });
          });
          expect(fetch.mock.lastCall?.[1].signal).toBeInstanceOf(AbortSignal);
          expect(fetch.mock.calls[0]?.[1].signal.aborted).toBe(true);
          expect(rowIds(view.container)).toEqual(["r1", "r2"]);
        } finally {
          view.unmount();
        }
      },
    },
    {
      name: "tells a frontend table's onViewChange what changed",
      async run() {
        const notice =
          vi.fn<NonNullable<ConformanceScenario["onViewChange"]>>();
        const view = driver.mount({
          rows: CONFORMANCE_ROWS,
          columns: CONFORMANCE_COLUMNS,
          tableLabel: "People",
          onViewChange: (query) => {
            notice(query);
          },
        });
        try {
          await view.ready;
          await nextTick();
          // The mount is not a change.
          expect(notice).not.toHaveBeenCalled();
          sortAge(view.container);
          await vi.waitFor(() => {
            expect(notice).toHaveBeenCalledTimes(1);
          });
          expect(notice.mock.calls[0]?.[0]).toMatchObject({
            sortLevels: [{ key: "age", dir: "asc" }],
          });
          // The table still sorts its own rows.
          expect(rowIds(view.container)).toEqual(["r2", "r1", "r3"]);
        } finally {
          view.unmount();
        }
      },
    },
  ];
}
