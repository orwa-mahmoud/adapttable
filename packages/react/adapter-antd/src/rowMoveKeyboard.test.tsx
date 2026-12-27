/** The row move menu from the keyboard: its entries, then its confirmation. */
import type { RowReorderState } from "@adapttable/react/adapter";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RowReorderHandle } from "./components/kitControls";
import { renderAntd } from "./test-utils";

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
const press = (key: string) =>
  fireEvent.keyDown(document.activeElement!, { key });

describe("row move menu from the keyboard (antd)", () => {
  it("walks its entries with the arrows and gives the focus back", async () => {
    renderAntd(handle(state()));
    fireEvent.click(trigger());
    const docs = await screen.findByRole("menuitem", { name: "Move to Docs" });
    await waitFor(() => expect(docs).toHaveFocus());
    press("ArrowDown");
    expect(screen.getByRole("menuitem", { name: "Move to Web" })).toHaveFocus();
    press("Escape");
    await waitFor(() => expect(trigger()).toHaveFocus());
    await waitFor(() => expect(screen.queryAllByRole("menuitem")).toEqual([]));
  });

  it("moves the focus to the question a move asks", async () => {
    const cancelMove = vi.fn();
    renderAntd(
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
});
