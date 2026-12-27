import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { aggregate } from "@adapttable/vue";
import type { groupingPanel } from "@adapttable/vue/features";
import { expect } from "vitest";

import { mountTable, part, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for the panel's totals drives it. */
export interface VueGroupingTotalsKit extends VueKitTable {
  /** The kit's grouping-panel factory. */
  readonly groupingPanel: typeof groupingPanel;
}

interface Row {
  id: string;
  team: string;
  score: number;
  hours: number;
}

/**
 * The totals the grouping panel lists are the ones the app declares now, not
 * the ones it declared when the table was first drawn.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function groupingTotalsTests(
  kit: VueGroupingTotalsKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    const declare = (totals: Readonly<Record<string, "sum">>) => ({
      features: [
        kit.groupingPanel<Row>("team", { groupAggregates: aggregate(totals) }),
      ],
    });
    async function mount(totals: Readonly<Record<string, "sum">>) {
      const table = await mountTable(kit, {
        data: [
          { id: "a", team: "Core", score: 1, hours: 5 },
          { id: "b", team: "Core", score: 3, hours: 7 },
        ],
        columns: [
          { key: "id", header: "Id" },
          { key: "score", header: "Score" },
          { key: "hours", header: "Hours" },
        ],
        ...declare(totals),
      });
      cleanup.push(table.unmount);
      const items = () => [
        ...table.root.querySelectorAll(part("grouping-aggregation-item")),
      ];
      return { ...table, items };
    }

    it("leaves out a total the app no longer declares", async () => {
      const { change, items } = await mount({ score: "sum", hours: "sum" });
      expect(items()).toHaveLength(2);
      await change(declare({ score: "sum" }));
      expect(items()).toHaveLength(1);
      expect(items()[0]?.textContent).toContain("Score");
    });
  });
}
