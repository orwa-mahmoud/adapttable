import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { groupingPanel } from "@adapttable/vue/features";
import { expect } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for dragging a grouping drives it. */
export interface VueGroupingDragKit extends VueKitTable {
  /** The kit's grouping-panel factory. */
  readonly groupingPanel: typeof groupingPanel;
}

/** What a browser carries from the start of a drag to its drop. */
function carried() {
  const held = new Map<string, string>();
  return {
    effectAllowed: "all",
    dropEffect: "none",
    get types() {
      return [...held.keys()];
    },
    setData: (type: string, value: string) => {
      held.set(type, value);
    },
    getData: (type: string) => held.get(type) ?? "",
  };
}

/**
 * The shared suite for a reader who drags a column in the grouping panel: it
 * moves to where it is dropped, and dropped on the remove target it leaves.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function groupingDragTests(
  kit: VueGroupingDragKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    /** Groups by team, then grade, and starts dragging one of the two. */
    async function drag(name: string) {
      const { root, unmount } = await mountTable(kit, {
        data: [
          { id: "a", team: "Core", grade: "Senior" },
          { id: "b", team: "Design", grade: "Junior" },
        ],
        columns: [
          { key: "id", header: "Id" },
          { key: "team", header: "Team" },
          { key: "grade", header: "Grade" },
        ],
        features: [kit.groupingPanel(["team", "grade"])],
      });
      cleanup.push(unmount);
      const handles = () => [
        ...root.querySelectorAll<HTMLElement>(part("grouping-chip-handle")),
      ];
      /** The columns the table groups by, outermost first. */
      const order = () =>
        handles().map((handle) =>
          handle.textContent?.includes("Team") ? "team" : "grade"
        );
      expect(order()).toEqual(["team", "grade"]);
      const handle = handles().find((item) => item.textContent?.includes(name));
      if (!handle) throw new Error(`Missing the ${name} grouping`);
      const dataTransfer = carried();
      const send = async (target: Element, type: string) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, "dataTransfer", { value: dataTransfer });
        target.dispatchEvent(event);
        await settle();
        return event.defaultPrevented;
      };
      expect(root.querySelector(part("grouping-remove-zone"))).toBeNull();
      await send(handle, "dragstart");
      return { root, handle, order, send };
    }

    it("takes a column out of the grouping when it is dropped on the remove target", async () => {
      const { root, order, send } = await drag("Team");
      const zone = () => find(root, part("grouping-remove-zone"));
      expect(zone().textContent?.trim()).not.toBe("");
      expect(zone().hasAttribute("data-active")).toBe(false);
      await send(zone(), "dragenter");
      expect(zone().hasAttribute("data-active")).toBe(true);
      // A target that does not take the dragover is never dropped on.
      expect(await send(zone(), "dragover")).toBe(true);
      await send(zone(), "drop");
      expect(order()).toEqual(["grade"]);
      expect(root.querySelector(part("grouping-remove-zone"))).toBeNull();
    });

    it("moves a column to the place it is dropped at", async () => {
      const { root, order, send } = await drag("Grade");
      const first = () => find(root, part("grouping-drop-zone"));
      expect(first().hasAttribute("data-dragging")).toBe(true);
      await send(first(), "dragenter");
      expect(first().hasAttribute("data-active")).toBe(true);
      expect(await send(first(), "dragover")).toBe(true);
      await send(first(), "drop");
      expect(order()).toEqual(["grade", "team"]);
      expect(first().hasAttribute("data-dragging")).toBe(false);
    });

    it("leaves the grouping as it was when the drag ends elsewhere", async () => {
      const { root, handle, order, send } = await drag("Team");
      await send(handle, "dragend");
      expect(root.querySelector(part("grouping-remove-zone"))).toBeNull();
      expect(order()).toEqual(["team", "grade"]);
    });
  });
}
