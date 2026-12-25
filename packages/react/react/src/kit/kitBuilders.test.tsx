/**
 * The controls the binding builds from a kit's pieces, in a whole table: the
 * toolbar and its extras, the selection's actions, a row's actions, the cell
 * editors and the group rows. Each test does what a reader does.
 */
import type { BulkAction, ConfirmHandler, RowAction } from "@adapttable/core";
import { defaultLabels as labels } from "@adapttable/core/binding";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { extraRows, pinnedSummaryRows } from "../features/factories";
import type { GroupingExtras } from "../features/grouping";
import { rowActions } from "../features/row-actions";
import { virtualize } from "../features/virtualize";
import { aggregate } from "../index";
import {
  bulkActions,
  cellNavigation,
  chipFilters,
  columnMenu,
  commandPalette,
  contextMenu,
  densityChooser,
  editHistory,
  editing,
  editingWithMessage,
  exportCsv,
  filters,
  findInTable,
  fullscreen,
  groupedUndoRedoButtons,
  grouping,
  NativeTable,
  type NativeTableProps,
  type Person,
  print,
  rowDetail,
  rowEditing,
  rowReorder,
  savedViews,
  tree,
  undoRedoButtons,
} from "./nativeKit.test-utils";

const ROWS: Person[] = [
  {
    id: "a",
    name: "Ada",
    team: "core",
    age: 30,
    active: true,
    tags: ["lead"],
  },
  { id: "b", name: "Bob", team: "core", age: 40, active: false, tags: [] },
  { id: "c", name: "Cy", team: "web", age: 20, active: true, tags: [] },
];

const NAME: ColumnDef<Person> = {
  key: "name",
  header: "Name",
  sortable: true,
  accessor: (row) => row.name,
};
const COLUMNS: ColumnDef<Person>[] = [
  NAME,
  {
    key: "age",
    header: "Age",
    sortable: true,
    accessor: (row) => row.age,
  },
];

const EDITABLE: ColumnDef<Person>[] = [{ ...NAME, editable: true }];

