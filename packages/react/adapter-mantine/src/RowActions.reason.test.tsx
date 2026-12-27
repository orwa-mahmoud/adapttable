/** A blocked action in a row's strip says why, with or without an icon. */
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";
import { renderMantine } from "./test-utils";

describe("a blocked row action (mantine)", () => {
  it.each([
    ["a captioned", undefined],
    ["an icon", <svg key="icon" />],
  ])("shows the reason over %s button", async (_, icon) => {
    renderMantine(
      <DataTable
        data={[{ id: "a", name: "Alice" }]}
        columns={[{ key: "name", header: "Name" }]}
        rowKey={(row) => row.id}
        urlSync={false}
        rowActions={[
          {
            key: "archive",
            label: "Archive",
            icon,
            onClick: () => undefined,
            disabledReason: () => "Close the invoice first",
          },
        ]}
      />
    );
    const button = screen.getByRole("button", { name: "Archive" });
    expect(button).toBeDisabled();
    // A disabled button takes no pointer: what surrounds it does.
    fireEvent.mouseEnter(button.parentElement!);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Close the invoice first"
    );
  });
});
