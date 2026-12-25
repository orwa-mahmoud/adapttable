import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { h, nextTick } from "vue";
import { parse } from "vue/compiler-sfc";

import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { extraRows, pinnedSummaryRows, rowAppearance } from "../src/rows";
import { KIT_MOTION_MS, mount, node } from "./mount";

interface Row {
  id: string;
  name: string;
}
const require = createRequire(import.meta.url);
const ownedStyles = parse(
  readFileSync(require.resolve("../src/DataTable.vue"), "utf8")
).descriptor.styles;
if (
  ownedStyles.some(
    (style) =>
      style.src !== undefined ||
      style.scoped === true ||
      (style.lang !== undefined && style.lang !== "css")
  )
) {
  throw new Error(
    "Scroll ownership tests require the ordinary inline kit stylesheet."
  );
}
// BootstrapVue Next injects its own component styles into the document head as
// the components render, so only the kit's stylesheet is added here.
const css = ownedStyles.map((style) => style.content).join("\n");
let styles: HTMLStyleElement;
beforeEach(() => {
  styles = document.createElement("style");
  styles.textContent = css;
  document.head.append(styles);
});
afterEach(() => styles.remove());
const rows: Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bea" },
];
const base = {
  data: rows,
  columns: [{ key: "name" }],
  rowKey: (row: Row) => row.id,
  urlSync: false,
  searchable: false,
};
async function tick() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, KIT_MOTION_MS));
  await nextTick();
}
describe("BootstrapVue Next card scroll ownership with actual vendor CSS", () => {
  for (const mobile of [false, true]) {
    it(`leaves the prepared viewport as the only default scroll container, mobile=${mobile}`, async () => {
      const { root } = mount(() =>
        h(DataTable<Row>, {
          ...base,
          forceMobile: mobile,
          features: [
            cards(),
            pinnedSummaryRows<Row>({ bottom: [{ id: "sum", name: "Total" }] }),
            extraRows([
              { key: "note", kind: "fullWidth", render: () => "Note" },
            ]),
          ],
        })
      );
      await tick();
      const viewport = node<HTMLElement>(
        root,
        '[data-adapttable-part="scroll-box"]'
      );
      expect(getComputedStyle(viewport).overflow).toBe("auto");
      const drawn = [...viewport.querySelectorAll<HTMLElement>(".card")];
      // On a phone two rows and the total are cards; what spans the list is the
      // kit's own surface, and no scroll container either.
      expect(drawn).toHaveLength(mobile ? 3 : 1);
      if (mobile) {
        const note = node<HTMLElement>(
          root,
          '[data-adapttable-part="full-width-row"]'
        );
        expect(["", "visible"]).toContain(getComputedStyle(note).overflow);
        expect(getComputedStyle(note).padding).not.toBe("");
      }
      for (const card of drawn) {
        expect(["", "visible"]).toContain(getComputedStyle(card).overflow);
        // The desktop frame holds the table directly; a mobile card pads its
        // fields in a card body.
        if (!mobile) {
          expect(card.querySelector(".card-body")).toBeNull();
          continue;
        }
        const body = node<HTMLElement>(card, ".card-body");
        expect(["", "visible"]).toContain(getComputedStyle(body).overflow);
        // A phone card keeps the library's own body padding.
        expect(body.style.padding).toBe("");
      }
    });
  }
  it("keeps native body padding consistent for normal and summary cards", async () => {
    const { root } = mount(() =>
      h(DataTable<Row>, {
        ...base,
        forceMobile: true,
        features: [
          cards(),
          pinnedSummaryRows<Row>({ bottom: [{ id: "sum", name: "Total" }] }),
        ],
      })
    );
    await tick();
    const normal = node<HTMLElement>(root, '[data-row-id="a"]');
    const summary = node<HTMLElement>(
      root,
      '[data-adapttable-part="pinned-summary-bottom"]'
    );
    expect(Number.parseFloat(getComputedStyle(normal).padding)).toBe(0);
    expect(Number.parseFloat(getComputedStyle(summary).padding)).toBe(0);
    const [body, total] = [normal, summary].map((card) =>
      node<HTMLElement>(card, ".card-body")
    );
    expect(total?.className).toBe(body?.className);
    expect(total?.style.padding).toBe(body?.style.padding);
    expect(getComputedStyle(total!).padding).toBe(
      getComputedStyle(body!).padding
    );
  });
  it("keeps an explicit host card overflow style authoritative", async () => {
    const { root } = mount(() =>
      h(DataTable<Row>, {
        ...base,
        forceMobile: true,
        features: [
          cards(),
          rowAppearance<Row>({
            rowStyle: (row) => ({
              overflow: row.id === "a" ? "hidden" : undefined,
            }),
          }),
        ],
      })
    );
    await tick();
    expect(node<HTMLElement>(root, '[data-row-id="a"]').style.overflow).toBe(
      "hidden"
    );
    // BootstrapVue Next cards never clip, so no overflow is set unless the host
    // asks for one.
    expect(["", "visible"]).toContain(
      getComputedStyle(node(root, '[data-row-id="b"]')).overflow
    );
  });
});
