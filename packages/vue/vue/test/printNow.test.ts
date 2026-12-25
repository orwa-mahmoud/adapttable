import { afterEach, expect, it } from "vitest";
import { createApp, h, nextTick } from "vue";

import { DataTable } from "../../adapter-vue-unstyled/src";
import { cards } from "../src/features/cards";
import { virtualize } from "../src/specialized/virtualize";

const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
});

const ROWS = Array.from({ length: 200 }, (_, index) => ({
  id: String(index),
}));

it.each([
  ["rows", false],
  ["cards", true],
])(
  "has all %s of a windowed table on the page when a script's print reads it",
  async (_what, forceMobile) => {
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp({
      render: () =>
        h(DataTable<{ id: string }>, {
          data: ROWS,
          columns: [{ key: "id" }],
          rowKey: (row) => row.id,
          urlSync: false,
          forceMobile,
          paginationMode: "infinite",
          defaults: { limit: ROWS.length },
          features: [cards(), virtualize({ maxHeight: 400 })],
        }),
    });
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
    });
    const drawn = () => root.querySelectorAll("[data-row-id]").length;
    await nextTick();
    await nextTick();
    expect(drawn()).toBeLessThan(ROWS.length);

    // `window.print()` returns to its caller only after the page was read.
    window.dispatchEvent(new Event("beforeprint"));
    expect(drawn()).toBe(ROWS.length);
    // The draws Vue had queued find nothing left to do.
    await nextTick();
    expect(drawn()).toBe(ROWS.length);

    window.dispatchEvent(new Event("afterprint"));
    await nextTick();
    expect(drawn()).toBeLessThan(ROWS.length);
  }
);
