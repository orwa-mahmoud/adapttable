// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { grouping } from "../src/grouping";
import { rowDetail } from "../src/row-detail";
import { selection } from "../src/selection";
import { tree } from "../src/tree";
interface Row {
  id: string;
  name: string;
  team: string;
  parent?: string;
}
function seeded(app: ReturnType<typeof createSSRApp>) {
  return app;
}
describe("Vuestic UI hierarchy Node SSR", () => {
  for (const mobile of [false, true]) {
    it(`isolates server request rows and expansion, mobile=${mobile}`, async () => {
      expect(typeof window).toBe("undefined");
      expect(typeof document).toBe("undefined");
      const render = (name: string) =>
        renderToString(
          seeded(
            createSSRApp(() =>
              h(DataTable<Row>, {
                data: [
                  { id: "a", team: name, name: `${name} parent` },
                  { id: "b", team: name, name: `${name} child`, parent: "a" },
                ],
                columns: [{ key: "name" }, { key: "team" }],
                rowKey: (row) => row.id,
                urlSync: false,
                forceMobile: mobile,
                features: [
                  cards(),
                  tree<Row>({
                    getParentId: (row) => row.parent,
                    defaultExpandedIds: ["a"],
                  }),
                  rowDetail<Row>((row) => h("p", `Details ${row.name}`), {
                    defaultExpandedRowIds: ["a"],
                  }),
                ],
              })
            )
          )
        );
      const [first, second] = await Promise.all([
        render("FIRST"),
        render("SECOND"),
      ]);
      expect(first).toContain("FIRST child");
      expect(first).toContain("Details FIRST parent");
      expect(first).not.toContain("SECOND");
      expect(second).not.toContain("FIRST");
      expect(second).toContain('data-adapttable-part="tree-toggle"');
      expect(second).toContain("va-button");
      expect(second).toContain("va-card");
    });
  }
  it("serializes localized kit group controls without calling the host", async () => {
    const update = vi.fn();
    const html = await renderToString(
      seeded(
        createSSRApp(() =>
          h(DataTable<Row>, {
            data: [
              { id: "a", name: "Ada", team: "Core" },
              { id: "b", name: "Bea", team: "Core" },
            ],
            columns: [{ key: "name" }, { key: "team" }],
            rowKey: (row) => row.id,
            urlSync: false,
            dir: "rtl",
            labels: {
              collapseGroup: "Collapse localized",
              selectAll: "Select all localized",
              selectRow: "Select localized",
            },
            features: [
              selection({ onSelectionChange: update, selectedIds: ["a"] }),
              grouping("team"),
            ],
          })
        )
      )
    );
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("Collapse localized: Core");
    expect(html).toContain('aria-label="Select all localized: Core"');
    expect(html).toMatch(
      /<div[^>]*class="[^"]*va-checkbox[^"]*"[^>]*data-adapttable-part="group-select"/
    );
    // Vuestic UI server-renders a mixed box as its indeterminate host; the
    // spoken "mixed" state is set on the native input at mount.
    expect(html).toContain("va-checkbox--indeterminate");
    expect(update).not.toHaveBeenCalled();
  });
});