const mount = (props: Partial<NativeTableProps> = {}) =>
  render(<NativeTable rows={ROWS} columns={COLUMNS} {...props} />);

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
const parts = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-adapttable-part="${name}"]`),
];
const button = (name: string) => screen.getByRole("button", { name });
/** The people shown, from top to bottom. */
const people = () =>
  [...document.querySelectorAll("[data-row-id]")].flatMap(
    (row) => ROWS.find((person) => row.textContent?.includes(person.name)) ?? []
  );
const names = () => people().map((person) => person.name);

describe("the toolbar", () => {
  it("puts the host's own controls at its two ends, around the built-in ones", () => {
    const onAddRow = vi.fn();
    mount({
      toolbar: <em>Mine</em>,
      toolbarSlots: { start: <b>First</b>, end: <b>Last</b> },
      features: [rowActions<Person>([], { onAddRow })],
    });
    const toolbar = screen.getByRole("toolbar");
    expect(toolbar.textContent).toBe(`FirstMine${labels.addRow}Last`);
    fireEvent.click(button(labels.addRow));
    expect(onAddRow).toHaveBeenCalledOnce();
  });

  it("searches under the host's own words, and not at all when search is off", async () => {
    const { unmount } = mount({ searchPlaceholder: "Find a person" });
    fireEvent.change(screen.getByPlaceholderText("Find a person"), {
      target: { value: "Bob" },
    });
    await waitFor(() => {
      expect(names()).toEqual(["Bob"]);
    });
    unmount();
    mount({ searchable: false });
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("sorts a phone's cards, turns the order around and stops sorting", async () => {
    mount({ forceMobile: true });
    const sort = screen.getByRole("combobox", { name: labels.sortBy });
    expect(part("sort-direction")).toBeDisabled();

    fireEvent.change(sort, { target: { value: "age" } });
    await waitFor(() => {
      expect(names()).toEqual(["Cy", "Ada", "Bob"]);
    });
    fireEvent.click(button(labels.sortDescending));
    await waitFor(() => {
      expect(names()).toEqual(["Bob", "Ada", "Cy"]);
    });
    fireEvent.click(button(labels.sortAscending));
    await waitFor(() => {
      expect(names()).toEqual(["Cy", "Ada", "Bob"]);
    });

    fireEvent.change(sort, { target: { value: "" } });
    await waitFor(() => {
      expect(names()).toEqual(["Ada", "Bob", "Cy"]);
    });
    expect(part("sort-direction")).toBeDisabled();
  });

  it.each(["anchor", "wrap"] as const)(
    "opens the filters from their button (%s) and says whether they are open",
    (toolbarKit) => {
      mount({ toolbarKit, features: [filters(<p>My own fields</p>)] });
      const trigger = button(labels.filters);
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("My own fields")).toBeNull();

      fireEvent.pointerDown(trigger);
      fireEvent.click(trigger);
      expect(
        screen.getByRole("dialog", { name: labels.filters })
      ).toHaveTextContent("My own fields");
      expect(trigger).toHaveAttribute("aria-expanded", "true");

      fireEvent.click(button("Done"));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    }
  );

  it("chooses the page size for a kit that offers it there", async () => {
    mount({ toolbarKit: "paged", url: "limit=1" });
    expect(names()).toEqual(["Ada"]);
    const size = screen.getByRole("combobox", { name: labels.rowsPerPage });
    expect(size).toHaveValue("1");
    fireEvent.change(size, { target: { value: "10" } });
    await waitFor(() => {
      expect(names()).toEqual(["Ada", "Bob", "Cy"]);
    });
  });
});

describe("the toolbar's extras", () => {
  it("switches the rows between comfortable and compact", () => {
    const onDensityChange = vi.fn();
    mount({ features: [densityChooser()], onDensityChange });
    fireEvent.click(button(`${labels.density}: ${labels.densityComfortable}`));
    expect(onDensityChange).toHaveBeenCalledWith("compact");
    fireEvent.click(button(`${labels.density}: ${labels.densityCompact}`));
    expect(onDensityChange).toHaveBeenLastCalledWith("comfortable");
  });

  it("prints from its button, drawn only when the host asks for one", () => {
    const onPrint = vi.fn();
    const { unmount } = mount({ features: [print(onPrint)] });
    expect(part("print-button")).toBeNull();
    unmount();
    mount({ features: [print(onPrint, { button: true })] });
    fireEvent.click(button(labels.print));
    expect(onPrint).toHaveBeenCalledOnce();
  });

  it("fills the screen where the browser allows it", () => {
    const allowed = (value: boolean) => {
      Object.defineProperty(document, "fullscreenEnabled", {
        value,
        configurable: true,
      });
    };
    const request = vi.fn(() => Promise.resolve());
    HTMLElement.prototype.requestFullscreen = request;
    try {
      allowed(false);
      const { unmount } = mount({ features: [fullscreen()] });
      expect(part("fullscreen-toggle")).toBeNull();
      unmount();

      allowed(true);
      mount({ features: [fullscreen()] });
      fireEvent.click(button(labels.enterFullscreen));
      expect(request).toHaveBeenCalledOnce();
    } finally {
      Reflect.deleteProperty(document, "fullscreenEnabled");
      Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
    }
  });

  it("says why an export failed and lets the reader ask again", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const onExportAll = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("The queue is full"))
      .mockResolvedValueOnce();
    mount({ features: [exportCsv({ scope: "all", onExportAll })] });
    const start = part("export-csv-button")!;
    expect(start).toHaveTextContent(labels.exportCsv);

    fireEvent.click(start);
    await waitFor(() => {
      expect(screen.getByTestId("export-progress")).toHaveTextContent("failed");
    });
    expect(start).not.toHaveAttribute("aria-busy", "true");
    fireEvent.click(start);
    await waitFor(() => {
      expect(screen.getByTestId("export-progress")).toHaveTextContent("done");
    });
    expect(onExportAll).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["side by side", undoRedoButtons],
    ["in the kit's group", groupedUndoRedoButtons],
  ])("takes an edit back and does it again, %s", async (_name, buttons) => {
    /** A host that keeps what the table asks for. */
    function Host() {
      const [rows, setRows] = useState(ROWS);
      return (
        <NativeTable
          rows={rows}
          columns={EDITABLE}
          features={[
            editing<Person>((row, key, value) => {
              setRows((all) =>
                all.map((each) =>
                  each.id === row.id ? { ...each, [key]: value } : each
                )
              );
            }),
            editHistory(),
            buttons(),
          ]}
        />
      );
    }
    render(<Host />);
    expect(part("undo-button")).toBeDisabled();
    expect(part("redo-button")).toBeDisabled();

    fireEvent.keyDown(button("Ada"), { key: "Enter" });
    const field = await screen.findByRole("textbox", { name: labels.editCell });
    fireEvent.change(field, { target: { value: "Augusta" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(
      await screen.findByRole("button", { name: "Augusta" })
    ).toBeVisible();

    await waitFor(() => {
      expect(part("undo-button")).toBeEnabled();
    });
    fireEvent.click(part("undo-button")!);
    expect(await screen.findByRole("button", { name: "Ada" })).toBeVisible();

    await waitFor(() => {
      expect(part("redo-button")).toBeEnabled();
    });
    fireEvent.click(part("redo-button")!);
    expect(
      await screen.findByRole("button", { name: "Augusta" })
    ).toBeVisible();
  });
});

describe("the toolbar's menus", () => {
  it("opens the command palette from its button and runs a command", async () => {
    mount({
      url: "f_name=ada",
      features: [
        chipFilters([{ key: "name", type: "text", label: "Name" }]),
        commandPalette({ button: true }),
      ],
    });
    const opener = button(labels.commandPalette);
    expect(opener).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(opener);
    expect(opener).toHaveAttribute("aria-expanded", "true");
    expect(part("chips")?.children).toHaveLength(2);
    fireEvent.click(screen.getByRole("option", { name: labels.clearAll }));
    expect(opener).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(part("chips")).toBeEmptyDOMElement();
    });
  });

  it("opens find from its button and marks the match", () => {
    mount({ features: [findInTable()] });
    const opener = button(labels.findInTable);
    expect(opener).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(opener);
    expect(opener).toHaveAttribute("aria-expanded", "true");
    const field = screen.getByRole("searchbox", { name: labels.findInTable });
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: "bo" } });
    const marked = document.querySelectorAll("[data-cell-match]");
    expect(marked).toHaveLength(1);
    expect(marked[0]).toHaveTextContent("Bob");
  });

  it("opens find on Ctrl+F once the table was pressed, and not before", () => {
    mount({ features: [findInTable()] });
    fireEvent.keyDown(document.body, { key: "f", ctrlKey: true });
    expect(part("find-bar")).toBeNull();
    fireEvent.pointerDown(screen.getByText("Bob"));
    fireEvent.keyDown(document.body, { key: "f", ctrlKey: true });
    expect(part("find-bar")).not.toBeNull();
  });

  it("saves the table's search as a view and brings it back", async () => {
    const kept = new Map<string, string>();
    mount({
      features: [
        savedViews({
          storageKey: "views",
          storage: {
            getItem: (key) => kept.get(key) ?? null,
            setItem: (key, value) => {
              kept.set(key, value);
            },
            removeItem: (key) => {
              kept.delete(key);
            },
          },
        }),
      ],
    });
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "Bob" } });
    await waitFor(() => {
      expect(names()).toEqual(["Bob"]);
    });
    fireEvent.click(button(labels.savedViews));
    fireEvent.change(screen.getByLabelText(labels.viewName), {
      target: { value: "Mine" },
    });
    fireEvent.click(button(labels.saveView));

    fireEvent.change(search, { target: { value: "" } });
    await waitFor(() => {
      expect(names()).toEqual(["Ada", "Bob", "Cy"]);
    });
    fireEvent.click(button("Mine"));
    await waitFor(() => {
      expect(names()).toEqual(["Bob"]);
    });
    expect(search).toHaveValue("Bob");
  });

  it("sorts by a column from the Columns menu, and opens its filter", async () => {
    mount({
      columns: COLUMNS.map((column) => ({
        ...column,
        filter: { type: "number" as const },
      })),
      features: [columnMenu(), filters(<p>Only active</p>)],
    });
    fireEvent.click(button(labels.columns));
    const actions = `${labels.columnActions}: Age`;
    fireEvent.click(button(actions));
    fireEvent.click(button(labels.sortAscending));
    await waitFor(() => {
      expect(names()).toEqual(["Cy", "Ada", "Bob"]);
    });
    expect(screen.queryByText("Only active")).toBeNull();
    fireEvent.click(button(actions));
    fireEvent.click(button(labels.filterColumn));
    expect(screen.getByText("Only active")).toBeInTheDocument();
  });
});

describe("the chips of the active filters", () => {
  const DEFS = [
    { key: "name", type: "text", label: "Name" },
    { key: "team", type: "text", label: "Team" },
  ] as const;
  const chips = () => screen.queryAllByRole("button", { name: /^Remove/ });

  it("keep the focus among them when one is removed", async () => {
    mount({ url: "f_name=ada&f_team=core", features: [chipFilters(DEFS)] });
    expect(chips()).toHaveLength(2);
    act(() => chips()[0]!.focus());
    fireEvent.click(chips()[0]!);
    await waitFor(() => {
      expect(chips()).toHaveLength(1);
    });
    await waitFor(() => {
      expect(chips()[0]).toHaveFocus();
    });
  });

  it("clear together, and the focus stays in the table", async () => {
    mount({ url: "f_name=ada&f_team=core", features: [chipFilters(DEFS)] });
    const clear = button("Clear chips");
    act(() => clear.focus());
    fireEvent.click(clear);
    await waitFor(() => {
      expect(chips()).toHaveLength(0);
    });
    await waitFor(() => {
      expect(part("root")).toContainElement(
        document.activeElement as HTMLElement
      );
    });
  });
});

describe("the menu a right-click opens", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  const header = (name: string) =>
    screen.getByRole("columnheader", { name: new RegExp(name) });
  const choose = (over: HTMLElement, name: string) => {
    fireEvent.contextMenu(over, { clientX: 5, clientY: 5 });
    fireEvent.click(screen.getByRole("menuitem", { name }));
  };

  it("sorts, pins and hides the column it was opened over", async () => {
    mount({ features: [contextMenu<Person>()] });
    choose(header("Age"), labels.sortDescending);
    await waitFor(() => {
      expect(names()).toEqual(["Bob", "Ada", "Cy"]);
    });
    choose(header("Name"), labels.pinStart);
    expect(header("Name")).toHaveAttribute("data-pinned", "start");
    choose(header("Name"), labels.unpin);
    expect(header("Name")).not.toHaveAttribute("data-pinned");
    choose(header("Name"), labels.hideColumn);
    expect(screen.queryByRole("columnheader", { name: /Name/ })).toBeNull();
    expect(header("Age")).toBeInTheDocument();
  });

  it("cuts the cell it was opened over, for the host to clear", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const onCut = vi.fn();
    mount({ features: [cellNavigation({ onCut }), contextMenu<Person>()] });
    choose(screen.getByText("Bob"), labels.cutCells);
    await waitFor(() => {
      expect(onCut).toHaveBeenCalledOnce();
    });
    expect(writeText).toHaveBeenCalledWith("Bob");
  });
});

describe("a phone's cards", () => {
  const phone = (props: Partial<NativeTableProps>) =>
    mount({ forceMobile: true, ...props });

  it("open a detail inside the card", () => {
    phone({ features: [rowDetail<Person>((row) => <p>About {row.name}</p>)] });
    fireEvent.click(
      screen.getAllByRole("button", { name: labels.expandRow })[1]!
    );
    expect(screen.getByText("About Bob").closest("[data-row-id]")).toBe(
      screen.getByText("Bob").closest("[data-row-id]")
    );
    fireEvent.click(button(labels.collapseRow));
    expect(screen.queryByText("About Bob")).toBeNull();
  });

  it("open a branch of a tree", () => {
    phone({
      features: [
        tree<Person>({ getParentId: (row) => (row.id === "b" ? "a" : null) }),
      ],
    });
    expect(names()).toEqual(["Ada", "Cy"]);
    fireEvent.click(part("tree-toggle")!);
    expect(names()).toEqual(["Ada", "Bob", "Cy"]);
  });

  it("move up and down, but not past the ends", () => {
    const onRowReorder = vi.fn();
    phone({ features: [rowReorder<Person>(onRowReorder)] });
    const up = screen.getAllByRole("button", { name: labels.moveRowUp });
    const down = screen.getAllByRole("button", { name: labels.moveRowDown });
    expect(up[0]).toBeDisabled();
    expect(down[2]).toBeDisabled();
    fireEvent.click(down[0]!);
    expect(onRowReorder.mock.calls[0]?.slice(0, 3)).toEqual([0, 1, ROWS[0]]);
  });

  it("edit a whole row in the card", () => {
    const onRowEdit = vi.fn();
    phone({ columns: EDITABLE, features: [rowEditing<Person>(onRowEdit)] });
    fireEvent.click(part("row-edit-begin")!);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Augusta" },
    });
    fireEvent.click(part("row-edit-save")!);
    expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ROWS[0], {
      name: "Augusta",
    });
  });

  it("bring a match far down a windowed list into view, notes and all", () => {
    const CARD = 40;
    // What a browser would have laid out, which jsdom does not.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.matches("li") ? CARD : 400;
      }
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(320);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1e6);
    Element.prototype.scrollTo = function (this: Element, options) {
      if (typeof options === "object") this.scrollTop = options.top ?? 0;
    };
    try {
      const many = Array.from({ length: 200 }, (_, index) => ({
        ...ROWS[0]!,
        id: String(index),
        name: `Person ${String(index)}`,
      }));
      phone({
        rows: many,
        endless: many.length,
        maxHeight: 400,
        estimateCardSize: CARD,
        features: [
          virtualize(),
          findInTable(),
          extraRows([
            {
              key: "note",
              kind: "fullWidth",
              beforeRowId: "1",
              render: () => "On leave",
            },
          ]),
        ],
      });
      const cards = part("cards")!;
      const at = (text: string) => cards.textContent!.indexOf(text);
      expect(at("Person 0")).toBeGreaterThan(-1);
      expect(at("On leave")).toBeGreaterThan(at("Person 0"));
      expect(at("Person 1")).toBeGreaterThan(at("On leave"));
      expect(screen.queryByText("Person 150")).toBeNull();

      fireEvent.click(button(labels.findInTable));
      fireEvent.change(part("find-input")!, {
        target: { value: "Person 150" },
      });
      fireEvent.scroll(cards.parentElement!);
      expect(screen.getByText("Person 150")).toBeInTheDocument();
      expect(screen.queryByText("Person 0")).toBeNull();
    } finally {
      vi.restoreAllMocks();
      Reflect.deleteProperty(Element.prototype, "scrollTo");
    }
  });

  it("end with the totals the columns have, each under its name", () => {
    phone({
      summaryRow: (rows) => ({
        age: rows.reduce((sum, row) => sum + row.age, 0),
      }),
    });
    expect(screen.getByTestId("totals")).toHaveTextContent(/^Age90$/);
  });
});

describe("the actions on selected rows", () => {
  const select = (index: number) => {
    fireEvent.click(
      screen.getAllByRole("checkbox", { name: labels.selectRow })[index]!
    );
  };
  const bar = (...actions: BulkAction[]) =>
    mount({ url: "limit=2", features: [bulkActions(actions)] });

  it("shows no bar until a row is selected, and none once it is cleared", () => {
    bar({ key: "archive", label: "Archive", icon: "▣", onClick: vi.fn() });
    expect(part("bulk-bar")).toBeNull();
    select(0);
    expect(part("bulk-bar")).toHaveTextContent(labels.selectedCount(1));
    expect(part("bulk-button")).toHaveTextContent("▣Archive");
    fireEvent.click(button(labels.clearAll));
    expect(part("bulk-bar")).toBeNull();
  });

  it("keeps the rows selected when an action fails, and says what failed", async () => {
    let refuse!: (reason: Error) => void;
    const archive = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          refuse = reject;
        })
    );
    bar(
      { key: "archive", label: "Archive", onClick: archive },
      { key: "remove", label: "Remove", color: "danger", onClick: vi.fn() }
    );
    select(1);
    fireEvent.click(button("Archive"));
    expect(archive.mock.calls[0]).toEqual([["b"], expect.anything()]);
    expect(button("Archive")).toHaveAttribute("aria-busy", "true");
    expect(button("Remove")).toBeDisabled();
    expect(button(labels.clearAll)).toBeDisabled();

    await act(async () => {
      refuse(new Error("No rights"));
      await Promise.resolve();
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      `${labels.errorTitle}: No rights`
    );
    expect(part("bulk-bar")).toHaveTextContent(labels.selectedCount(1));
    expect(button("Archive")).toBeEnabled();
  });

  it("gives the host's reason for an action these rows cannot take", () => {
    const onClick = vi.fn();
    bar({
      key: "merge",
      label: "Merge",
      onClick,
      disabledReason: (ids) => (ids.length < 2 ? "Pick two rows" : undefined),
    });
    select(0);
    expect(button("Merge")).toBeDisabled();
    expect(button("Merge")).toHaveAttribute("title", "Pick two rows");
    select(1);
    expect(button("Merge")).toBeEnabled();
  });

  it("offers every matching row once the page is selected, and takes it back", async () => {
    const onClick = vi.fn();
    bar({ key: "archive", label: "Archive", onClick });
    fireEvent.click(screen.getByRole("checkbox", { name: labels.selectAll }));
    expect(part("select-all-banner")).toHaveTextContent(labels.pageSelected(2));
    fireEvent.click(button(labels.selectAllMatching(3)));
    fireEvent.click(button("Archive"));
    await waitFor(() => {
      expect(onClick).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ allMatching: true, total: 3 })
      );
    });
  });
});

describe("a row's actions", () => {
  const firstRow = () => document.querySelector<HTMLElement>("[data-row-id]")!;
  const inFirst = (name: string) =>
    [...firstRow().querySelectorAll("button")].find(
      (entry) => entry.getAttribute("aria-label") === name
    )!;

  it("runs in the row without opening it, and asks first when told to", () => {
    const onRowClick = vi.fn();
    const open = vi.fn();
    const remove = vi.fn();
    const confirm = vi.fn<ConfirmHandler>();
    const actions: RowAction<Person>[] = [
      { key: "open", label: "Open", onClick: open },
      {
        key: "delete",
        label: "Delete",
        color: "danger",
        onClick: remove,
        confirm: {
          title: "Delete?",
          message: (row) => `${row.name} goes`,
          confirmLabel: "Yes",
        },
      },
    ];
    mount({ onRowClick, confirm, features: [rowActions<Person>(actions)] });

    fireEvent.click(inFirst("Open"));
    expect(open).toHaveBeenCalledExactlyOnceWith(ROWS[0]);
    expect(inFirst("Delete")).toHaveTextContent("🗑");
    fireEvent.click(inFirst("Delete"));
    expect(remove).not.toHaveBeenCalled();
    const [request] = confirm.mock.calls[0]!;
    expect(request.message).toBe("Ada goes");
    act(() => {
      request.onConfirm();
    });
    expect(remove).toHaveBeenCalledExactlyOnceWith(ROWS[0]);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it.each(["buttons", "menu"] as const)(
    "never runs an action this row cannot take (%s), and says why",
    (rowActionsLayout) => {
      const onClick = vi.fn();
      mount({
        rowActionsLayout,
        features: [
          rowActions<Person>([
            {
              key: "archive",
              label: "Archive",
              onClick,
              disabledReason: (row) =>
                row.id === "a" ? "Ada is the owner" : undefined,
            },
            {
              key: "hidden",
              label: "Hidden",
              onClick,
              isHidden: () => true,
            },
          ]),
        ],
      });
      const entries = [
        ...document.querySelectorAll<HTMLElement>("[data-row-id] button"),
      ];
      expect(entries).toHaveLength(3);
      expect(screen.getAllByTitle("Ada is the owner")).toHaveLength(1);
      fireEvent.click(entries[0]!);
      expect(onClick).not.toHaveBeenCalled();
      fireEvent.click(entries[1]!);
      expect(onClick).toHaveBeenCalledExactlyOnceWith(ROWS[1]);
    }
  );

  it("draws the host's own actions in place of the kit's, on a card too", () => {
    mount({
      forceMobile: true,
      renderRowActions: ({ row }) => <a href={`#${row.id}`}>Edit {row.name}</a>,
      features: [
        rowActions<Person>([{ key: "x", label: "X", onClick: vi.fn() }]),
      ],
    });
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.queryByTestId("strip")).toBeNull();
  });
});

