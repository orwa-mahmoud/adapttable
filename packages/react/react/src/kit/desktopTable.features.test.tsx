/**
 * The desktop table with its features, in a kit made of native elements. Each
 * test composes a feature, does what a reader does with it and checks the
 * rows, cells and headers the table then holds.
 */
import { ACTIONS_COLUMN_KEY } from "@adapttable/core";
import {
  defaultLabels as labels,
  REORDER_COLUMN_KEY,
} from "@adapttable/core/binding";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import {
  cellSpan,
  columnGroups,
  columnLayout,
  extraRows,
  fitColumns,
  pinnedSummaryRows,
  resizableColumns,
  selection,
} from "../features/factories";
import { rowActions } from "../features/row-actions";
import { virtualize } from "../features/virtualize";
import {
  cellNavigation,
  chipFilters,
  collapsibleColumnGroups,
  columnMenu,
  columnSelectionCheckbox,
  grouping,
  headerFilters,
  NativeTable,
  type NativeTableProps,
  type Person,
  rowDetail,
  rowEditing,
  rowReorder,
  tree,
} from "./nativeKit.test-utils";

const person = (id: string, name: string, age: number): Person => ({
  id,
  name,
  team: "core",
  age,
  active: true,
  tags: [],
});
const ROWS = [
  person("a", "Ada", 30),
  person("b", "Bob", 40),
  person("c", "Cy", 20),
];
const NAME: ColumnDef<Person> = {
  key: "name",
  header: "Name",
  accessor: (row) => row.name,
};
const AGE: ColumnDef<Person> = {
  key: "age",
  header: "Age",
  accessor: (row) => row.age,
};
const COLUMNS = [NAME, AGE];

const mount = (props: Partial<NativeTableProps> = {}) =>
  render(<NativeTable rows={ROWS} columns={COLUMNS} {...props} />);

