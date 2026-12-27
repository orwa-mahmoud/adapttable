import { Quasar } from "quasar";
import { expect, it, vi } from "vitest";

import { find, mountTable, part, settle } from "../../vue/test/kit/harness";
import { DataTable } from "../src";
import { rowActions } from "../src/row-actions";

it("is a named menu the arrow keys move in", async () => {
  const table = await mountTable(
    { DataTable, install: (app) => app.use(Quasar) },
    {
      rowActionsLayout: "menu",
      data: [{ id: "ada", name: "Ada" }],
      columns: [{ key: "name", header: "Name" }],
      features: [
        rowActions([
          { key: "alpha", label: "Alpha", onClick: vi.fn() },
          {
            key: "blocked",
            label: "Blocked",
            onClick: vi.fn(),
            disabledReason: () => "Still in use",
          },
          { key: "beta", label: "Beta", onClick: vi.fn() },
        ]),
      ],
    }
  );
  const trigger = find(table.root, part("row-actions-trigger"));
  expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
  trigger.focus();
  trigger.click();
  const focused = () => document.activeElement?.getAttribute("aria-label");
  const press = async (key: string) => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
    );
    await settle();
  };
  await vi.waitFor(() => expect(focused()).toBe("Alpha"));
  expect(find(document, '[role="menu"]').getAttribute("aria-label")).toBe(
    trigger.getAttribute("aria-label")
  );
  await press("ArrowDown");
  expect(focused()).toBe("Beta");
  await press("ArrowDown");
  expect(focused()).toBe("Alpha");
  await press("End");
  expect(focused()).toBe("Beta");
  table.unmount();
});
