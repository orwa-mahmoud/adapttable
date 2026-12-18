import { BApp } from "bootstrap-vue-next";
import { describe, expect, it } from "vitest";
import { createSSRApp, h, nextTick, type VNode } from "vue";
import { renderToString } from "vue/server-renderer";

import DataTable from "../src/DataTable.vue";
import { mount, node } from "./mount";

interface Row {
  id: string;
  name: string;
}
const rows: Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bea" },
];
const columns = [{ key: "name", header: "Name" }];

function table(extra: Record<string, unknown> = {}) {
  return h(DataTable<Row>, {
    data: rows,
    columns,
    rowKey: (row) => row.id,
    urlSync: false,
    ...extra,
  });
}

// BootstrapVue Next's app provider, BApp, sets no locale or size, and its
// right-to-left option is page-wide: Bootstrap reads direction from the page.
// The table's own props are the way to set direction, labels and density.
function provider(
  props: { rtl?: boolean },
  extra: Record<string, unknown> = {}
) {
  return h(
    BApp,
    { ...props, noOrchestrator: true },
    {
      default: () => table(extra),
    }
  );
}

async function html(vnode: VNode): Promise<string> {
  const app = createSSRApp({ render: () => vnode });
  return renderToString(app);
}

describe("BootstrapVue Next library environment", () => {
  it("keeps English labels, the page direction and comfortable density under a provider", async () => {
    const rendered = await html(provider({ rtl: true }));
    expect(rendered).toContain("Rows per page");
    expect(rendered).toContain('data-density="comfortable"');
    expect(rendered).not.toContain('dir="rtl"');
  });

  it("leaves labels and density alone without a provider", async () => {
    const rendered = await html(table());
    expect(rendered).toContain("Rows per page");
    expect(rendered).toContain('data-density="comfortable"');
  });

  it("takes direction, labels and density from the table's own props", async () => {
    const view = mount(() =>
      provider(
        { rtl: false },
        { dir: "rtl", labels: { rowsPerPage: "Per page" }, density: "compact" }
      )
    );
    await nextTick();
    const root = node<HTMLElement>(view.root, '[data-adapttable-part="root"]');
    expect(root.getAttribute("dir")).toBe("rtl");
    expect(root.dataset.density).toBe("compact");
    expect(view.root.textContent).toContain("Per page");
  });
});
