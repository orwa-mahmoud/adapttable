// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { DataTable } from "../src";
import { cards } from "../src/cards";
import { collapsibleColumnGroups } from "../src/column-groups";
import { virtualize } from "../src/virtualize";
interface Row {
  id: string;
  name: string;
  score: number;
}
describe("Ark UI canonical feature entry SSR", () => {
  for (const mobile of [false, true]) {
    it(`renders the semantic table/card without a browser measurement, mobile=${mobile}`, async () => {
      expect(typeof document).toBe("undefined");
      expect(typeof window).toBe("undefined");
      const app = createSSRApp(() =>
        h(DataTable<Row>, {
          data: [{ id: "a", name: "Ada", score: 10 }],
          columns: [
            {
              header: "Person",
              collapsedKey: "name",
              children: [{ key: "name" }, { key: "score" }],
            },
          ],
          rowKey: (row) => row.id,
          forceMobile: mobile,
          urlSync: false,
          searchable: false,
          features: [
            cards(),
            collapsibleColumnGroups(),
            virtualize({ maxHeight: 240 }),
          ],
        })
      );
      const html = await renderToString(app);
      expect(html).toContain("Ada");
      expect(html).toContain(
        `data-adapttable-part="${mobile ? "card" : "table"}"`
      );
      expect(html).toContain('class="adapttable-ark-ui"');
      if (!mobile) {
        expect(html).toContain('data-adapttable-part="column-group-toggle"');
        expect(html).toContain("adapttable-ark-ui-button");
      }
    });
  }
});
