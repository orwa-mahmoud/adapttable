import { createMemoryAdapter } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import {
  type cards,
  type filters,
  type savedViews,
  urlState,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { h } from "vue";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for the app's own controls drives it. */
export interface VueHostControlsKit extends VueKitTable {
  /** The kit's `search`. */
  readonly search: ReturnType<typeof createAdapterSearchFeature>;
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's filters factory. */
  readonly filters: typeof filters;
  /** The kit's saved-views factory. */
  readonly savedViews: typeof savedViews;
}

const NAMES = ["Ada", "Grace"];
const ROWS = NAMES.map((name) => ({ id: name, name }));
const COLUMNS = [{ key: "name", header: "Name" }];
const KEY = "team-views";

const rowIds = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>("[data-row-id]")].map(
    (row) => row.dataset.rowId
  );
const texts = (name: string) =>
  [...document.querySelectorAll(part(name))].map((element) =>
    element.textContent?.trim()
  );
/** Lets a library's popover open or close, which some do in steps. */
const popover = async () => {
  await new Promise((resolve) => setTimeout(resolve, 60));
  await settle();
};
/** The button of a part, which a library may draw inside it. */
const press = async (name: string) => {
  const element = find(document, part(name));
  (element.querySelector("button") ?? element).click();
  await popover();
};
const pressNamed = async (name: string) => {
  find(document, `button[aria-label="${name}"]`).click();
  await popover();
};

/** A browser storage a test can read back. */
function memoryStorage(views: readonly object[]) {
  const store = new Map([[KEY, JSON.stringify(views)]]);
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    names: () =>
      (JSON.parse(store.get(KEY) ?? "[]") as { name: string }[]).map(
        (view) => view.name
      ),
  };
}

/**
 * The shared suite for what the app and the reader put in the toolbar: the
 * app's own controls and chips, and the views the reader saves.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function hostControlTests(
  kit: VueHostControlsKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(
      props: Readonly<Record<string, unknown>>,
      slots?: Parameters<typeof mountTable>[2]
    ) {
      const table = await mountTable(
        kit,
        { data: ROWS, columns: COLUMNS, ...props },
        slots
      );
      cleanup.push(table.unmount);
      return table.root;
    }

    for (const forceMobile of [false, true])
      it(`puts the app's own controls at both ends of the toolbar on a ${forceMobile ? "phone" : "desktop"}`, async () => {
        const root = await mount(
          { features: [kit.cards(), kit.search()], forceMobile },
          {
            toolbarStart: () => h("app-back", "Back"),
            toolbarEnd: () => h("app-help", "Help"),
          }
        );
        const toolbar = find(root, part("toolbar"));
        const search = find(toolbar, "input");
        const after = (first: Element, next: Element) =>
          first.compareDocumentPosition(next) &
          Node.DOCUMENT_POSITION_FOLLOWING;
        expect(after(find(toolbar, "app-back"), search)).toBeTruthy();
        expect(after(search, find(toolbar, "app-help"))).toBeTruthy();
      });

    it("draws the app's chip beside the filters', in the app's words, and takes each away", async () => {
      const onRemove = vi.fn();
      const root = await mount({
        features: [
          urlState({ adapter: createMemoryAdapter("f_name=Ada") }),
          kit.filters([{ key: "name", type: "text", label: "Name" }], {
            extraChips: [{ key: "mine", label: "Only mine", onRemove }],
            filterLabels: { name: (value) => `Called ${String(value)}` },
          }),
        ],
      });
      const [filter, own] = texts("chip");
      expect(filter).toContain("Called Ada");
      expect(own).toContain("Only mine");
      expect(rowIds(root)).toEqual(["Ada"]);

      await pressNamed("Remove filter: Only mine");
      expect(onRemove).toHaveBeenCalledOnce();
      expect(rowIds(root)).toEqual(["Ada"]);

      await pressNamed("Remove filter: Called Ada");
      expect(rowIds(root)).toEqual(NAMES);
      expect(texts("chip")[0]).toContain("Only mine");
    });

    it("saves what the reader sees as a view and brings it back", async () => {
      const storage = memoryStorage([]);
      const urlAdapter = createMemoryAdapter("q=Ada");
      const root = await mount({
        features: [
          urlState({ adapter: urlAdapter }),
          kit.savedViews({ storageKey: KEY, storage }),
        ],
      });
      expect(rowIds(root)).toEqual(["Ada"]);
      await press("views-button");
      const field = find<HTMLInputElement>(
        document,
        `input${part("views-input")}, ${part("views-input")} input`
      );
      field.value = "Mine";
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      await press("views-save");
      expect(storage.names()).toEqual(["Mine"]);
      expect(texts("views-item")).toEqual(["Mine"]);

      urlAdapter.setSearch("");
      await settle();
      expect(rowIds(root)).toEqual(NAMES);
      await press("views-item");
      expect(rowIds(root)).toEqual(["Ada"]);
    });

    it("deletes the view asked for, from the list and from the storage", async () => {
      const storage = memoryStorage([
        { name: "Mine", search: "q=Ada" },
        { name: "Team", search: "q=Grace" },
      ]);
      await mount({ features: [kit.savedViews({ storageKey: KEY, storage })] });
      await press("views-button");
      expect(texts("views-item")).toEqual(["Mine", "Team"]);
      await pressNamed("Delete view: Mine");
      expect(texts("views-item")).toEqual(["Team"]);
      expect(storage.names()).toEqual(["Team"]);
    });
  });
}
