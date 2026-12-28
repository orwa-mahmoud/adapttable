import { render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { expect, it } from "vitest";

import { useHeldRow } from "./useHeldRow";

const PLACE = { "data-adapttable-part": "action-button" };

function Table({
  rows,
  pinned,
}: Readonly<{ rows: readonly string[]; pinned?: string }>) {
  const root = useRef<HTMLDivElement>(null);
  useHeldRow(root, rows);
  const row = (id: string, where: string) => (
    <div key={`${where}${id}`} data-row-id={id} data-adapttable-part="row">
      <button {...PLACE}>{`Edit ${id}`}</button>
      <span data-adapttable-part="expand">
        <button>{`Open ${id}`}</button>
      </span>
    </div>
  );
  return (
    <>
      <div ref={root} data-adapttable-part="root" tabIndex={-1}>
        {pinned === undefined ? null : row(pinned, "pinned")}
        {rows.map((id) => row(id, "body"))}
        <button>Add</button>
      </div>
      <button>Beside</button>
    </>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

it("moves to the same control of the row that takes a removed one's place", () => {
  const { rerender } = render(<Table rows={["a", "b", "c"]} />);
  button("Open b").focus();
  rerender(<Table rows={["a", "c"]} />);
  expect(button("Open c")).toHaveFocus();
  // The last row has none after it.
  rerender(<Table rows={["a"]} />);
  expect(button("Open a")).toHaveFocus();
  // With no row left, the table's own controls are closest.
  rerender(<Table rows={[]} />);
  expect(button("Add")).toHaveFocus();
});

it("leaves the focus where the reader has put it", async () => {
  const { rerender } = render(<Table rows={["a", "b"]} />);
  button("Edit b").focus();
  button("Beside").focus();
  await waitFor(() => expect(button("Beside")).toHaveFocus());
  rerender(<Table rows={["a"]} />);
  expect(button("Beside")).toHaveFocus();
});

it("keeps to a control that is still there when other rows leave", () => {
  const { rerender } = render(<Table rows={["a", "b"]} />);
  button("Edit b").focus();
  rerender(<Table rows={["b"]} />);
  expect(button("Edit b")).toHaveFocus();
  rerender(<Table rows={["c"]} />);
  expect(button("Edit c")).toHaveFocus();
});

it("leaves a row that is drawn elsewhere to whoever moved it", () => {
  const { rerender } = render(<Table rows={["a", "b"]} />);
  button("Edit b").focus();
  rerender(<Table rows={["a"]} pinned="b" />);
  expect(document.body).toHaveFocus();
});
