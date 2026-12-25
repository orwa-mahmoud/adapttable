import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { commandPalette, contextMenu } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for its command surfaces drives it. */
export interface VueCommandSurfacesKit extends VueKitTable {
  readonly commandPalette: typeof commandPalette;
  readonly contextMenu: typeof contextMenu;
}

interface Row {
  id: string;
  name: string;
}

const TABLE = {
  data: [{ id: "a", name: "Ada" }],
  columns: [{ key: "name", header: "Name" }],
};

/**
 * The shared suite for a kit's command palette and right-click menu: what they
 * say when nothing matches, and which command they mark as destructive.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function commandSurfacesTests(
  kit: VueCommandSurfacesKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
      document.body.replaceChildren();
    });

    it("says that no command matches what is typed in the palette", async () => {
      const { root, unmount } = await mountTable(kit, {
        ...TABLE,
        features: [
          kit.commandPalette({
            button: true,
            commands: [{ key: "print", label: "Print", onSelect: vi.fn() }],
          }),
        ],
      });
      cleanup.push(unmount);
      find(root, part("command-palette-button")).click();
      await vi.waitFor(() => find(document, part("command-item")));
      const input = find<HTMLInputElement>(
        document,
        `input${part("command-input")}, ${part("command-input")} input`
      );
      input.value = "zzzz";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await vi.waitFor(() =>
        expect(find(document, part("command-empty")).textContent).toContain(
          "No matching command"
        )
      );
      expect(document.querySelector(part("command-item"))).toBeNull();
    });

    it("marks the destructive command of a right-click menu, and no other", async () => {
      const { root, unmount } = await mountTable(kit, {
        ...TABLE,
        features: [
          kit.contextMenu<Row>({
            items: () => [
              { key: "open", label: "Open row", onSelect: vi.fn() },
              {
                key: "delete",
                label: "Delete row",
                danger: true,
                onSelect: vi.fn(),
              },
            ],
          }),
        ],
      });
      cleanup.push(unmount);
      find(root, part("cell")).dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: 30,
          clientY: 45,
        })
      );
      const items = () => [
        ...document.querySelectorAll<HTMLElement>(part("context-menu-item")),
      ];
      await vi.waitFor(() => expect(items().length).toBeGreaterThan(1));
      await settle();
      const marked = items().filter(
        (item) =>
          item.matches("[data-danger]") ||
          item.querySelector("[data-danger]") !== null
      );
      expect(marked.map((item) => item.textContent?.trim())).toEqual([
        "Delete row",
      ]);
    });
  });
}
