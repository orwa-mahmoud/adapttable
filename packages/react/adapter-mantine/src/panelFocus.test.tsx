/** A panel opened from its button takes the focus and hands it back. */
import {
  defaultLabels,
  type ExtraFilters,
  type FilterDef,
} from "@adapttable/react/adapter";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { type ComponentType, useState } from "react";
import { describe, expect, it } from "vitest";

import {
  FilterHeaderControl,
  FilterHeaderTrigger,
} from "./components/kitControls";
import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";
import { renderMantine } from "./test-utils";

type FunnelProps = Parameters<typeof FilterHeaderTrigger>[0];

const STATUS: FilterDef<unknown> = {
  key: "status",
  type: "multiSelect",
  label: "Status",
  options: [{ value: "active", label: "Active" }],
};

const COLUMNS: ColumnDef<{ id: string; name: string }>[] = [
  { key: "name", header: "Name" },
];

function mountTable(): void {
  renderMantine(
    <DataTable
      data={[{ id: "a", name: "Alice" }]}
      columns={COLUMNS}
      rowKey={(row) => row.id}
      urlSync={false}
      enableColumnMenu
      savedViews={{ storageKey: "views" }}
      filters={[{ key: "name", type: "text", label: "Name" }]}
    />
  );
}

function HeaderFilter({
  as: Control,
}: Readonly<{ as: ComponentType<FunnelProps> }>) {
  const [extra, setExtra] = useState<ExtraFilters>({});
  return (
    <Control
      def={STATUS}
      labels={defaultLabels}
      source={{
        extra,
        setExtra: (key, value) =>
          setExtra((held) => ({ ...held, [key]: value })),
        setExtras: (next) => setExtra((held) => ({ ...held, ...next })),
      }}
    />
  );
}

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

/** Press a button and wait until the focus sits in the panel it opened. */
async function open(
  name: RegExp,
  content: () => HTMLElement | null
): Promise<HTMLElement> {
  const button = screen.getByRole("button", { name });
  act(() => button.focus());
  fireEvent.click(button);
  await waitFor(() => {
    const panel = content()?.closest<HTMLElement>(".mantine-Popover-dropdown");
    expect(panel?.contains(document.activeElement)).toBe(true);
  });
  return button;
}

const escape = () =>
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });

describe("focus follows an opened panel (mantine)", () => {
  it.each([
    ["Columns", /columns/i, () => part("column-menu-title")],
    ["Saved views", /views/i, () => part("views-input")],
    ["Filters", /filters/i, () => screen.queryByText("Clear all")],
  ])("into %s and back on Escape", async (_, name, content) => {
    mountTable();
    const button = await open(name, content);
    escape();
    await waitFor(() => expect(button).toHaveFocus());
  });

  it("into a header's filter and back on Escape", async () => {
    renderMantine(<HeaderFilter as={FilterHeaderTrigger} />);
    await open(/status/i, () => part("filter-header-cell"));
    // The field opens its list with the focus: the first Escape closes that.
    const field = screen.getByRole("combobox");
    escape();
    await waitFor(() =>
      expect(field).toHaveAttribute("aria-expanded", "false")
    );
    expect(part("filter-header-cell")).not.toBeNull();
    escape();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /status/i })).toHaveFocus()
    );
  });

  it("into the header row's list of choices and back on Escape", async () => {
    renderMantine(<HeaderFilter as={FilterHeaderControl} />);
    const button = await open(/status/i, () => part("filter-header-menu"));
    // Tab goes on to the choices; the list stays.
    fireEvent.keyDown(document.activeElement!, { key: "Tab", keyCode: 9 });
    expect(button).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(document.activeElement!, { key: "Escape", keyCode: 27 });
    await waitFor(() => expect(button).toHaveFocus());
  });
});
