import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { StaticTableFeature } from "@adapttable/vue";
import type { fullscreen } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared fullscreen suite of the assistant drives it. */
export interface VueFullscreenAssistantKit extends VueKitTable {
  /** The kit's fullscreen factory. */
  readonly fullscreen: typeof fullscreen;
  /** The kit's assistant factory. */
  readonly tableAssistant: () => StaticTableFeature;
}

const ROWS = [{ id: "ada", name: "Ada" }];
const COLUMNS = [{ key: "name", header: "Name" }];
/** An example in the menu; a library may keep a part's name off its item. */
const EXAMPLE = `${part("assistant-examples-item")}, [role="menuitem"]`;

/** jsdom has no fullscreen: a stand-in that keeps the element it was asked for. */
function stubFullscreen(): () => void {
  let current: Element | null = null;
  const enter = (element: Element | null): Promise<void> => {
    current = element;
    document.dispatchEvent(new Event("fullscreenchange"));
    return Promise.resolve();
  };
  const stubs: readonly [object, string, PropertyDescriptor][] = [
    [document, "fullscreenEnabled", { value: true }],
    [document, "fullscreenElement", { get: () => current }],
    [document, "exitFullscreen", { value: () => enter(null) }],
    [
      Element.prototype,
      "requestFullscreen",
      {
        value(this: Element) {
          return enter(this);
        },
      },
    ],
  ];
  const before = stubs.map(([target, name]) =>
    Object.getOwnPropertyDescriptor(target, name)
  );
  for (const [target, name, descriptor] of stubs)
    Object.defineProperty(target, name, { configurable: true, ...descriptor });
  return () => {
    stubs.forEach(([target, name], index) => {
      const own = before[index];
      if (own) Object.defineProperty(target, name, own);
      else Reflect.deleteProperty(target, name);
    });
  };
}

/**
 * The browser draws nothing outside a fullscreen element, so the assistant has
 * to open inside the table it was asked from.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function assistantFullscreenTests(
  kit: VueFullscreenAssistantKit
): readonly ConformanceTest[] {
  const surfaces = {
    sheet: "assistant-sheet",
    floating: "assistant-window",
  } as const;
  return collectConformanceTests(({ it }) => {
    for (const [presentation, surface] of Object.entries(surfaces))
      it(`opens the ${presentation} assistant and its examples in a fullscreen table`, async () => {
        const restore = stubFullscreen();
        const assistant = {
          status: "ready",
          messages: [],
          draft: "",
          setDraft: vi.fn(),
          send: vi.fn(),
          stop: vi.fn(),
          suggestions: [{ id: "sum", title: "Sum the amounts" }],
          runSuggestion: vi.fn(),
        } as const;
        const props = (open: boolean) => ({
          assistant: {
            assistant,
            open,
            onOpenChange: vi.fn(),
            presentation,
          },
        });
        const table = await mountTable(kit, {
          data: ROWS,
          columns: COLUMNS,
          features: [kit.fullscreen(), kit.tableAssistant()],
          ...props(false),
        });
        try {
          find(table.root, part("fullscreen-toggle")).click();
          await settle();
          const screen = document.fullscreenElement;
          expect(screen).toBe(find(table.root, part("root")));
          await table.change(props(true));
          await vi.waitFor(() =>
            expect(screen?.contains(find(document, part(surface)))).toBe(true)
          );
          find(document, part("assistant-examples-menu")).click();
          await vi.waitFor(() =>
            expect(screen?.contains(find(document, EXAMPLE))).toBe(true)
          );
        } finally {
          await table.change(props(false));
          table.unmount();
          restore();
        }
      });
  });
}
