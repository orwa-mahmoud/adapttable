import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { filters, headerFilters } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import {
  find,
  type MountedTable,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared empty-under-header suite drives it. */
export interface VueEmptyUnderHeaderKit extends VueKitTable {
  /** The kit's filters factory. */
  readonly filters: typeof filters;
  /** The kit's header-filters factory. */
  readonly headerFilters: typeof headerFilters;
}

interface Row {
  id: string;
  name: string;
  amount: number;
}

const ROWS: readonly Row[] = [
  { id: "ada", name: "Ada", amount: 4 },
  { id: "bea", name: "Bea", amount: 6 },
];
const COLUMNS = [
  { key: "name", header: "Name" },
  { key: "amount", header: "Amount" },
];
const FIELD = `${part("filter-header-cell")} :is(input${part("filter-input")}, ${part("filter-input")} input)`;

/** How long an opened overlay takes to move the focus into itself. */
const OVERLAY_FOCUS_MS = 50;

/** A total that needs a row, as a host may write it. */
const largest = (rows: readonly Row[]) => ({
  amount: rows.reduce((a, b) => (a.amount > b.amount ? a : b)).id,
});

const rowIds = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>("tbody [data-row-id]")].map(
    (row) => row.dataset.rowId
  );

async function type(field: HTMLInputElement, value: string): Promise<void> {
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
}

/**
 * The shared empty-under-header suite: what stays of the table when a header
 * filter matches no row.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function emptyUnderHeaderTests(
  kit: VueEmptyUnderHeaderKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(
      props: Readonly<Record<string, unknown>> = {}
    ): Promise<MountedTable> {
      const table = await mountTable(kit, {
        data: ROWS,
        columns: COLUMNS,
        summaryRow: largest,
        features: [
          kit.filters([{ key: "name", type: "text", label: "Name" }]),
          kit.headerFilters(),
        ],
        ...props,
      });
      cleanup.push(table.unmount);
      return table;
    }

    async function openField(root: ParentNode): Promise<HTMLInputElement> {
      find(root, part("filter-header-trigger")).click();
      return vi.waitFor(() => find<HTMLInputElement>(document, FIELD));
    }

    it("keeps the header, the field and the focus while a header filter's rows go and come back", async () => {
      const { root } = await mount();
      const thead = find(root, "thead");
      const field = await openField(root);
      await new Promise((resolve) => setTimeout(resolve, OVERLAY_FOCUS_MS));
      field.focus();

      await type(field, "zzz");
      expect(rowIds(root)).toEqual([]);
      expect(root.querySelectorAll(part("empty"))).toHaveLength(1);
      expect(root.querySelectorAll(part("empty-clear"))).toHaveLength(1);
      expect(root.querySelector("tfoot")).toBeNull();
      expect(root.querySelector("thead")).toBe(thead);
      expect(document.querySelector(FIELD)).toBe(field);
      expect(field.isConnected).toBe(true);
      expect(document.activeElement).toBe(field);

      await type(field, "Ada");
      expect(rowIds(root)).toEqual(["ada"]);
      expect(root.querySelector(part("empty"))).toBeNull();
      expect(root.querySelector("thead")).toBe(thead);
      expect(document.querySelector(FIELD)).toBe(field);
      expect(document.activeElement).toBe(field);
    });

    it("brings the rows back from the empty view's own button under the header", async () => {
      const { root } = await mount();
      await type(await openField(root), "zzz");
      find(root, part("empty-clear")).click();
      await settle();
      expect(rowIds(root)).toEqual(["ada", "bea"]);
      expect(root.querySelector(part("empty"))).toBeNull();
    });

    it("shows the empty view alone when the table has no rows at all", async () => {
      const { root } = await mount({ data: [] });
      expect(root.querySelectorAll(part("empty"))).toHaveLength(1);
      expect(root.querySelector("thead")).toBeNull();
    });

    it.each<[string, Record<string, unknown>]>([
      ["without header filters", { features: [] }],
      ["on cards", { forceMobile: true }],
    ])("shows the empty view alone %s", async (_where, props) => {
      const { root } = await mount({
        ...props,
        defaults: { search: "zzz" },
      });
      expect(root.querySelectorAll(part("empty"))).toHaveLength(1);
      expect(root.querySelector("thead")).toBeNull();
    });
  });
}
