import { describe, expect, it } from "vitest";
import { h, nextTick, ref } from "vue";

import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { VuesticLoadingState } from "../src/VuesticLoadingState";
import { mount, node } from "./mount";

const part = (name: string) => `[data-adapttable-part="${name}"]`;

describe("Vuestic UI loading placeholders", () => {
  it("renders semantic desktop rows with kit skeletons and host classes", async () => {
    const { root } = mount(() =>
      h(VuesticLoadingState, {
        rows: 2.9,
        columns: 3,
        mobile: false,
        classNames: {
          loadingTable: "host-table",
          loadingHeaderRow: "host-heading",
          loadingHeaderCell: "host-header-cell",
          loadingRow: "host-row",
          loadingCell: "host-cell",
          loadingLine: "host-line",
        },
      })
    );
    const table = node<HTMLTableElement>(root, part("loading-table"));
    expect(table.tagName).toBe("TABLE");
    expect(table.classList.contains("host-table")).toBe(true);
    expect(table.getAttribute("aria-hidden")).toBe("true");
    expect(table.querySelectorAll("thead .host-heading")).toHaveLength(1);
    expect(table.querySelectorAll("th.host-header-cell")).toHaveLength(3);
    expect(table.querySelectorAll("tbody tr.host-row")).toHaveLength(2);
    expect(table.querySelectorAll("td.host-cell")).toHaveLength(6);
    const lines = [...table.querySelectorAll<HTMLElement>("thead .host-line")];
    expect(lines.every((line) => line.classList.contains("va-skeleton"))).toBe(
      true
    );
    expect(
      lines.map((line) => line.style.getPropertyValue("--va-width-computed"))
    ).toEqual(["70%", "55%", "42%"]);
    expect(root.querySelector('[role="status"]')).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(table.querySelector(".va-skeleton--hidden")).toBeNull();
  });

  it("uses native cards with at most four decorative lines on mobile", () => {
    const { root } = mount(() =>
      h(VuesticLoadingState, {
        rows: 2,
        columns: 6,
        mobile: true,
        classNames: { loadingCards: "host-cards", loadingCard: "host-card" },
      })
    );
    expect(node(root, part("loading-cards")).getAttribute("aria-hidden")).toBe(
      "true"
    );
    expect(
      node(root, part("loading-cards")).classList.contains("host-cards")
    ).toBe(true);
    const drawn = [...root.querySelectorAll(part("loading-card"))];
    expect(drawn).toHaveLength(2);
    for (const card of drawn) {
      expect(card.classList.contains("va-card")).toBe(true);
      expect(card.classList.contains("host-card")).toBe(true);
      expect(card.querySelectorAll(part("loading-line"))).toHaveLength(4);
    }
  });

  it.each([-2, Number.NaN, Number.POSITIVE_INFINITY])(
    "renders no body rows for invalid count %s while retaining a minimum column",
    (rows) => {
      const { root } = mount(() =>
        h(VuesticLoadingState, {
          rows,
          columns: 0,
          mobile: false,
          classNames: {},
        })
      );
      expect(root.querySelectorAll(part("loading-row"))).toHaveLength(0);
      expect(root.querySelectorAll(part("loading-header-cell"))).toHaveLength(
        1
      );
    }
  );

  it.each([false, true])(
    "hands loading presentation back to real data mobile=%s",
    async (mobile) => {
      const loading = ref(true);
      const { root } = mount(() =>
        h(DataTable<{ id: string }>, {
          data: loading.value ? [] : [{ id: "ready" }],
          columns: [{ key: "id", header: "ID" }],
          rowKey: (row) => row.id,
          urlSync: false,
          isLoading: loading.value,
          features: [cards()],
          forceMobile: mobile,
        })
      );
      await nextTick();
      expect(
        root.querySelector(part(mobile ? "loading-cards" : "loading-table"))
      ).not.toBeNull();
      expect(root.querySelector('[data-row-id="ready"]')).toBeNull();
      loading.value = false;
      await nextTick();
      expect(
        root.querySelector(part(mobile ? "loading-cards" : "loading-table"))
      ).toBeNull();
      expect(root.querySelector('[data-row-id="ready"]')).not.toBeNull();
    }
  );
});
