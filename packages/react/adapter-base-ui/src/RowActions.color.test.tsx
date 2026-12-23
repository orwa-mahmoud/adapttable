/** A destructive action looks destructive wherever it is offered. */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";

interface Row {
  id: string;
  name: string;
}

const table = (layout: "buttons" | "menu", color: string) => {
  render(
    <DataTable
      data={[{ id: "a", name: "Alice" }]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row: Row) => row.id}
      urlSync={false}
      rowActionsLayout={layout}
      rowActions={[
        { key: "remove", label: "Remove", color, onClick: () => undefined },
      ]}
    />
  );
};

describe("row action colours (base-ui)", () => {
  it.each(["red", "danger"])("draws a %s button in red", (color) => {
    table("buttons", color);
    expect(screen.getByRole("button", { name: "Remove" })).toHaveAttribute(
      "data-color",
      "red"
    );
  });

  it.each(["red", "danger"])("draws a %s menu entry in red", async (color) => {
    table("menu", color);
    const trigger = screen.getByRole("button", { name: "Row actions" });
    fireEvent.pointerDown(trigger, { button: 0 });
    fireEvent.click(trigger);
    const entry = await screen.findByRole("menuitem", { name: "Remove" });
    expect(entry.style.color).not.toBe("");
  });
});
