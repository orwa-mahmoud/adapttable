import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { createMemoryAdapter, type SavedView } from "@adapttable/vue";
import {
  type collapsibleColumnGroups,
  type columnMenu,
  type exportCsv,
  type filters,
  type print,
  urlState,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type Component, createApp, h, shallowRef } from "vue";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for a returned focus drives it. */
export interface VueFocusReturnedKit extends VueKitTable {
  readonly SavedViewsPanel: Component;
  readonly collapsibleColumnGroups: typeof collapsibleColumnGroups;
  readonly columnMenu: typeof columnMenu;
  readonly exportCsv: typeof exportCsv;
  readonly filters: typeof filters;
  readonly print: typeof print;
}

interface Row {
  id: string;
  name: string;
  team: string;
}
const ROWS: readonly Row[] = [
  { id: "ada", name: "Ada", team: "Core" },
  { id: "bea", name: "Bea", team: "Kits" },
];
const COLUMNS = [
  { key: "name", header: "Name" },
  { key: "team", header: "Team" },
];

/** The control a reader focuses in a part: a library may wrap its own. */
function controlOf(element: HTMLElement): HTMLElement {
  return element.matches("button")
    ? element
    : (element.querySelector<HTMLElement>("button") ?? element);
}

async function press(element: HTMLElement): Promise<void> {
  const control = controlOf(element);
  control.focus();
  expect(document.activeElement).toBe(control);
  control.click();
  await settle();
}

/** A browser takes the focus off a control that turned off; jsdom does not. */
function dropFocusIfOff(): void {
  const held = document.activeElement;
  if (held instanceof HTMLElement && held.matches(":disabled")) held.blur();
}

/** A browser never focuses a control that is off; jsdom may. */
function refuseFocusWhileOff(): () => void {
  const focus = HTMLElement.prototype.focus;
  const spy = vi
    .spyOn(HTMLElement.prototype, "focus")
    .mockImplementation(function (this: HTMLElement, options) {
      if (!this.matches(":disabled")) focus.call(this, options);
    });
  return () => spy.mockRestore();
}

const focusedPart = () =>
  document.activeElement
    ?.closest("[data-adapttable-part]")
    ?.getAttribute("data-adapttable-part");

/**
 * The keyboard comes back to a control that was off while it worked, and
 * stays beside one that turned itself off or was drawn anew.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function focusReturnedTests(
  kit: VueFocusReturnedKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(features: readonly unknown[], columns = COLUMNS) {
      const { root, unmount } = await mountTable(kit, {
        data: ROWS,
        columns,
        features,
      });
      cleanup.push(unmount);
      return root;
    }

    it("comes back to Print from the frame that printed", async () => {
      const root = await mount([
        kit.print(
          () => {
            const frame = document.createElement("iframe");
            document.body.append(frame);
            frame.focus();
            setTimeout(() => frame.remove());
          },
          { button: true }
        ),
      ]);
      await press(find(root, part("print-button")));
      expect(document.querySelector("iframe")).toBeNull();
      expect(focusedPart()).toBe("print-button");
    });

    it("comes back to Export once the file is written", async () => {
      let done = (): void => undefined;
      const root = await mount([
        kit.exportCsv<Row>({
          scope: "all",
          onExportAll: () =>
            new Promise<void>((resolve) => {
              done = resolve;
            }),
        }),
      ]);
      await press(find(root, part("export-csv-button")));
      dropFocusIfOff();
      done();
      await settle();
      expect(focusedPart()).toBe("export-csv-button");
    });

    it("stays in the filters panel once Clear all turned itself off", async () => {
      cleanup.push(refuseFocusWhileOff());
      const root = await mount([
        urlState({ adapter: createMemoryAdapter("f_name=Ada") }),
        kit.filters<Row>([{ key: "name", type: "text", label: "Name" }], {
          mode: "popover",
        }),
      ]);
      await press(find(root, part("filters-button")));
      const clear = await vi.waitFor(() =>
        find(document, part("filters-clear"))
      );
      await press(clear);
      expect(controlOf(clear).matches(":disabled")).toBe(true);
      // The kit's own focus trap may choose which control of the panel it is.
      let panel: Element | null = clear;
      while (panel && !panel.querySelector(part("filter-field")))
        panel = panel.parentElement;
      const held = document.activeElement;
      expect(panel?.contains(held)).toBe(true);
      expect(held?.matches("button,input,select")).toBe(true);
    });

    it("stays with a saved view as it moves, up to the end of the list", async () => {
      const views = shallowRef<readonly SavedView[]>(
        ["one", "two", "three"].map((name) => ({ name, search: "" }))
      );
      const ignore = () => undefined;
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h(kit.SavedViewsPanel, {
            views: views.value,
            onApply: ignore,
            onRename: ignore,
            onSetDefault: ignore,
            onRemove: ignore,
            onMove: (name: string, delta: -1 | 1) => {
              const next = [...views.value];
              const from = next.findIndex((view) => view.name === name);
              next.splice(from + delta, 0, ...next.splice(from, 1));
              views.value = next;
            },
          }),
      });
      kit.install?.(app);
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await settle();
      const button = (label: string) =>
        find(root, `button[aria-label="${label}"]`);
      const focused = () => document.activeElement?.getAttribute("aria-label");

      await press(button("Move view up: three"));
      expect(focused()).toBe("Move view up: three");
      await press(button("Move view up: three"));
      expect(views.value[0]?.name).toBe("three");
      expect(focused()).toBe("Move view down: three");
    });

    it("stays on a column's pin once the column is pinned", async () => {
      const root = await mount([kit.columnMenu()]);
      await press(find(root, part("column-menu-button")));
      const pins = document.querySelectorAll<HTMLElement>(
        part("column-menu-pin")
      );
      const pin = [...pins].find((item) =>
        controlOf(item).getAttribute("aria-label")?.endsWith("Team")
      );
      if (!pin) throw new Error("The menu has no pin for the column");
      await press(pin);
      expect(focusedPart()).toBe("column-menu-pin");
      expect(document.activeElement?.getAttribute("aria-label")).toMatch(
        /Team$/
      );
    });

    it("stays on a column group's toggle as the group folds", async () => {
      const root = await mount(
        [kit.collapsibleColumnGroups()],
        COLUMNS.map((column) => ({ ...column, group: "Person" }))
      );
      await press(find(root, part("column-group-toggle")));
      expect(focusedPart()).toBe("column-group-toggle");
      expect(document.activeElement?.isConnected).toBe(true);
    });
  });
}
