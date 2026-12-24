/** The row move menu from the keyboard: its entries, then its confirmation. */
import type { RowReorderState } from "@adapttable/react/adapter";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { RowReorderHandle } from "./components/kitControls";

interface Row {
  readonly name: string;
}

const ROW: Row = { name: "Ship" };

const LABELS = {
  reorderRow: "Reorder row",
  moveRowUp: "Move row up",
  moveRowDown: "Move row down",
  rowLifted: () => "",
  rowMoved: () => "",
  rowReorderCancelled: "",
  confirmRowMoveTitle: "Move row?",
  confirmRowMoveDescription: () => "Core to Docs",
  confirmRowMove: "Move",
  cancel: "Keep",
};

function state(over: Partial<RowReorderState<Row>> = {}): RowReorderState<Row> {
  return {
    lifted: null,
    overIndex: null,
    overPosition: null,
    pendingMove: null,
    hostConfirmPending: false,
    announcement: "",
    isLifted: () => false,
    dragProps: () => ({
      draggable: true,
      onDragStart: () => undefined,
      onDragEnd: () => undefined,
    }),
    dropProps: () => ({
      onDragOver: () => undefined,
      onDrop: () => undefined,
    }),
    handleKeyDown: () => undefined,
    moveBy: () => undefined,
    moveMenu: () => ({
      kind: "group",
      label: "Move row",
      targets: [
        { id: "docs", label: "Move to Docs" },
        { id: "web", label: "Move to Web" },
      ],
    }),
    selectMoveTarget: () => undefined,
    confirmMove: () => undefined,
    cancelMove: () => undefined,
    rowAttrs: () => ({}),
    ...over,
  };
}

const handle = (reorder: RowReorderState<Row>) => (
  <RowReorderHandle
    reorder={reorder}
    labels={LABELS}
    rowId="1"
    localIndex={0}
    row={ROW}
    windowStart={0}
    rowCount={2}
  />
);

const trigger = () =>
  document.querySelector<HTMLElement>(
    '[data-adapttable-part="row-move-menu-trigger"]'
  )!;
const menu = () => trigger().closest("details")!;
const PENDING: RowReorderState<Row>["pendingMove"] = {
  kind: "group",
  row: ROW,
  rowLabel: "Ship",
  fromGroup: { id: "core", label: "Core", levels: [] },
  toGroup: { id: "docs", label: "Docs", levels: [] },
  position: 0,
};
const press = (key: string) =>
  fireEvent.keyDown(document.activeElement!, { key });

describe("row move menu from the keyboard (unstyled)", () => {
  it("walks its entries with the arrows and gives the focus back", async () => {
    render(handle(state()));
    fireEvent.click(trigger());
    const docs = await screen.findByRole("menuitem", { name: "Move to Docs" });
    await waitFor(() => expect(docs).toHaveFocus());
    press("ArrowDown");
    expect(screen.getByRole("menuitem", { name: "Move to Web" })).toHaveFocus();
    press("Escape");
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("moves the focus to the question a move asks", async () => {
    const cancelMove = vi.fn();
    render(
      handle(
        state({
          cancelMove,
          pendingMove: PENDING,
        })
      )
    );
    const keep = await screen.findByRole("button", { name: "Keep" });
    await waitFor(() => expect(keep).toHaveFocus());
    expect(
      screen
        .getByRole("alertdialog", { name: "Move row?" })
        .closest('[role="menu"]')
    ).toBeNull();
    press("Escape");
    expect(cancelMove).toHaveBeenCalledOnce();
  });

  it("closes on its button once a destination is chosen", async () => {
    const selectMoveTarget = vi.fn();
    render(handle(state({ selectMoveTarget })));
    fireEvent.click(trigger());
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "Move to Docs" })
    );
    expect(selectMoveTarget).toHaveBeenCalledOnce();
    expect(menu().open).toBe(false);
    expect(screen.queryByRole("menuitem")).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it("closes on a press outside", async () => {
    render(handle(state()));
    fireEvent.click(trigger());
    await screen.findByRole("menuitem", { name: "Move to Docs" });
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(screen.queryByRole("menuitem")).toBeNull());
    expect(menu().open).toBe(false);
  });

  it("answers a question no, once, on a press outside", async () => {
    const cancelMove = vi.fn();
    const confirmMove = vi.fn();
    render(handle(state({ cancelMove, confirmMove, pendingMove: PENDING })));
    const asked = await screen.findByRole("alertdialog");
    // Floated, so a press outside is heard.
    await waitFor(() => expect(asked.parentElement?.style.top).not.toBe(""));
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(cancelMove).toHaveBeenCalledOnce());
    expect(confirmMove).not.toHaveBeenCalled();
  });

  it("does not take a closing yes for a no", async () => {
    const cancelMove = vi.fn();
    const confirmMove = vi.fn();
    render(handle(state({ cancelMove, confirmMove, pendingMove: PENDING })));
    fireEvent.click(await screen.findByRole("button", { name: "Move" }));
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(confirmMove).toHaveBeenCalledOnce();
    expect(cancelMove).not.toHaveBeenCalled();
  });

  it("opens above the table, where no scroll box clips it", async () => {
    // jsdom has no top layer of its own.
    const shown = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "showPopover", {
      configurable: true,
      value: shown,
    });
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
    });
    render(handle(state()));
    fireEvent.click(trigger());
    // To jsdom a popover never shown is hidden.
    const list = await screen.findByRole("menu", { hidden: true });
    await waitFor(() => expect(shown).toHaveBeenCalledOnce());
    expect(list).toHaveAttribute("popover", "manual");
    expect(list).toHaveStyle({ position: "fixed" });
  });
});
