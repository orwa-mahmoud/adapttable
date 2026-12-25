// @vitest-environment node
import { expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { cards } from "../src/cards";
import { collapsibleColumnGroups } from "../src/columns";
import DataTable from "../src/DataTable.vue";
import { filters } from "../src/filters";
import { savedViews } from "../src/saved-views";

interface Row {
  id: string;
  name: string;
  age: number;
}

it.each([false, true])(
  "renders hinted buttons and a filter drawer on the server, mobile=%s",
  async (forceMobile) => {
    expect(typeof document).toBe("undefined");
    const app = createSSRApp(() =>
      h(DataTable<Row>, {
        data: [{ id: "a", name: "Ada", age: 36 }],
        columns: [
          {
            header: "Person",
            collapsedKey: "name",
            children: [{ key: "name" }, { key: "age" }],
          },
        ],
        rowKey: (row) => row.id,
        urlSync: false,
        forceMobile,
        features: [
          cards(),
          collapsibleColumnGroups(),
          filters<Row>([{ key: "name", type: "text" }], { mode: "drawer" }),
          savedViews({ storageKey: "server", storage: null }),
        ],
      })
    ).use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    );
    const html = await renderToString(app);
    expect(html).toContain("Ada");
    expect(html).toContain('data-adapttable-part="filters-button"');
    if (!forceMobile)
      expect(html).toContain('data-adapttable-part="column-group-toggle"');
  }
);
