/**
 * What MUI's own editors say about a refused edit: this kit draws the
 * validation message itself, so each input has to show it.
 */
import type { EditableCellEditorCtrl } from "@adapttable/react";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderMui } from "../test-utils";
import { MuiCellEditor } from "./EditableCell";

const OPTIONS = [
  { value: "urgent", label: "Urgent" },
  { value: "billable", label: "Billable" },
];

const ctrlFor = (
  over: Partial<EditableCellEditorCtrl> = {}
): EditableCellEditorCtrl => ({
  draft: "",
  setDraft: vi.fn(),
  onEditorKeyDown: vi.fn(),
  commitOnBlur: vi.fn(),
  editor: "text",
  selectOptions: [],
  validating: false,
  errorId: "err-1",
  focusRef: () => undefined,
  ...over,
});

describe("MuiCellEditor — a refused edit", () => {
  it("shows the message under a multi-select and ties it to the field", () => {
    renderMui(
      <MuiCellEditor
        ctrl={ctrlFor({
          editor: { type: "multi-select", options: OPTIONS },
          selectOptions: OPTIONS,
          error: "Pick at least one tag",
        })}
        label="Tags"
      />
    );
    const field = screen.getByRole("listbox", { name: "Tags" });
    expect(screen.getByText("Pick at least one tag")).toBeVisible();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Pick at least one tag");
  });

  it("shows the message beside a boolean's box", () => {
    renderMui(
      <MuiCellEditor
        ctrl={ctrlFor({
          editor: "boolean",
          draft: "true",
          error: "Approve the budget first",
        })}
        label="Core"
      />
    );
    const box = screen.getByRole("checkbox", { name: "Core" });
    expect(screen.getByText("Approve the budget first")).toBeVisible();
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box).toHaveAccessibleDescription("Approve the budget first");
  });

  it("leaves a boolean's message to the conflict notice while one is up", () => {
    renderMui(
      <MuiCellEditor
        ctrl={ctrlFor({
          editor: "boolean",
          error: "Approve the budget first",
          conflict: true,
        })}
        label="Core"
      />
    );
    expect(screen.queryByText("Approve the budget first")).toBeNull();
  });
});
