/**
 * A page rendered on a server that does not know the address draws the first
 * page of a table; the browser hydrates that same page, then follows its
 * address. A table drawn in the browser alone starts at its address.
 */
import { createMemoryAdapter } from "@adapttable/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type App,
  type Component,
  createApp,
  createSSRApp,
  defineComponent,
  h,
  nextTick,
} from "vue";
import { renderToString } from "vue/server-renderer";

import { urlState } from "../src/features/urlState";
import { useServerData } from "../src/source/useServerData";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  readonly id: string;
}
const rows: readonly Row[] = Array.from({ length: 6 }, (_, index) => ({
  id: String(index + 1),
}));
const defaults = { limit: 2 };

/** A table that prints its page and the ids it draws, once per render. */
function pageOf(
  kind: "data" | "source",
  drawn: string[],
  seed?: string
): Component {
  return defineComponent({
    setup() {
      const common = {
        columns: [{ key: "id" }],
        rowKey: (row: Row) => row.id,
        forceMobile: false,
      };
      const urlAdapter =
        seed === undefined ? undefined : createMemoryAdapter(seed);
      const shell =
        kind === "data"
          ? useDataTableShell<Row>({
              features: [urlState({ adapter: urlAdapter })],
              ...common,
              data: rows,
              defaults,
            })
          : useDataTableShell<Row>({
              ...common,
              source: useServerData({
                rows: rows.slice(0, 2),
                total: 6,
                defaults,
                urlAdapter,
              }),
            });
      return () => {
        const ids = shell.desktop.value.rows.map((row) => row.key).join();
        drawn.push(`${String(shell.source.value.page)}:${ids}`);
        return h("p", drawn.at(-1));
      };
    },
  });
}

describe.each(["data", "source"] as const)(
  "the first page of a table (%s)",
  (kind) => {
    const second = kind === "data" ? "2:3,4" : "2:1,2";
    const root = document.createElement("div");
    let app: App | undefined;
    let warn: ReturnType<typeof vi.spyOn>;
    let error: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    });
    afterEach(() => {
      app?.unmount();
      root.innerHTML = "";
      window.history.replaceState(null, "", "/");
      vi.restoreAllMocks();
    });

    it("hydrates as the server drew it, then follows the address", async () => {
      window.history.replaceState(null, "", "/");
      root.innerHTML = await renderToString(createSSRApp(pageOf(kind, [])));
      expect(root.textContent).toBe("1:1,2");

      window.history.replaceState(null, "", "/?page=2");
      const drawn: string[] = [];
      app = createSSRApp(pageOf(kind, drawn));
      app.mount(root);
      await nextTick();

      expect(drawn[0]).toBe("1:1,2");
      expect(warn).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
      expect(root.textContent).toBe(second);
    });

    it("hydrates the page an adapter seeded on both sides names", async () => {
      root.innerHTML = await renderToString(
        createSSRApp(pageOf(kind, [], "?page=2"))
      );
      const drawn: string[] = [];
      app = createSSRApp(pageOf(kind, drawn, "?page=2"));
      app.mount(root);
      await nextTick();

      expect(new Set(drawn)).toEqual(new Set([second]));
      expect(error).not.toHaveBeenCalled();
    });

    it("starts at its address when the browser draws it alone", async () => {
      window.history.replaceState(null, "", "/?page=2");
      const drawn: string[] = [];
      app = createApp(pageOf(kind, drawn));
      app.mount(root);
      await nextTick();

      expect(new Set(drawn)).toEqual(new Set([second]));
    });
  }
);
