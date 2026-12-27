import { expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString, type SSRContext } from "vue/server-renderer";

import { collapsibleColumnGroups, resizableColumns } from "../src/columns";
import DataTable from "../src/DataTable.vue";
import { KIT_MOTION_MS, node } from "./mount";
import { installSsrTeleports } from "./ssr-teleports";
interface Row {
  id: string;
  name: string;
  age: number;
}
function app() {
  const result = createSSRApp(() =>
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
      forceMobile: false,
      searchable: false,
      defaultColumnLayout: { collapsedGroups: ["Person"] },
      features: [collapsibleColumnGroups(), resizableColumns()],
    })
  );
  return result;
}
it("hydrates the same native group button and resize handle", async () => {
  const context: SSRContext = {};
  const root = document.createElement("div");
  root.innerHTML = await renderToString(app(), context);
  const cleanup = installSsrTeleports(context);
  document.body.append(root);
  const toggle = node<HTMLButtonElement>(
    root,
    '[data-adapttable-part="column-group-toggle"]'
  );
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  const handle = node(root, '[data-adapttable-part="resize-handle"]');
  const client = app();
  const warnings: string[] = [];
  client.config.warnHandler = (message) => warnings.push(message);
  const errors = vi.spyOn(console, "error");
  try {
    client.mount(root);
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, KIT_MOTION_MS));
    await nextTick();
    expect(node(root, '[data-adapttable-part="column-group-toggle"]')).toBe(
      toggle
    );
    expect(
      node<HTMLButtonElement>(
        root,
        '[data-adapttable-part="resize-handle"]'
      ).classList.contains("btn")
    ).toBe(true);
    expect(node(root, '[data-adapttable-part="resize-handle"]')).toBe(handle);
    toggle.focus();
    toggle.click();
    await nextTick();
    expect(node(root, '[data-adapttable-part="column-group-toggle"]')).toBe(
      toggle
    );
    expect(document.activeElement).toBe(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(root.querySelectorAll("tbody td")).toHaveLength(2);
    expect(warnings).toEqual([]);
    expect(errors).not.toHaveBeenCalled();
  } finally {
    client.unmount();
    root.remove();
    cleanup();
  }
});
