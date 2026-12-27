import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  cards,
  grouping,
  rowDetail,
  rowEditing,
  rowPinning,
  selection,
} from "@adapttable/vue/features";
import { expect } from "vitest";
import { h } from "vue";

import {
  boxIn,
  declared,
  find,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared suite for the look of a phone's list drives it. */
export interface VueCardListKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's own stylesheet. */
  readonly css: string;
  readonly grouping: typeof grouping;
  readonly rowDetail: typeof rowDetail;
  readonly rowEditing: typeof rowEditing;
  readonly rowPinning: typeof rowPinning;
  readonly selection: typeof selection;
}

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: readonly Row[] = [
  { id: "a", name: "Ada", team: "Core" },
  { id: "b", name: "Bea", team: "Core" },
];
const COLUMNS = [
  { key: "name", header: "Name" },
  { key: "team", header: "Team" },
];
/** What gives a card its box, its place and its selected look. */
const CARD_LOOK = [
  "margin-block",
  "margin-inline",
  "padding",
  "border",
  "border-radius",
  "border-color",
  "box-shadow",
  "outline",
] as const;
const SIZES = ["min-inline-size", "min-width", "width"] as const;

/**
 * The shared suite for a phone's list of cards: a pinned card looks and
 * answers as the others do, and every kind of card has targets a finger hits.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function cardListTests(kit: VueCardListKit): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount({
      features = [],
      ...props
    }: Readonly<Record<string, unknown>>) {
      const style = document.createElement("style");
      style.textContent = kit.css;
      document.head.append(style);
      cleanup.push(() => style.remove());
      const { root, unmount } = await mountTable(kit, {
        data: ROWS,
        columns: COLUMNS,
        features: [kit.cards(), features],
        forceMobile: true,
        ...props,
      });
      cleanup.push(unmount);
      const { sheet } = style;
      if (!sheet) throw new Error("The stylesheet did not load");
      return { root, sheet };
    }

    /** Whether a press 44 px wide around the control reaches it. */
    function isTarget(
      sheet: CSSStyleSheet,
      control: HTMLElement,
      card: Element
    ): boolean {
      for (
        let element: HTMLElement | null = control;
        element && element !== card;
        element = element.parentElement
      ) {
        const box = element;
        if (box.style.minWidth === "44px") return true;
        if (SIZES.some((name) => declared(sheet, box, name) === "44px"))
          return true;
        // A 16 px box with 14 px around it.
        if (declared(sheet, box, "padding") === "14px") return true;
      }
      return false;
    }

    it("draws a pinned card as it draws the others", async () => {
      const { root, sheet } = await mount({
        features: [
          kit.selection({ defaultSelectedIds: ["a", "b"] }),
          kit.rowDetail<Row>((row) => h("p", row.name)),
          kit.rowPinning({ pinnedRowIds: { top: ["a"], bottom: [] } }),
        ],
      });
      const [pinned, plain] = ["a", "b"].map((id) =>
        find(root, `${part("cards")} > [data-row-id="${id}"]`)
      );
      expect(pinned!.dataset.adapttablePart).not.toBe(
        plain!.dataset.adapttablePart
      );
      for (const name of CARD_LOOK)
        expect(declared(sheet, pinned!, name), name).toBe(
          declared(sheet, plain!, name)
        );
      // A tree's indent replaces a card's start margin, so there is none.
      expect(declared(sheet, plain!, "margin")).toBeUndefined();
      expect(declared(sheet, plain!, "margin-inline") ?? "0").toMatch(/^0\b/);
      for (const card of [pinned!, plain!]) {
        expect(isTarget(sheet, boxIn(card), card), "select").toBe(true);
        const expand = find(card, part("expand-button"));
        expect(isTarget(sheet, expand, card), "expand").toBe(true);
      }
    });

    it("makes a group's select control a target", async () => {
      const { root, sheet } = await mount({
        features: [kit.selection(), kit.grouping<Row>("team")],
      });
      const card = find(root, part("group-card"));
      expect(isTarget(sheet, boxIn(card), card)).toBe(true);
    });

    it("steps a nested group's card in, and its rows' cards with it", async () => {
      const { root } = await mount({
        features: [kit.grouping<Row>(["team", "name"])],
      });
      const step = (card: HTMLElement) => card.style.marginInlineStart;
      const [team, name] = root.querySelectorAll<HTMLElement>(
        part("group-card")
      );
      expect(step(team!)).toBe("");
      expect(step(name!)).toBe("1.25rem");
      expect(step(find(root, `${part("cards")} [data-row-id="a"]`))).toBe(
        "1.25rem"
      );
    });

    it("sets Save and Cancel apart in a card being edited", async () => {
      const { root, sheet } = await mount({
        columns: COLUMNS.map((column) => ({ ...column, editable: true })),
        features: [kit.rowEditing<Row>(() => undefined)],
      });
      find(root, part("row-edit-begin")).click();
      await settle();
      const actions = find(root, part("row-edit-actions"));
      find(actions, part("row-edit-save"));
      find(actions, part("row-edit-cancel"));
      expect(declared(sheet, actions, "gap")).toBeTruthy();
    });

    it("sets the detail apart and wraps a long label", async () => {
      const { root, sheet } = await mount({
        summaryRow: () => ({ team: "1" }),
        features: [
          kit.rowDetail<Row>((row) => h("p", row.name), {
            defaultExpandedRowIds: ["a"],
          }),
        ],
      });
      const detail = find(root, part("card-detail"));
      expect(
        declared(sheet, detail, "margin-block-start") ??
          declared(sheet, detail, "padding")
      ).toBeTruthy();
      const columns = ["[data-row-id]", part("summary-card")].map((card) => {
        const label = find(root, `${card} dl ${part("card-label")}`);
        const line = label.parentElement!;
        expect(
          declared(sheet, label, "overflow-wrap") ??
            declared(sheet, line, "overflow-wrap")
        ).toBe("anywhere");
        return declared(sheet, line, "grid-template-columns");
      });
      // The totals line up with the rows' own lines.
      expect(columns[0]).toBeTruthy();
      expect(columns[1]).toBe(columns[0]);
    });
  });
}
