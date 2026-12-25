import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { resolveLabels } from "@adapttable/vue/adapter";
import type { groupingPanel, rowReorder } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared move-confirmation suite drives it. */
export interface VueMoveConfirmationKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's row-reorder factory. */
  readonly rowReorder: typeof rowReorder;
  /** The kit's grouping-panel factory. */
  readonly groupingPanel: typeof groupingPanel;
  /** Opens the list of the kit's own select, where a click on it does not. */
  readonly openList?: (trigger: HTMLElement) => void;
  /** Picks an entry of that list, where a click on it does not. */
  readonly pick?: (item: HTMLElement) => void;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
  team: string;
}

const rows: readonly Row[] = [
  { id: "a", name: "Ada", team: "Core" },
  { id: "b", name: "Bo", team: "Core" },
  { id: "c", name: "Cy", team: "Design" },
];

const part = (name: string) => `[data-adapttable-part="${name}"]`;

function required<TElement extends Element = HTMLElement>(
  selector: string
): TElement {
  const found = document.querySelector<TElement>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

async function settle(): Promise<void> {
  for (let turn = 0; turn < 4; turn++) {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/** Move the row to the other group from its move menu. */
async function chooseDestination({
  openList = (trigger) => {
    trigger.click();
  },
  pick = (item) => {
    item.click();
  },
}: VueMoveConfirmationKit): Promise<void> {
  const trigger = required(
    `[data-row-id="a"] ${part("row-move-menu-trigger")}`
  );
  if (trigger instanceof HTMLSelectElement) {
    const option = [...trigger.options].find((item) =>
      item.textContent?.includes("Design")
    );
    if (!option) throw new Error("Missing destination");
    trigger.value = option.value;
    trigger.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    return;
  }
  trigger.focus();
  openList(trigger);
  await settle();
  const item = [
    ...document.querySelectorAll<HTMLElement>(part("row-move-menu-item")),
  ].find((node) => node.textContent?.includes("Design"));
  if (!item) throw new Error("Missing destination");
  item.focus();
  pick(item);
  await settle();
}

/** The dialog that asks, wherever the kit puts its role. */
function dialogOf(confirmation: Element): Element {
  const roles = '[role="alertdialog"], [role="dialog"], dialog';
  const dialog =
    confirmation.closest(roles) ?? confirmation.querySelector(roles);
  if (!dialog) throw new Error("The confirmation has no dialog role");
  return dialog;
}

const textOf = (ids: string | null) =>
  (ids ?? "")
    .split(/\s+/)
    .filter((id) => id !== "")
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ")
    .trim();

/**
 * The shared move-confirmation suite: the dialog that asks before a row
 * changes group tells a screen reader what it asks, and moves the row only
 * once it is confirmed.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function moveConfirmationTests(
  kit: VueMoveConfirmationKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
      document.body.replaceChildren();
    });

    /** Asks to move the first row to the other group. */
    async function ask() {
      const root = document.createElement("div");
      document.body.append(root);
      const moved = vi.fn();
      const features = [
        kit.groupingPanel<Row>("team"),
        kit.rowReorder<Row>(() => undefined, {
          movePolicy: "confirm",
          onGroupMove: moved,
        }),
      ];
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: rows,
            columns: [
              { key: "name", header: "Name" },
              { key: "team", header: "Team" },
            ],
            rowKey: (row: Row) => row.id,
            urlSync: false,
            forceMobile: false,
            features,
          }),
      });
      kit.install?.(app);
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await settle();
      await chooseDestination(kit);
      const dialog = dialogOf(required(part("row-move-confirmation")));
      const answer = async (label: string) => {
        const button = [...dialog.querySelectorAll("button")].find(
          (item) => item.textContent?.trim() === label
        );
        if (!button) throw new Error(`The dialog has no ${label} button`);
        button.click();
        await settle();
      };
      return { dialog, moved, answer };
    }

    it("names and describes the dialog that asks before a row changes group", async () => {
      const { dialog, moved } = await ask();
      const name =
        textOf(dialog.getAttribute("aria-labelledby")) ||
        dialog.getAttribute("aria-label");
      expect(name).toBeTruthy();
      const description = textOf(dialog.getAttribute("aria-describedby"));
      expect(description).not.toBe("");
      expect(dialog.textContent).toContain(description);
      expect(description).not.toBe(name);
      expect(moved).not.toHaveBeenCalled();
    });

    const labels = resolveLabels(undefined);
    it("moves the row once the move is confirmed", async () => {
      const { moved, answer } = await ask();
      await answer(labels.confirmRowMove);
      expect(moved).toHaveBeenCalledOnce();
      const [row, from, to] = moved.mock.calls[0] ?? [];
      expect(row).toBe(rows[0]);
      expect([from.label, to.label]).toEqual(["Core", "Design"]);
    });

    it("leaves the row where it is when the move is cancelled", async () => {
      const { moved, answer } = await ask();
      await answer(labels.cancel);
      expect(moved).not.toHaveBeenCalled();
    });
  });
}
