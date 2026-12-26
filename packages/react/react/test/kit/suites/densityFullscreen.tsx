import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { act, fireEvent, screen } from "@testing-library/react";
import { expect, vi } from "vitest";

import { grantFullscreen } from "../fullscreen";
import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `DensityFullscreen.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function densityFullscreenTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it, beforeEach }) => {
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
    describe(`density and fullscreen (${kit.name})`, () => {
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
              {...extra}
            />
          </>
        );

      const part = (name: string) =>
        document.querySelector(`[data-adapttable-part="${name}"]`);

      it("shows neither control until asked", () => {
        table();

        expect(part("density-toggle")).toBeNull();
        expect(part("fullscreen-toggle")).toBeNull();
      });

      it("offers the density chooser and reports the choice", () => {
        table({ densityChooser: true, onDensityChange });
        expect(part("density-toggle")).toHaveAccessibleName(
          "Density: Comfortable"
        );
        fireEvent.click(part("density-toggle")!);

        expect(onDensityChange).toHaveBeenCalledWith("compact");
      });

      it("goes back the other way from compact", () => {
        table({ densityChooser: true, density: "compact", onDensityChange });
        fireEvent.click(part("density-toggle")!);

        expect(onDensityChange).toHaveBeenCalledWith("comfortable");
      });

      it("offers a fullscreen toggle when the browser allows it", () => {
        table({ fullscreen: true });

        expect(part("fullscreen-toggle")).not.toBeNull();
      });

      it("opens the table's overlays inside it while fullscreen", async () => {
        const takeBack = grantFullscreen();
        try {
          table({
            fullscreen: true,
            features: [
              kit.features.savedViews({ storageKey: "fullscreen-views" }),
            ],
          });
          fireEvent.click(part("fullscreen-toggle")!);
          expect(document.fullscreenElement).toBe(part("root"));
          await act(async () => {
            fireEvent.click(
              screen.getByRole("button", { name: "Saved views" })
            );
            await Promise.resolve();
          });
          const nameField = await screen.findByPlaceholderText("View name");
          // Outside the promoted element the popover would be hidden with the
          // rest of the page.
          expect(part("root")!.contains(nameField)).toBe(true);
        } finally {
          takeBack();
        }
      });

      it("hides the toggle where fullscreen is not allowed at all", () => {
        Object.defineProperty(document, "fullscreenEnabled", {
          value: false,
          configurable: true,
        });
        table({ fullscreen: true });

        expect(part("fullscreen-toggle")).toBeNull();
      });
    });
  });
}
