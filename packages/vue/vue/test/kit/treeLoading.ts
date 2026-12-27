import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { tree } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for branches that load drives it. */
export interface VueTreeLoadingKit extends VueKitTable {
  /** The kit's tree factory. */
  readonly tree: typeof tree;
}

interface Row {
  id: string;
  children?: readonly Row[];
}

/**
 * A branch whose rows are fetched as it opens says so on its control, closes
 * when the fetch fails, and asks again on the next press.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function treeLoadingTests(
  kit: VueTreeLoadingKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount() {
      const answers: { resolve: () => void; reject: () => void }[] = [];
      const onLoadChildren = vi.fn(
        () =>
          new Promise<void>((resolve, reject) => {
            answers.push({
              resolve,
              reject: () => {
                reject(new Error("offline"));
              },
            });
          })
      );
      const { root, change, unmount } = await mountTable(kit, {
        data: [{ id: "src" }, { id: "docs" }],
        columns: [{ key: "id", header: "Name" }],
        features: [
          kit.tree<Row>({
            getChildren: (row) => row.children,
            hasChildren: (row) => row.id === "src",
            onLoadChildren,
          }),
        ],
      });
      cleanup.push(unmount);
      const toggle = () => find(root, part("tree-toggle"));
      const press = async () => {
        toggle().click();
        await settle();
      };
      return { root, change, answers, onLoadChildren, toggle, press };
    }

    it("marks the control while the rows load, over a refresh too", async () => {
      const { root, change, answers, toggle, press } = await mount();
      expect(toggle().hasAttribute("data-loading")).toBe(false);
      await press();
      expect(toggle().getAttribute("data-loading")).toBe("");
      expect(toggle().getAttribute("aria-busy")).toBe("true");
      await change({ data: [{ id: "docs" }, { id: "src" }] });
      expect(toggle().getAttribute("data-loading")).toBe("");
      await change({
        data: [{ id: "docs" }, { id: "src", children: [{ id: "lib" }] }],
      });
      answers[0]?.resolve();
      await settle();
      expect(toggle().hasAttribute("data-loading")).toBe(false);
      expect(root.querySelector('[data-row-id="lib"]')).not.toBeNull();
    });

    it("closes a branch that failed, and asks again", async () => {
      const { answers, onLoadChildren, toggle, press } = await mount();
      await press();
      answers[0]?.reject();
      await settle();
      expect(toggle().getAttribute("aria-expanded")).toBe("false");
      expect(toggle().hasAttribute("data-loading")).toBe(false);
      await press();
      expect(onLoadChildren).toHaveBeenCalledTimes(2);
      expect(toggle().getAttribute("data-loading")).toBe("");
    });
  });
}
