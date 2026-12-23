import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  bulkActions,
  rowActions,
  selection,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared row-menu suite drives it. */
export interface VueRowMenuKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's row-actions factory. */
  readonly rowActions: typeof rowActions;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
  /** The kit's bulk-actions factory. */
  readonly bulkActions: typeof bulkActions;
  /** Matches a control in the kit's own danger look. */
  readonly danger: string;
  /** The kit's menu part is its open list, not an element round the button. */
  readonly menuIsList?: boolean;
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

/** One action per colour word the kits read as destructive, and two that are not. */
const COLOURED = [
  { key: "red", label: "Red", color: "red", onClick: vi.fn() },
  { key: "danger", label: "Danger", color: "danger", onClick: vi.fn() },
  { key: "error", label: "Error", color: "error", onClick: vi.fn() },
  { key: "blue", label: "Blue", color: "blue", onClick: vi.fn() },
  { key: "plain", label: "Plain", onClick: vi.fn() },
];
const DANGEROUS = [true, true, true, false, false];

/**
 * The shared row-menu suite: what every Vue kit shows of a row's actions, in
 * the 3-dot menu and beside it.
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

    /** Mounts a one-row table. */
    async function mount(props: Readonly<Record<string, unknown>>) {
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
            ...props,
          }),
      });
      kit.install?.(app);
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await nextTick();
      return root;
    }

    /** Mounts a one-row table and opens its row menu. */
    async function openMenu(
      actions: Parameters<typeof rowActions<Row>>[0],
      classNames: Readonly<Record<string, string>> = {}
    ) {
      const root = await mount({
        rowActionsLayout: "menu",
        classNames,
        features: [kit.rowActions<Row>(actions)],
      });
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

    const only = (root: HTMLElement, name: string) => {
      const [found, ...others] = root.ownerDocument.querySelectorAll(
        part(name)
      );
      expect(others).toEqual([]);
      return found;
    };
    const HOST = { rowActionsMenu: "host-menu", rowActionsList: "host-list" };
    const OPEN = [{ key: "open", label: "Open", onClick: vi.fn() }];

    if (kit.menuIsList)
      it("puts the menu's class and the list's on the open list", async () => {
        const { root, trigger, items } = await openMenu(OPEN, HOST);
        const list = only(root, "row-actions-menu");
        expect(list?.classList.contains("host-menu")).toBe(true);
        expect(list?.classList.contains("host-list")).toBe(true);
        expect(items.every((item) => list?.contains(item))).toBe(true);
        expect(list?.contains(trigger)).toBe(false);
      });
    else
      it("puts the menu's class round its trigger and the list's on the open list", async () => {
        const { root, trigger, items } = await openMenu(OPEN, HOST);
        const menu = only(root, "row-actions-menu");
        const list = only(root, "row-actions-list");
        expect(menu?.classList.contains("host-menu")).toBe(true);
        expect(menu?.contains(trigger)).toBe(true);
        expect(list?.classList.contains("host-list")).toBe(true);
        expect(items.every((item) => list?.contains(item))).toBe(true);
        expect(list?.contains(trigger)).toBe(false);
      });

    it("hands focus back to the menu's button when an action is chosen", async () => {
      const run = vi.fn();
      const { trigger, items } = await openMenu([
        { key: "open", label: "Open", onClick: run },
      ]);
      items[0]?.focus();
      items[0]?.click();
      await vi.waitFor(() => {
        expect(run).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(trigger);
      });
    });

    it("says in the row menu why an action is blocked", async () => {
      const { items } = await openMenu([
        {
          key: "archive",
          label: "Archive",
          onClick: vi.fn(),
          disabledReason: () => "Still in use",
        },
        { key: "open", label: "Open", onClick: vi.fn() },
      ]);
      const says = (item: HTMLElement) =>
        item.title === "Still in use" ||
        item.textContent?.includes("Still in use") === true;
      expect(items.map(says)).toEqual([true, false]);
      expect(items.map((item) => item.getAttribute("aria-label"))).toEqual([
        "Archive",
        "Open",
      ]);
    });

    const dangerous = (elements: readonly Element[]) =>
      elements.map(
        (element) =>
          element.matches(kit.danger) ||
          element.querySelector(kit.danger) !== null
      );

    it("draws a destructive action in the kit's danger look, in the menu", async () => {
      const { items } = await openMenu(COLOURED);
      expect(dangerous(items)).toEqual(DANGEROUS);
    });

    it("draws a destructive action in the kit's danger look, in the row", async () => {
      const root = await mount({ features: [kit.rowActions<Row>(COLOURED)] });
      expect(
        dangerous([...root.querySelectorAll(part("action-button"))])
      ).toEqual(DANGEROUS);
    });

    it("draws a bulk action's icon and its danger look", async () => {
      const root = await mount({
        features: [
          kit.selection({ defaultSelectedIds: ["a"] }),
          kit.bulkActions(
            COLOURED.map((action) => ({ ...action, icon: h(Flag) }))
          ),
        ],
      });
      const buttons = [...root.querySelectorAll(part("bulk-button"))];
      expect(dangerous(buttons)).toEqual(DANGEROUS);
      expect(
        buttons.map((button) => button.querySelector("[data-flag]") !== null)
      ).toEqual([true, true, true, true, true]);
    });
  });
}
