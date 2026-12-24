import { OVERLAY_LAYER } from "@adapttable/react/adapter";
import { Theme } from "@radix-ui/themes";
import { fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { grantFullscreen } from "../../react/test/kit/fullscreen";
import { densityFullscreenTests } from "../../react/test/kit/suites/densityFullscreen";
import { DataTable, kit } from "./data-table.test-utils";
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
describe("density and fullscreen (radix)", () => {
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
      <Theme>
        <DataTable
          data={ROWS}
          columns={COLS}
          rowKey={(r) => r.id}
          urlSync={false}
          {...extra}
        />
      </Theme>
    );

  const part = (name: string) =>
    document.querySelector(`[data-adapttable-part="${name}"]`);

  it("applies an uncontrolled choice to the rendered table", () => {
    const { container } = table({ densityChooser: true });
    const rendered = container.querySelector("[data-size]")!;

    expect(rendered).toHaveAttribute("data-size", "2");
    fireEvent.click(part("density-toggle")!);
    expect(rendered).toHaveAttribute("data-size", "1");
  });

  it("keeps its overlays above the sticky header while fullscreen", () => {
    const takeBack = grantFullscreen();
    try {
      table({ fullscreen: true });
      fireEvent.click(part("fullscreen-toggle")!);
      // Radix gives its menus and lists no layer of their own.
      expect(part("root")!.lastElementChild).toHaveStyle({
        position: "absolute",
        zIndex: OVERLAY_LAYER.panel,
      });
    } finally {
      takeBack();
    }
  });
});