describe("the cell editors", () => {
  const open = (column: ColumnDef<Person>, shown: string) => {
    const onCellEdit = vi.fn();
    const view = mount({
      columns: [{ ...column, editable: true }],
      features: [editing<Person>(onCellEdit)],
    });
    const cell = parts("edit-cell-activate")[0]!;
    expect(cell).toHaveTextContent(shown);
    fireEvent.keyDown(cell, { key: "Enter" });
    return { onCellEdit, view };
  };

  it("saves a number as a number", async () => {
    const { onCellEdit } = open({ ...COLUMNS[1]!, editor: "number" }, "30");
    const field = await screen.findByRole("spinbutton", {
      name: labels.editCell,
    });
    expect(field).toHaveValue(30);
    fireEvent.change(field, { target: { value: "31" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await waitFor(() => {
      expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ROWS[0], "age", 31);
    });
  });

  it("saves a tick at once", async () => {
    const { onCellEdit } = open(
      {
        key: "active",
        header: "Active",
        editor: "boolean",
        Cell: ({ row }) => (row.active ? "Yes" : "No"),
      },
      "Yes"
    );
    const box = await screen.findByRole("checkbox", { name: labels.editCell });
    expect(box).toBeChecked();
    fireEvent.click(box);
    await waitFor(() => {
      expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
        ROWS[0],
        "active",
        false
      );
    });
  });

  it("saves the choice the reader makes", async () => {
    const { onCellEdit } = open(
      {
        key: "team",
        header: "Team",
        editor: {
          type: "select",
          options: [
            { value: "core", label: "Core" },
            { value: "web", label: "Web" },
          ],
        },
        accessor: (row) => row.team,
      },
      "core"
    );
    const choice = await screen.findByRole("combobox", {
      name: labels.editCell,
    });
    expect(choice).toHaveValue("core");
    fireEvent.change(choice, { target: { value: "web" } });
    fireEvent.keyDown(choice, { key: "Enter" });
    await waitFor(() => {
      expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
        ROWS[0],
        "team",
        "web"
      );
    });
  });

  it("saves several choices together", async () => {
    const { onCellEdit } = open(
      {
        key: "tags",
        header: "Tags",
        editor: { type: "multi-select", options: ["lead", "remote"] },
        Cell: ({ row }) => row.tags.join(" + "),
      },
      "lead"
    );
    const remote = await screen.findByRole("checkbox", { name: "remote" });
    expect(screen.getByRole("checkbox", { name: "lead" })).toBeChecked();
    fireEvent.click(remote);
    fireEvent.keyDown(remote, { key: "Enter" });
    await waitFor(() => {
      expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ROWS[0], "tags", [
        "lead",
        "remote",
      ]);
    });
  });

  it.each([
    ["the table", editing],
    ["the kit's own input", editingWithMessage],
  ])("keeps a refused value open and shows why, in %s", async (_name, edit) => {
    const onCellEdit = vi.fn();
    mount({
      columns: [
        {
          ...NAME,
          editable: true,
          validate: (value) =>
            value === "" ? "Everyone has a name" : undefined,
        },
      ],
      features: [edit<Person>(onCellEdit)],
    });
    fireEvent.keyDown(button("Ada"), { key: "Enter" });
    const field = await screen.findByRole("textbox", { name: labels.editCell });
    fireEvent.change(field, { target: { value: "" } });
    fireEvent.keyDown(field, { key: "Enter" });

    // Once: a kit that shows the message in its input is not given a second.
    expect(await screen.findAllByText("Everyone has a name")).toHaveLength(1);
    expect(onCellEdit).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: "Adele" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await waitFor(() => {
      expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
        ROWS[0],
        "name",
        "Adele"
      );
    });
  });
});

