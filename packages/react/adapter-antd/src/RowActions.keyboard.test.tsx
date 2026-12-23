/** The row actions menu from the keyboard, and its touch targets on a card. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table.test-utils";

interface Options {
  readonly onEdit?: () => void;
  readonly onRowClick?: () => void;
  readonly card?: boolean;
  readonly cells?: boolean;
}

const table = (props: Options = {}) =>
  render(
    <DataTable
      data={[{ id: "a", name: "Alice" }]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile={props.card ?? false}
      cellNavigation={props.cells}
      onRowClick={props.onRowClick}
      rowActionsLayout="menu"
      rowActions={[
        { key: "copy", label: "Copy", onClick: () => undefined },
        {
          key: "edit",
          label: "Edit",
          onClick: props.onEdit ?? (() => undefined),
        },
      ]}
    />
  );

const open = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  return screen.findByRole("menuitem", { name: "Copy" });
};

/** antd's menu reads the key code. */
const press = (key: string, keyCode: number) => {
  fireEvent.keyDown(document.activeElement!, { key, keyCode, which: keyCode });
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("row actions menu from the keyboard (antd)", () => {
  it("enters the menu on opening, walks it and runs an entry", async () => {
    // antd walks only the entries it can see, and jsdom lays nothing out.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 10, 10)
    );
    const onEdit = vi.fn();
    const onRowClick = vi.fn();
    table({ onEdit, onRowClick });
    const first = await open();
    await waitFor(() => {
      expect(first).toHaveFocus();
    });
    press("ArrowDown", 40);
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    await waitFor(() => {
      expect(edit).toHaveFocus();
    });
    press("Enter", 13);
    expect(onEdit).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Row actions" })).toHaveFocus();
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("keeps its arrows from the cells when they take the keyboard too", async () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 10, 10)
    );
    table({ cells: true });
    const first = await open();
    await waitFor(() => {
      expect(first).toHaveFocus();
    });
    press("ArrowDown", 40);
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    await waitFor(() => {
      expect(edit).toHaveFocus();
    });
  });

  it("gives focus back to its button on Escape", async () => {
    table();
    const first = await open();
    await waitFor(() => {
      expect(first).toHaveFocus();
    });
    press("Escape", 27);
    expect(screen.getByRole("button", { name: "Row actions" })).toHaveFocus();
  });

  it("gives a card's entries a 44 px target", async () => {
    table({ card: true });
    expect(await open()).toHaveStyle({ minHeight: "44px" });
  });

  it("marks each entry as an action button", async () => {
    table();
    expect(await open()).toHaveAttribute(
      "data-adapttable-part",
      "action-button"
    );
  });
});
