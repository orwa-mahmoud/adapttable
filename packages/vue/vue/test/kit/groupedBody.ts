import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  cards,
  grouping,
  pinnedSummaryRows,
  selection,
} from "@adapttable/vue/features";
import { expect } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared grouped-body suite drives it. */
export interface VueGroupedBodyKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's grouping factory. */
  readonly grouping: typeof grouping;
  /** The kit's pinned-summary-rows factory. */
  readonly pinnedSummaryRows: typeof pinnedSummaryRows;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
}

interface Row {
  id: string;
  name: string;
  team: string;
  score: number;
}

const ROWS: readonly Row[] = [
  { id: "a", name: "Ada", team: "Core", score: 1 },
  { id: "e", name: "Edsger", team: "Core", score: 2 },
  { id: "g", name: "Grace", team: "Core", score: 4 },
  { id: "l", name: "Linus", team: "Kits", score: 8 },
];
const COLUMNS = [
  { key: "name", header: "Name" },
  { key: "score", header: "Score" },
];
const total = (rows: readonly Row[]) =>
  rows.reduce((sum, row) => sum + row.score, 0);

const texts = (root: ParentNode, name: string) =>
  [...root.querySelectorAll<HTMLElement>(part(name))].map((element) =>
    element.textContent.trim()
  );

/**
 * The shared grouped-body suite: a group's footer, its "more" button, the
 * totals of the table and the pinned total rows, in a table and on a phone.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function groupedBodyTests(
  kit: VueGroupedBodyKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(props: Readonly<Record<string, unknown>>) {
      const { root, unmount } = await mountTable(kit, {
        data: ROWS,
        columns: COLUMNS,
        ...props,
      });
      cleanup.push(unmount);
      return root;
    }

    for (const mobile of [false, true]) {
      const where = mobile ? "on a phone" : "in a table";

      it(`closes each group with its own totals ${where}`, async () => {
        const root = await mount({
          forceMobile: mobile,
          features: [
            kit.cards(),
            kit.grouping<Row>("team", {
              groupFooters: true,
              groupAggregates: (rows) => ({ score: total(rows) }),
            }),
          ],
        });
        const footers = texts(
          root,
          mobile ? "group-footer-card" : "group-footer-row"
        );
        expect(footers).toHaveLength(2);
        expect(footers[0]).toContain("7");
        expect(footers[1]).toContain("8");
      });

      it(`shows the rest of a group, and the rest of the groups, on request ${where}`, async () => {
        const root = await mount({
          forceMobile: mobile,
          features: [
            kit.cards(),
            kit.grouping<Row>("team", {
              groupPageSize: 1,
              groupRowPageSize: 2,
            }),
          ],
        });
        const names = () =>
          [...root.querySelectorAll<HTMLElement>("[data-row-id]")].map(
            (row) => row.dataset.rowId
          );
        expect(names()).toEqual(["a", "e"]);
        find(root, `button${part("group-more")}`).click();
        await settle();
        expect(names()).toEqual(["a", "e", "g"]);
        find(root, `button${part("group-more")}`).click();
        await settle();
        expect(names()).toEqual(["a", "e", "g", "l"]);
        expect(root.querySelector(part("group-more"))).toBeNull();
      });

      it(`draws the table's totals after its rows ${where}`, async () => {
        const root = await mount({
          features: [kit.cards()],
          forceMobile: mobile,
          summaryRow: (rows: readonly Row[]) => ({ score: total(rows) }),
        });
        const summary = find(root, part(mobile ? "summary-card" : "summary"));
        expect(summary.textContent).toContain("15");
        const last = [...root.querySelectorAll("[data-row-id]")].at(-1);
        expect(
          Boolean(
            last &&
            last.compareDocumentPosition(summary) &
              Node.DOCUMENT_POSITION_FOLLOWING
          )
        ).toBe(true);
      });

      it(`draws pinned total rows nobody can select ${where}`, async () => {
        const root = await mount({
          forceMobile: mobile,
          features: [
            kit.cards(),
            kit.selection(),
            kit.pinnedSummaryRows<Row>({
              top: [{ id: "best", name: "Best", team: "", score: 8 }],
              bottom: [{ id: "all", name: "All", team: "", score: 15 }],
            }),
          ],
        });
        for (const [edge, name] of [
          ["top", "Best"],
          ["bottom", "All"],
        ]) {
          const row = find(root, part(`pinned-summary-${edge}`));
          expect(row.textContent).toContain(name);
          expect(
            row.querySelector('input[type="checkbox"], [role="checkbox"]')
          ).toBeNull();
        }
      });
    }
  });
}