describe("the group rows", () => {
  const TEAMED: ColumnDef<Person>[] = [
    { key: "team", header: "Team", accessor: (row) => row.team },
    ...COLUMNS,
  ];
  const grouped = (
    extras: GroupingExtras<Person>,
    props: Partial<NativeTableProps> = {}
  ) =>
    mount({
      columns: TEAMED,
      features: [grouping<Person>("team", extras)],
      ...props,
    });

  it("puts a group's total under its column, and again at its foot", () => {
    grouped({
      groupAggregates: aggregate<Person>({ age: "sum" }),
      groupFooters: true,
    });
    const totals = parts("group-aggregate");
    expect(totals.map((cell) => cell.textContent)).toEqual([
      "70",
      "70",
      "20",
      "20",
    ]);
    expect(totals.every((cell) => cell.dataset.column === "age")).toBe(true);
    const foot = parts("group-footer-row")[0]!;
    expect(foot).toHaveTextContent(labels.groupTotal("core"));
    // Nothing folds from a group's foot.
    expect(foot.querySelector("[aria-expanded]")).toBeNull();
  });

  it("folds a group and opens it again", () => {
    grouped({});
    expect(names()).toEqual(["Ada", "Bob", "Cy"]);
    fireEvent.click(button(`${labels.collapseGroup}: core`));
    expect(names()).toEqual(["Cy"]);
    expect(parts("group-row")[0]).toHaveAttribute("data-collapsed", "true");
    fireEvent.click(button(`${labels.expandGroup}: core`));
    expect(names()).toEqual(["Ada", "Bob", "Cy"]);
  });

  it("shows more of a group's rows when asked", () => {
    grouped({ groupRowPageSize: 1 });
    expect(names()).toEqual(["Ada", "Cy"]);
    fireEvent.click(button(labels.moreRowsInGroup(1)));
    expect(names()).toEqual(["Ada", "Bob", "Cy"]);
  });

  it("selects a whole group from its row", () => {
    mount({
      columns: TEAMED,
      features: [
        grouping<Person>("team", {}),
        bulkActions([{ key: "x", label: "X", onClick: vi.fn() }]),
      ],
    });
    const box = () => parts("group-select")[0]!;
    fireEvent.click(box());
    expect(part("bulk-bar")).toHaveTextContent(labels.selectedCount(2));
    expect(box()).toBeChecked();
    fireEvent.click(
      screen.getAllByRole("checkbox", { name: labels.selectRow })[0]!
    );
    expect(box()).toHaveAttribute("data-indeterminate");
  });

  it("selects a group from anywhere in its touch target on a phone", () => {
    mount({
      columns: TEAMED,
      forceMobile: true,
      features: [
        grouping<Person>("team", {}),
        bulkActions([{ key: "x", label: "X", onClick: vi.fn() }]),
      ],
    });
    const target = part("group-select")!.closest("label")!;
    expect(target).toHaveStyle({ minWidth: "44px", minHeight: "44px" });
    fireEvent.click(target);
    expect(part("bulk-bar")).toHaveTextContent(labels.selectedCount(2));
  });

  it("keeps the host's totals and notes among a phone's groups", () => {
    const total = (id: string, name: string): Person => ({
      ...ROWS[0]!,
      id,
      name,
    });
    mount({
      columns: TEAMED,
      forceMobile: true,
      features: [
        grouping<Person>("team", {}),
        extraRows([
          {
            key: "note",
            kind: "fullWidth",
            beforeRowId: "b",
            render: () => "On leave",
          },
        ]),
        pinnedSummaryRows<Person>({
          top: [total("t", "Everyone")],
          bottom: [total("u", "Average")],
        }),
      ],
    });
    const cards = part("cards")!.textContent!;
    const order = ["Everyone", "Ada", "On leave", "Bob", "Cy", "Average"];
    const places = order.map((text) => cards.indexOf(text));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  it("names each total on a phone's group card", () => {
    grouped(
      { groupAggregates: aggregate<Person>({ age: "sum" }) },
      { forceMobile: true }
    );
    const card = parts("group-card")[0]!;
    expect(card).toHaveTextContent(`core${labels.groupCount(2)}Age70`);
    fireEvent.click(button(`${labels.collapseGroup}: core`));
    expect(parts("group-card")[0]).toHaveAttribute("data-collapsed", "true");
    expect(names()).toEqual(["Cy"]);
  });
});
