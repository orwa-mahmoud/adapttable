import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { grantFullscreen } from "../../react/test/kit/fullscreen";
import { densityFullscreenTests } from "../../react/test/kit/suites/densityFullscreen";
import { DataTable, kit } from "./data-table.test-utils";
import { densityChooser } from "./density";
import { fullscreen } from "./fullscreen";
import type { ColumnDef } from "./index";

for (const test of densityFullscreenTests(kit)) it(test.name, test.run);

interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [{ id: "r1", name: "Ada" }];
const COLS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name },
];

/**
 * The density chooser and the fullscreen toggle.
 *
 * Both are opt-in. The fullscreen button additionally hides itself where
 * the browser will not allow fullscreen at all — an embedded webview, a
 * sandboxed frame — which is a real state rather than a hypothetical, and
 * one jsdom reports by default.
 */
describe("density and fullscreen (mui)", () => {
  const onDensityChange = vi.fn();

  beforeEach(() => {
    onDensityChange.mockClear();
    Object.defineProperty(document, "fullscreenEnabled", {
      value: true,
      configurable: true,
    });
    Object.defineProperty(document, "fullscreenElement", {
      value: null,
      configurable: true,
    });
  });

  const table = (extra?: Record<string, unknown>) =>
    render(
      <>
        <DataTable
          data={ROWS}
          columns={COLS}
          rowKey={(r) => r.id}
          urlSync={false}
          features={[
            ...(extra?.densityChooser ? [densityChooser()] : []),
            ...(extra?.fullscreen ? [fullscreen()] : []),
          ]}
          {...extra}
        />
      </>
    );

  const part = (name: string) =>
    document.querySelector(`[data-adapttable-part="${name}"]`);

  it("applies an uncontrolled choice to the rendered cells", () => {
    table({ densityChooser: true });
    const header = document.querySelector("th")!;

    expect(header).toHaveClass("MuiTableCell-sizeMedium");
    fireEvent.click(part("density-toggle")!);
    expect(header).toHaveClass("MuiTableCell-sizeSmall");
  });

  it("opens its menus inside itself in fullscreen without a ThemeProvider", async () => {
    const takeBack = grantFullscreen();
    try {
      table({ fullscreen: true, enableColumnMenu: true });
      fireEvent.click(part("fullscreen-toggle")!);
      fireEvent.click(screen.getByRole("button", { name: "Columns" }));
      const entry = await screen.findByText("Reset columns");
      expect(part("root")!.contains(entry)).toBe(true);
    } finally {
      takeBack();
    }
  });
});