const parts = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-adapttable-part="${name}"]`),
];
const part = (name: string) => parts(name)[0]!;
const cellOf = (text: string) => screen.getByText(text).closest("td")!;
const rowOf = (text: string) => cellOf(text).closest("tr")!;
const header = (name: string) =>
  screen.queryByRole("columnheader", { name: new RegExp(name) });
const names = () =>
  [...document.querySelectorAll("tbody [data-column-key='name']")].map(
    (cell) => ROWS.find((row) => cell.textContent?.includes(row.name))?.name
  );

describe("a row's detail", () => {
  it("opens under its row across every column, and closes again", () => {
    mount({
      features: [
        rowDetail<Person>((row) => <p>About {row.name}</p>),
        selection(),
      ],
    });
    fireEvent.click(
      screen.getAllByRole("button", { name: labels.expandRow })[1]!
    );
    const detail = cellOf("About Bob");
    // The detail toggle, the checkbox and the two columns.
    expect(detail).toHaveAttribute("colspan", "4");
    expect(detail.closest("tr")!.previousElementSibling).toBe(rowOf("Bob"));
    expect(screen.queryByText("About Ada")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: labels.collapseRow }));
    expect(screen.queryByText("About Bob")).toBeNull();
  });
});

describe("rows under rows", () => {
  it("opens a branch from its toggle and says how deep a row is", () => {
    mount({
      features: [
        tree<Person>({
          getParentId: (row) => (row.id === "b" ? "a" : null),
        }),
      ],
    });
    expect(names()).toEqual(["Ada", "Cy"]);
    expect(parts("tree-toggle")).toHaveLength(1);
    fireEvent.click(part("tree-toggle"));
    expect(names()).toEqual(["Ada", "Bob", "Cy"]);
    expect(part("tree-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("treegrid")).toBeInTheDocument();
    expect(rowOf("Ada")).toHaveAttribute("aria-level", "1");
    expect(rowOf("Bob")).toHaveAttribute("aria-level", "2");
  });
});

describe("rows under rows without a parent or children", () => {
  it("stay the flat list they are", () => {
    mount({ features: [tree<Person>()] });
    expect(names()).toEqual(["Ada", "Bob", "Cy"]);
    expect(parts("tree-toggle")).toHaveLength(0);
    expect(screen.queryByRole("treegrid")).toBeNull();
  });
});

describe("a merged cell", () => {
  const span = cellSpan<Person>(({ row, column }) =>
    row.id === "a" && column.key === "name"
      ? { colSpan: 2, rowSpan: 2 }
      : undefined
  );

  it("covers the cells beside and below it, which are not drawn", () => {
    mount({ features: [span] });
    const merged = cellOf("Ada");
    expect(merged).toHaveAttribute("colspan", "2");
    expect(merged).toHaveAttribute("rowspan", "2");
    expect(merged).toHaveAttribute("data-cell-span", "2x2");
    expect(screen.queryByText("30")).toBeNull();
    expect(screen.queryByText("Bob")).toBeNull();
    expect(cellOf("Cy")).not.toHaveAttribute("data-cell-span");
    expect(cellOf("20")).toBeInTheDocument();
  });
});

describe("a row under the pointer", () => {
  it("lets the host fetch what it opens ahead of time", () => {
    const prefetch = vi.fn();
    mount({ prefetch });
    fireEvent.mouseEnter(rowOf("Bob"));
    expect(prefetch).toHaveBeenCalledExactlyOnceWith(ROWS[1]);
  });
});

describe("the controls beside the columns", () => {
  const controls = [
    selection(),
    rowDetail<Person>((row: Person) => row.name),
    rowReorder<Person>(vi.fn()),
    rowActions<Person>([{ key: "x", label: "Open", onClick: vi.fn() }]),
    columnLayout(),
  ];
  const START = ["expand", "reorder", "selection"];
  const pins = (cells: readonly string[]) =>
    cells.map((name) => part(name).dataset.pinned);

  it("stay with the columns pinned at their side, in the header and the rows", () => {
    mount({
      features: controls,
      defaultColumnLayout: { pinned: { name: "start", age: "end" } },
    });
    for (const kind of ["header", "cell"]) {
      expect(pins(START.map((name) => `${name}-${kind}`))).toEqual([
        "start",
        "start",
        "start",
      ]);
      expect(part(`actions-${kind}`).dataset.pinned).toBe("end");
    }
  });

  it("pin on their own, and not at all in a table without a pin", () => {
    const { unmount } = mount({
      features: controls,
      defaultColumnLayout: {
        pinned: { [REORDER_COLUMN_KEY]: "start", [ACTIONS_COLUMN_KEY]: "end" },
      },
    });
    for (const kind of ["header", "cell"]) {
      expect(part(`reorder-${kind}`).dataset.pinned).toBe("start");
      expect(part(`actions-${kind}`).dataset.pinned).toBe("end");
      expect(part(`selection-${kind}`).dataset.pinned).toBeUndefined();
    }
    unmount();
    mount({ features: controls });
    expect(pins([...START, "actions"].map((name) => `${name}-cell`))).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe("a server", () => {
  it("draws the groups with their rows", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(
      <NativeTable
        rows={ROWS}
        columns={COLUMNS}
        features={[grouping<Person>("team", {})]}
      />
    );
    expect(
      page.querySelector('[data-adapttable-part="group-row"]')
    ).toHaveTextContent("core");
    expect(page.querySelectorAll("tbody [data-row-id]")).toHaveLength(
      ROWS.length
    );
  });
});

describe("the host's own rows", () => {
  it("draws its totals first and last, in bold, with nothing to select", () => {
    mount({
      features: [
        selection(),
        pinnedSummaryRows<Person>({
          top: [person("t", "Everyone", 90)],
          bottom: [person("u", "Average", 30)],
        }),
      ],
    });
    const rows = document.querySelectorAll("tbody tr");
    expect(rows[0]).toBe(rowOf("Everyone"));
    expect(rows[rows.length - 1]).toBe(rowOf("Average"));
    expect(cellOf("Everyone").style.fontWeight).toBe("600");
    expect(cellOf("Ada").style.fontWeight).toBe("");
    expect(
      screen.getAllByRole("checkbox", { name: labels.selectRow })
    ).toHaveLength(ROWS.length);
  });

  it("places a rule and a note among the rows, across every column", () => {
    mount({
      features: [
        extraRows([
          { key: "rule", kind: "separator", beforeRowId: "b" },
          { key: "note", kind: "fullWidth", render: () => "Office closed" },
        ]),
      ],
    });
    const rule = screen.getByRole("separator", { name: labels.rowSeparator });
    expect(rule).toHaveAttribute("colspan", "2");
    expect(rule.closest("tr")!.nextElementSibling).toBe(rowOf("Bob"));
    expect(cellOf("Office closed")).toHaveAttribute("colspan", "2");
  });
});

describe("the column totals", () => {
  it("stand under their columns, beside the controls the rows have", () => {
    mount({
      columns: [
        NAME,
        { ...AGE, renderFooter: ({ value }) => <b>{value} years</b> },
      ],
      summaryRow: (rows) => ({
        age: rows.reduce((sum, row) => sum + row.age, 0),
      }),
      features: [
        selection(),
        rowDetail<Person>((row) => row.name),
        rowReorder<Person>(vi.fn()),
        rowActions<Person>([{ key: "x", label: "Open", onClick: vi.fn() }]),
      ],
    });
    const totals = part("summary-row");
    expect(totals.children).toHaveLength(part("header-row").children.length);
    const at = [...totals.children].indexOf(cellOf("90 years"));
    expect(part("header-row").children[at]).toHaveTextContent("Age");
  });
});

describe("the column headers", () => {
  const GROUPED: NativeTableProps["columnTree"] = [
    NAME,
    {
      header: "About",
      children: [
        AGE,
        { key: "team", header: "Team", accessor: (row) => row.team },
      ],
    },
  ];

  it("spans a group's title over its columns", () => {
    mount({ columnTree: GROUPED, features: [columnGroups()] });
    const group = within(part("header-group-row")).getByRole("columnheader", {
      name: "About",
    });
    expect(group).toHaveAttribute("colspan", "2");
    expect(within(group).queryByRole("button")).toBeNull();
    // A column outside every group reaches down beside it.
    expect(header("Name")).toHaveAttribute("rowspan", "2");
  });

  it("folds a group's columns away and brings them back", () => {
    mount({ columnTree: GROUPED, features: [collapsibleColumnGroups()] });
    expect(header("Team")).toBeInTheDocument();
    fireEvent.click(part("column-group-toggle"));
    expect(header("Team")).toBeNull();
    expect(header("Age")).toBeNull();
    fireEvent.click(part("column-group-toggle"));
    expect(header("Team")).toBeInTheDocument();
  });

  it("renames a column from its header, and tells the host", () => {
    const onRename = vi.fn();
    mount({
      columns: [{ ...NAME, renameable: true }, AGE],
      features: [columnMenu({ onRename })],
    });
    fireEvent.click(
      screen.getByRole("button", { name: `${labels.renameColumn}: Name` })
    );
    fireEvent.change(part("header-rename-input"), {
      target: { value: "Person" },
    });
    fireEvent.click(part("header-rename-save"));
    expect(onRename).toHaveBeenCalledWith("name", "Person");
    expect(header("Person")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: `${labels.renameColumn}: Age` })
    ).toBeNull();
  });

  it("holds the host's own controls beside the caption", () => {
    const onClick = vi.fn();
    mount({
      columns: [
        {
          ...NAME,
          headerActions: (
            <button type="button" onClick={onClick}>
              Help
            </button>
          ),
        },
      ],
    });
    const help = within(header("Name")!).getByRole("button", { name: "Help" });
    fireEvent.click(help);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("shares the table's width among the columns still shown", () => {
    const columns = [
      { ...NAME, flex: 3 },
      { ...AGE, flex: 1 },
    ];
    const { unmount } = mount({ columns, features: [fitColumns()] });
    expect(cellOf("Ada").style.width).toBe("75%");
    expect(header("Age")!.style.width).toBe("25%");
    unmount();
    mount({
      columns,
      features: [fitColumns()],
      defaultColumnLayout: { hidden: ["age"] },
    });
    expect(cellOf("Ada").style.width).toBe("100%");
    expect(header("Name")!.style.width).toBe("100%");
  });

  it("keeps a pinned column's width, and widens it from the keyboard", () => {
    mount({
      defaultColumnLayout: {
        hidden: [],
        order: [],
        pinned: { name: "start" },
        widths: { name: 140 },
      },
      features: [resizableColumns(), selection()],
    });
    expect(cellOf("Ada").style.width).toBe("140px");
    expect(cellOf("Ada")).toHaveAttribute("data-pinned", "start");
    expect(cellOf("30")).not.toHaveAttribute("data-pinned");

    const handle = part("resize-handle");
    vi.spyOn(handle.closest("th")!, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: 140 })
    );
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(Number.parseInt(cellOf("Ada").style.width, 10)).toBeGreaterThan(140);
    vi.restoreAllMocks();
  });
});

describe("a column selected from its header", () => {
  it("marks its cells and puts the fill handle in the last of them", () => {
    mount({
      features: [
        cellNavigation({ onFill: vi.fn() }),
        columnSelectionCheckbox(),
      ],
    });
    expect(screen.queryByTestId("fill-handle")).toBeNull();
    const box = part("column-select").querySelector("input")!;
    fireEvent.click(box);
    const marked = document.querySelectorAll("[data-cell-selected]");
    expect([...marked].map((cell) => cell.textContent)).toEqual([
      "Ada",
      "Bob",
      "Cy",
    ]);
    expect(screen.getByTestId("fill-handle").closest("tr")).toBe(rowOf("Cy"));
  });
});

describe("moving a row", () => {
  it("lifts it with Space, moves it with an arrow and puts it down", () => {
    const onRowReorder = vi.fn();
    mount({ features: [rowReorder<Person>(onRowReorder)] });
    expect(
      screen.getByRole("columnheader", { name: labels.reorderRow })
    ).toBeInTheDocument();
    const grip = within(rowOf("Ada")).getByRole("button", {
      name: labels.reorderRow,
    });
    fireEvent.keyDown(grip, { key: " " });
    expect(grip).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyDown(grip, { key: "ArrowDown" });
    fireEvent.keyDown(grip, { key: " " });
    expect(onRowReorder.mock.calls[0]?.slice(0, 3)).toEqual([0, 1, ROWS[0]]);
  });
});

describe("editing a whole row", () => {
  const edit = (onRowEdit = vi.fn()) => {
    mount({
      columns: [{ ...NAME, editable: true }, AGE],
      features: [rowEditing<Person>(onRowEdit)],
    });
    fireEvent.click(part("row-edit-begin"));
    const field = screen.getByRole("textbox");
    fireEvent.change(field, { target: { value: "Augusta" } });
    return onRowEdit;
  };

  it("saves its fields together from the actions cell", async () => {
    const onRowEdit = edit();
    expect(part("row-edit-save").closest("td")).toHaveAttribute(
      "data-adapttable-part",
      "actions-cell"
    );
    fireEvent.click(part("row-edit-save"));
    expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ROWS[0], {
      name: "Augusta",
    });
    await waitFor(() => {
      expect(screen.queryByRole("textbox")).toBeNull();
    });
  });

  it("is off while the host says so, with the feature in place", () => {
    mount({
      columns: [{ ...NAME, editable: true }, AGE],
      features: [rowEditing<Person>(vi.fn())],
      rowEditing: false,
    });
    expect(parts("row-edit-begin")).toHaveLength(0);
    expect(screen.getByText("Ada")).toBeInTheDocument();
  });

  it("saves nothing when the reader cancels", () => {
    const onRowEdit = edit();
    fireEvent.click(part("row-edit-cancel"));
    expect(onRowEdit).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("Ada")).toBeInTheDocument();
  });
});

describe("a header filter while the rows are fetched", () => {
  const FEATURES = [
    chipFilters([{ key: "name", type: "text", label: "Name" }]),
    headerFilters(),
    selection(),
    rowDetail<Person>((row: Person) => row.name),
    rowActions<Person>([{ key: "x", label: "Open", onClick: vi.fn() }]),
  ];
  const table = (rows: Person[], isLoading = false) => (
    <NativeTable
      rows={rows}
      columns={COLUMNS}
      features={FEATURES}
      isLoading={isLoading}
      skeletonRows={2}
      summaryRow={() => ({ age: "sum" })}
    />
  );
  const field = () => screen.getByRole("textbox", { name: "Filter name" });

  it("keeps the header and its field, with placeholder rows in the columns", () => {
    const { rerender } = render(table(ROWS));
    const input = field();
    act(() => input.focus());
    fireEvent.change(input, { target: { value: "ad" } });

    rerender(table([], true));
    expect(field()).toBe(input);
    expect(input).toHaveFocus();
    const rows = parts("loading-row");
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.children).toHaveLength(part("header-row").children.length);
      expect(within(row).getAllByTestId("loading-line")).toHaveLength(3);
    }
    expect(part("loading")).toHaveTextContent(labels.loading);
    // The totals describe rows, and there are none.
    expect(parts("summary-row")).toHaveLength(0);

    rerender(table([ROWS[0]!]));
    expect(parts("loading-row")).toHaveLength(0);
    expect(names()).toEqual(["Ada"]);
    expect(field()).toBe(input);
  });

  it("keeps the header over the empty view when nothing matches", () => {
    const { rerender } = render(table(ROWS));
    fireEvent.change(field(), { target: { value: "zzz" } });
    rerender(table([]));
    expect(screen.getByText(labels.noData)).toBeInTheDocument();
    expect(field()).toHaveValue("zzz");
    expect(parts("loading-row")).toHaveLength(0);
  });
});

describe("many columns in a box narrower than they are", () => {
  it("draws the ones in view, with the same space for the rest in every row", () => {
    mount({
      columns: Array.from({ length: 40 }, (_, index) => ({
        key: `c${String(index)}`,
        header: `C${String(index)}`,
        accessor: (row: Person) => row.name,
      })),
      maxHeight: 300,
      virtualizeColumns: true,
      features: [virtualize(false)],
    });
    const box = part("scroll-box");
    Object.defineProperty(box, "clientWidth", { value: 480 });
    box.scrollLeft = 2000;
    fireEvent.scroll(box);
    const drawn = parts("header-cell").length;
    expect(drawn).toBeGreaterThan(0);
    expect(drawn).toBeLessThan(40);
    for (const side of ["start", "end"]) {
      // One in the header and one in each row, all as wide.
      const spacers = parts(`column-spacer-${side}`);
      expect(spacers).toHaveLength(1 + ROWS.length);
      expect(new Set(spacers.map((cell) => cell.style.width)).size).toBe(1);
    }
    const row = document.querySelector("tbody [data-row-id]")!;
    expect(row.querySelectorAll('[data-adapttable-part="cell"]')).toHaveLength(
      drawn
    );
  });
});

describe("a long list in a kit that draws a window", () => {
  it("draws the first rows and holds the space of the rest", () => {
    const many = Array.from({ length: 500 }, (_, index) =>
      person(String(index), `Person ${String(index)}`, index)
    );
    mount({ rows: many, endless: many.length, toolbarKit: "windowed" });
    const drawn = document.querySelectorAll("tbody [data-row-id]");
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn.length).toBeLessThan(many.length);
    const below = parts("virtual-spacer").at(-1)!;
    expect(
      Number.parseInt(below.querySelector("td")!.style.height, 10)
    ).toBeGreaterThan(0);
  });
});
