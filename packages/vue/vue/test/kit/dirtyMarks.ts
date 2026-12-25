import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { cards, dirtyIndicators, editing } from "@adapttable/vue/features";
import { expect } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared dirty-mark suite drives it. */
export interface VueDirtyMarksKit {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's name, as test titles show it. */
  readonly name: string;
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's editing factory. */
  readonly editing: typeof editing;
  /** The kit's dirty-indicator factory. */
  readonly dirtyIndicators: typeof dirtyIndicators;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
}

const ROWS: readonly Row[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Grace" },
];

const all = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-adapttable-part="${name}"]`),
];

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

/** The element a part is drawn on, or a failure that names the part. */
function first(name: string): HTMLElement {
  const [element] = all(name);
  if (!element) throw new Error(`the ${name} part is not drawn`);
  return element;
}

/**
 * The shared dirty-mark suite: a change nobody has confirmed marks its row,
 * in the table and in the cards.
 */
export function dirtyMarksTests(
  kit: VueDirtyMarksKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ describe, it }) => {
    async function mount(
      save: () => Promise<void>,
      forceMobile: boolean,
      marks = true
    ): Promise<() => void> {
      const root = document.createElement("div");
      document.body.append(root);
      const features = [
        kit.editing<Row>(save),
        ...(marks ? [kit.dirtyIndicators()] : []),
      ];
      const columns = [{ key: "name", header: "Name", editable: true }];
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: ROWS,
            columns,
            rowKey: (row: Row) => row.id,
            urlSync: false,
            forceMobile,
            features: [kit.cards(), features],
          }),
      });
      kit.install?.(app);
      app.mount(root);
      await settle();
      return () => {
        app.unmount();
        root.remove();
      };
    }

    async function edit(value: string): Promise<void> {
      first("edit-cell-activate").dispatchEvent(
        new MouseEvent("dblclick", { bubbles: true })
      );
      await settle();
      const editor = first("edit-cell-editor");
      const field =
        editor instanceof HTMLInputElement
          ? editor
          : editor.querySelector<HTMLInputElement>("input");
      if (!field) throw new Error("the editor draws no input");
      field.value = value;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      field.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      await settle();
    }

    describe(`dirty marks (${kit.name})`, () => {
      for (const [element, forceMobile] of [
        ["row", false],
        ["card", true],
      ] as const) {
        const marked = () =>
          all(element).map((node) => node.hasAttribute("data-dirty"));

        it(`marks the changed ${element} until its save resolves`, async () => {
          let resolve: () => void = () => undefined;
          const saved = new Promise<void>((done) => {
            resolve = done;
          });
          const release = await mount(() => saved, forceMobile);
          try {
            expect(marked()).toEqual([false, false]);
            await edit("Augusta");
            expect(marked()).toEqual([true, false]);
            resolve();
            await settle();
            expect(marked()).toEqual([false, false]);
          } finally {
            release();
          }
        });

        it(`keeps the ${element} marked when its save fails`, async () => {
          const release = await mount(
            () => Promise.reject(new Error("Conflict")),
            forceMobile
          );
          try {
            await edit("Augusta");
            expect(marked()).toEqual([true, false]);
          } finally {
            release();
          }
        });
      }

      it("marks nothing without the feature", async () => {
        const release = await mount(
          () => new Promise<void>(() => undefined),
          false,
          false
        );
        try {
          await edit("Augusta");
          expect(document.querySelector("[data-dirty]")).toBeNull();
        } finally {
          release();
        }
      });
    });
  });
}
