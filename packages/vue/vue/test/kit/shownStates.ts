import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  columnMenu,
  densityChooser,
  rowActions,
  sidePanel,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit whose own stylesheet draws its controls. */
export interface VueShownStatesKit extends VueKitTable {
  /** The kit's column menu factory. */
  readonly columnMenu: typeof columnMenu;
  /** The kit's density chooser factory. */
  readonly densityChooser: typeof densityChooser;
  /** The kit's row actions factory. */
  readonly rowActions: typeof rowActions;
  /** The kit's side panel factory. */
  readonly sidePanel: typeof sidePanel;
  /** The kit's stylesheet. */
  readonly css: string;
  /** One choice of the density chooser. */
  readonly density: string;
  /** The kit's tab in a side panel. */
  readonly tab: string;
}

const FORCED = /@media \(forced-colors: active\)/g;

/**
 * A chosen, current or highlighted control looks different from the ones
 * beside it, and keeps a mark where the system replaces every colour.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function shownStatesTests(
  kit: VueShownStatesKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    /** Puts the kit's stylesheet on the page. */
    function dress(css: string): void {
      const sheet = document.createElement("style");
      // jsdom reads no custom properties, so their fallbacks go in here.
      sheet.textContent = css.replaceAll(/var\(--[\w-]+, (#\w+)\)/g, "$1");
      document.head.append(sheet);
      cleanup.push(() => {
        sheet.remove();
      });
    }

    /** Whether each control is outlined where the system picks the colours. */
    const marked = (controls: Iterable<Element>) =>
      Array.from(controls, (control) =>
        /solid (canvastext|highlight)/i.test(getComputedStyle(control).outline)
      );

    async function mount(props: Readonly<Record<string, unknown>>) {
      const { root, unmount } = await mountTable(kit, {
        data: Array.from({ length: 12 }, (_, at) => ({ id: `row-${at}` })),
        columns: [{ key: "id", header: "Name" }],
        ...props,
      });
      cleanup.push(unmount);
      return root;
    }

    it("shows which density is chosen", async () => {
      dress(kit.css);
      const root = await mount({ features: [kit.densityChooser()] });
      const [chosen, other] = Array.from(
        root.querySelectorAll(kit.density),
        (choice) => getComputedStyle(choice).backgroundColor
      );
      expect(chosen).toBeTruthy();
      expect(chosen).not.toBe(other);
    });

    it("marks the chosen density without colour", async () => {
      dress(kit.css.replaceAll(FORCED, "@media screen"));
      const root = await mount({ features: [kit.densityChooser()] });
      expect(marked(root.querySelectorAll(kit.density))).toEqual([true, false]);
    });

    it("marks the current page without colour", async () => {
      dress(kit.css.replaceAll(FORCED, "@media screen"));
      const root = await mount({ defaults: { limit: 5 } });
      const pages = [
        ...root.querySelectorAll(`${part("pager")} button`),
      ].filter((button) => /^\d+$/.test(button.textContent?.trim() ?? ""));
      expect(marked(pages)).toEqual([true, false, false]);
    });

    it("marks the open tab of a side panel without colour", async () => {
      dress(kit.css.replaceAll(FORCED, "@media screen"));
      const root = await mount({
        features: [
          kit.sidePanel({
            open: "one",
            onOpenChange: () => undefined,
            panels: ["one", "two"].map((key) => ({
              key,
              label: key,
              content: () => key,
            })),
          }),
        ],
      });
      expect(marked(root.querySelectorAll(kit.tab))).toEqual([true, false]);
    });

    it("marks a pinned column in the column menu without colour", async () => {
      dress(kit.css.replaceAll(FORCED, "@media screen"));
      const root = await mount({ features: [kit.columnMenu()] });
      find(root, part("column-menu-button")).click();
      await settle();
      const pin = await vi.waitFor(() =>
        find(document, part("column-menu-pin"))
      );
      expect(marked([pin])).toEqual([false]);
      pin.click();
      await settle();
      expect(marked([find(document, part("column-menu-pin"))])).toEqual([true]);
    });

    it("marks the highlighted action of a menu without colour", async () => {
      dress(kit.css.replaceAll(FORCED, "@media screen"));
      const root = await mount({
        data: [{ id: "ada" }],
        rowActionsLayout: "menu",
        features: [
          kit.rowActions(
            ["one", "two"].map((key) => ({
              key,
              label: key,
              onClick: () => undefined,
            }))
          ),
        ],
      });
      const trigger = find(root, part("row-actions-trigger"));
      trigger.focus();
      trigger.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowDown",
          code: "ArrowDown",
          bubbles: true,
          cancelable: true,
        })
      );
      await vi.waitFor(() => {
        expect(
          marked(document.querySelectorAll(part("action-button")))
        ).toEqual([true, false]);
      });
    });
  });
}
