import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { FilterTypeSpec } from "@adapttable/vue";
import {
  type AdapterFiltersFeature,
  type FilterWidget,
  type RowTypedFactory,
  textFilterSpecs,
} from "@adapttable/vue/adapter";
import type { filters } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import {
  boxIn,
  find,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared suite for a filter panel's fields drives it. */
export interface VueFilterPanelFieldsKit extends VueKitTable {
  readonly filters: typeof filters;
  readonly filtersDeclared: (
    widgets: readonly FilterWidget[],
    specs: readonly FilterTypeSpec[]
  ) => RowTypedFactory<AdapterFiltersFeature>;
  readonly textFilterWidget: FilterWidget;
}

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: readonly Row[] = [
  { id: "a", name: "Ada", team: "Core" },
  { id: "b", name: "Bea", team: "Design" },
  { id: "c", name: "Cy", team: "Core" },
];

/**
 * The shared suite for what a reader sets in the filter panel: a table that
 * declares one filter type filters by it, and a checklist filters by its ticks.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function filterPanelFieldsTests(
  kit: VueFilterPanelFieldsKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
      document.body.replaceChildren();
    });
    /** Mounts the table and opens its filter panel. */
    async function open(feature: unknown) {
      const { root, unmount } = await mountTable(kit, {
        data: ROWS,
        columns: [
          { key: "name", header: "Name" },
          { key: "team", header: "Team" },
        ],
        features: [feature],
      });
      cleanup.push(unmount);
      find(root, part("filters-button")).click();
      // A checklist may stand without the frame of a field.
      await vi.waitFor(() =>
        find(document, `${part("filter-field")}, ${part("filter-checkbox")}`)
      );
      const drawn = () =>
        [...root.querySelectorAll<HTMLElement>("tbody [data-row-id]")].map(
          (row) => row.dataset.rowId
        );
      return { root, drawn };
    }

    it("filters by the one type a table declares, and names it on a chip", async () => {
      const { root, drawn } = await open(
        kit.filtersDeclared(
          [kit.textFilterWidget],
          textFilterSpecs()
        )<Row>([{ key: "name", type: "text", label: "Name" }])
      );
      const input = find<HTMLInputElement>(
        document,
        `input${part("filter-input")}, ${part("filter-input")} input`
      );
      input.value = "Bea";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await vi.waitFor(() => expect(drawn()).toEqual(["b"]));
      expect(find(root, part("chip")).textContent).toContain("Bea");
    });

    it("filters by the values ticked in a checklist, and by none again", async () => {
      const { drawn } = await open(
        kit.filters<Row>([{ key: "team", type: "checklist", label: "Team" }])
      );
      const boxes = () =>
        [...document.querySelectorAll(part("filter-checkbox"))].map(boxIn);
      expect(boxes()).toHaveLength(2);
      boxes()[0]?.click();
      await vi.waitFor(() => expect(drawn().length).toBeLessThan(ROWS.length));
      const teams = drawn().map(
        (id) => ROWS.find((row) => row.id === id)?.team
      );
      expect(new Set(teams).size).toBe(1);
      expect(drawn()).toEqual(
        ROWS.filter((row) => row.team === teams[0]).map((row) => row.id)
      );
      await settle();
      boxes()[0]?.click();
      await vi.waitFor(() => expect(drawn()).toEqual(["a", "b", "c"]));
    });
  });
}
