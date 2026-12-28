import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { sidePanel, tree } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { defineComponent, h } from "vue";

import { mountTable, part, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for features added later drives it. */
export interface VueAddedFeatureKit extends VueKitTable {
  /** The kit's side panel factory. */
  readonly sidePanel: typeof sidePanel;
  /** The kit's tree factory. */
  readonly tree: typeof tree;
}

interface Row {
  id: string;
  name: string;
  reports?: readonly Row[];
}
const ROWS: readonly Row[] = [
  { id: "ada", name: "Ada", reports: [{ id: "bea", name: "Bea" }] },
];

/**
 * A feature the host adds to a table already on screen starts with the
 * options it was given, as one composed from the start does.
 *
 * @param kit - The kit's table and features.
 * @returns The tests, in order.
 */
export function featureAddedLaterTests(
  kit: VueAddedFeatureKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    const mount = () =>
      mountTable(kit, { data: ROWS, columns: [{ key: "name" }], features: [] });

    it("opens the nodes a tree added later starts with", async () => {
      const { root, change, unmount } = await mount();
      await change({
        features: [
          kit.tree<Row>({
            getChildren: (row) => row.reports,
            defaultExpandedIds: ["ada"],
          }),
        ],
      });
      expect(
        [...root.querySelectorAll("tbody [data-row-id]")].map((row) =>
          row.getAttribute("data-row-id")
        )
      ).toEqual(["ada", "bea"]);
      unmount();
    });

    it("shows a side panel added later, and takes it away again", async () => {
      const { root, change, unmount } = await mount();
      await change({
        features: [
          kit.sidePanel({
            open: "notes",
            onOpenChange: vi.fn(),
            panels: [{ key: "notes", label: "Notes", content: "Call Ada" }],
          }),
        ],
      });
      expect(document.body.textContent).toContain("Call Ada");
      await change({ features: [] });
      expect(document.body.textContent).not.toContain("Call Ada");
      expect(root.querySelector(part("table"))).not.toBeNull();
      unmount();
    });

    it("gives the side panels of two tables on a page tabs of their own", async () => {
      const panels = ["notes", "files"].map((key) => ({
        key,
        label: key,
        content: key,
      }));
      const pair = {
        ...kit,
        DataTable: defineComponent({
          inheritAttrs: false,
          setup: (_props, { attrs }) => {
            return () => [h(kit.DataTable, attrs), h(kit.DataTable, attrs)];
          },
        }),
      };
      const { unmount } = await mountTable(pair, {
        data: ROWS,
        columns: [{ key: "name" }],
        features: [
          kit.sidePanel({ open: "notes", onOpenChange: vi.fn(), panels }),
        ],
      });
      const tabs = [...document.querySelectorAll('[role="tab"]')];
      expect(tabs).toHaveLength(4);
      expect(new Set(tabs.map((tab) => tab.id)).size).toBe(4);
      const bodies = [...document.querySelectorAll('[role="tabpanel"]')];
      expect(new Set(bodies.map((body) => body.id)).size).toBe(bodies.length);
      unmount();
    });
  });
}
