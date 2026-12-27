/** The row move menu from the keyboard: its entries, then its confirmation. */
import type { RowReorderState } from "@adapttable/react/adapter";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RowReorderHandle } from "./components/kitControls";
import { renderMantine } from "./test-utils";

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

const press = (key: string) =>
  fireEvent.keyDown(document.activeElement!, { key });

describe("row move menu from the keyboard (mantine)", () => {
  it("moves the focus to the question a move asks", async () => {
    const cancelMove = vi.fn();
    renderMantine(
      handle(
        state({
          cancelMove,
          pendingMove: {
            kind: "group",
            row: ROW,
            rowLabel: "Ship",
            fromGroup: { id: "core", label: "Core", levels: [] },
            toGroup: { id: "docs", label: "Docs", levels: [] },
            position: 0,
          },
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
    expect(cancelMove).toHaveBeenCalled();
  });

  it("closes after a move that asks nothing, back on its trigger", async () => {
    const selectMoveTarget = vi.fn();
    renderMantine(handle(state({ selectMoveTarget })));
    const trigger = screen.getByRole("button", { name: "Move row" });
    fireEvent.click(trigger);
    // A native button: the browser turns Enter and Space into this press.
    const entry = await screen.findByRole("menuitem", { name: "Move to Docs" });
    expect(entry.tagName).toBe("BUTTON");
    fireEvent.click(entry);
    expect(selectMoveTarget).toHaveBeenCalledExactlyOnceWith({
      id: "docs",
      label: "Move to Docs",
    });
    await waitFor(() =>
      expect(trigger).toHaveAttribute("aria-expanded", "false")
    );
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
