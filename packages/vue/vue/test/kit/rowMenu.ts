import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { rowActions } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared row-menu suite drives it. */
export interface VueRowMenuKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's row-actions factory. */
  readonly rowActions: typeof rowActions;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
}

const part = (name: string) => `[data-adapttable-part="${name}"]`;
const TRASH = "🗑";
const Flag = () => h("i", { "data-flag": "" });

/**
 * The shared row-menu suite: what every Vue kit's 3-dot menu shows of a row's
 * actions.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowMenuTests(kit: VueRowMenuKit): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
      document.body.replaceChildren();
    });

    /** Mounts a one-row table and opens its row menu. */
    async function openMenu(
      actions: Parameters<typeof rowActions<Row>>[0],
      classNames: Readonly<Record<string, string>> = {}
    ) {
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: [{ id: "a", name: "Ada" }],
            columns: [{ key: "name", header: "Name" }],
            rowKey: (row: Row) => row.id,
            urlSync: false,
            forceMobile: false,
            rowActionsLayout: "menu",
            classNames,
            features: [kit.rowActions<Row>(actions)],
          }),
      });
      kit.install?.(app);
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await nextTick();
      const trigger = root.querySelector<HTMLElement>(
        part("row-actions-trigger")
      );
      if (!trigger) throw new Error("The kit drew no row menu trigger");
      const shown = () =>
        trigger.getAttribute("aria-expanded") === "true" ||
        trigger.parentElement?.hasAttribute("open") === true;
      trigger.focus();
      trigger.dispatchEvent(
        new MouseEvent("pointerdown", { bubbles: true, button: 0 })
      );
      await nextTick();
      if (!shown()) trigger.click();
      await vi.waitFor(() => {
        if (!document.querySelector(part("action-button")))
          throw new Error("The row menu did not open");
      });
      return {
        root,
        trigger,
        items: [
          ...document.querySelectorAll<HTMLElement>(part("action-button")),
        ],
      };
    }

    it("draws an action's icon before its label in the row menu", async () => {
      const { items } = await openMenu([
        { key: "delete", label: "Delete", icon: TRASH, onClick: vi.fn() },
        { key: "flag", label: "Flag", icon: Flag, onClick: vi.fn() },
        { key: "open", label: "Open", onClick: vi.fn() },
      ]);
      expect(
        items.map((item) => item.textContent?.replaceAll(/\s/g, ""))
      ).toEqual([`${TRASH}Delete`, "Flag", "Open"]);
      expect(
        items.map((item) => item.querySelector("[data-flag]") !== null)
      ).toEqual([false, true, false]);
    });
  });
}
