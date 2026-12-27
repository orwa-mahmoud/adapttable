import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { SavedView, SavedViewsStore } from "@adapttable/vue";
import { resolveLabels } from "@adapttable/vue/adapter";
import type { savedViews } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import {
  type App,
  type Component,
  createApp,
  h,
  nextTick,
  shallowRef,
  type VNodeChild,
} from "vue";

/** A Vue kit as the shared suite for the name of a saved view drives it. */
export interface VueSavedViewNameKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's saved-views factory. */
  readonly savedViews: typeof savedViews;
  /** The kit's saved-views panel. */
  readonly SavedViewsPanel: Component;
  /** The content in the UI library's own open dialog, when it has one. */
  readonly dialog?: (
    content: () => VNodeChild,
    onClose: () => void
  ) => VNodeChild;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

const labels = resolveLabels(undefined);
const part = (name: string) => `[data-adapttable-part="${name}"]`;

function find<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

async function settle() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 60));
  await nextTick();
}

/** Presses Escape as a browser does: the release follows the focus. */
async function escape(target: Element, isComposing = false, keyCode = 27) {
  const key = { key: "Escape", code: "Escape", keyCode, bubbles: true };
  target.dispatchEvent(
    new KeyboardEvent("keydown", { ...key, cancelable: true, isComposing })
  );
  await nextTick();
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent("keyup", { ...key, isComposing })
  );
  await settle();
}

async function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
}

/**
 * The shared suite for naming a saved view: one Escape closes one layer. It
 * ends the name being typed first, and what stands around the field next. A
 * name that was not kept is said in the menu.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function savedViewNameTests(
  kit: VueSavedViewNameKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0).reverse()) stop();
    });

    async function mount(render: () => VNodeChild) {
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({ render });
      kit.install?.(app);
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await settle();
    }

    const views: readonly SavedView[] = [{ name: "Mine", search: "" }];
    const ignore = () => undefined;
    function panel(
      onRename: (from: string, to: string) => void = ignore,
      error?: unknown,
      shown = views
    ) {
      return h(kit.SavedViewsPanel, {
        views: shown,
        onApply: ignore,
        onRename,
        onMove: ignore,
        onSetDefault: ignore,
        onRemove: ignore,
        error,
      });
    }
    const field = () =>
      document.querySelector<HTMLInputElement>(
        `${part("saved-view-row")} input`
      );
    async function startRename(): Promise<HTMLInputElement> {
      find('button[aria-label="Rename view: Mine"]').click();
      await settle();
      const input = field();
      if (!input) throw new Error("The kit drew no name field");
      input.focus();
      await type(input, "Draft");
      return input;
    }

    it("Escape ends a rename before it reaches the layer around the panel", async () => {
      const rename = vi.fn();
      const outer = vi.fn();
      const listen = (event: KeyboardEvent) => {
        if (event.key === "Escape") outer();
      };
      globalThis.addEventListener("keydown", listen);
      cleanup.push(() => globalThis.removeEventListener("keydown", listen));
      await mount(() => panel(rename));
      const input = await startRename();
      await escape(input, true);
      expect(field()?.value).toBe("Draft");
      expect(outer).not.toHaveBeenCalled();
      await escape(input);
      expect(field()).toBeNull();
      expect(outer).not.toHaveBeenCalled();
      await escape(document.activeElement ?? document.body);
      expect(outer).toHaveBeenCalledOnce();
      expect(rename).not.toHaveBeenCalled();
    });

    it("Enter that ends a composition keeps the name open, in Safari too", async () => {
      const rename = vi.fn();
      await mount(() => panel(rename));
      const input = await startRename();
      const enter = async (keyCode: number) => {
        input.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            keyCode,
            bubbles: true,
            cancelable: true,
          })
        );
        await settle();
      };
      // Safari ends the composition first; its Enter carries this code alone.
      await enter(229);
      expect(rename).not.toHaveBeenCalled();
      expect(field()?.value).toBe("Draft");
      await enter(13);
      expect(rename).toHaveBeenCalledExactlyOnceWith("Mine", "Draft");
    });

    const { dialog } = kit;
    if (dialog)
      it("Escape ends a rename and leaves the library's dialog open", async () => {
        const open = shallowRef(true);
        const close = vi.fn(() => {
          open.value = false;
        });
        await mount(() =>
          open.value ? dialog(() => panel(() => undefined), close) : null
        );
        const input = await startRename();
        // The Escape that ends a composition in Safari: the code alone tells.
        await escape(input, false, 229);
        expect(field()?.value).toBe("Draft");
        expect(close).not.toHaveBeenCalled();
        await escape(input);
        expect(field()).toBeNull();
        expect(close).not.toHaveBeenCalled();
        await escape(find(part("saved-view-row")));
        expect(close).toHaveBeenCalled();
      });

    /** Mounts a table with saved views and opens their menu. */
    async function openMenu(options: Parameters<typeof savedViews>[0]) {
      const features = [kit.savedViews(options)];
      await mount(() =>
        h(kit.DataTable, {
          data: [{ id: "a", name: "Ada" }],
          columns: [{ key: "name" }],
          rowKey: (row: { id: string }) => row.id,
          forceMobile: false,
          features,
        })
      );
      const trigger = find(part("views-button"));
      trigger.focus();
      trigger.click();
      await settle();
      return {
        expanded: () => trigger.getAttribute("aria-expanded"),
        // A library may keep the part on the wrapper around its native input.
        input: find<HTMLInputElement>(
          `input${part("views-input")}, ${part("views-input")} input`
        ),
      };
    }

    it("says in the reader's words that a change was not kept, until one is", async () => {
      let refuses = true;
      const answer = () =>
        refuses
          ? Promise.reject(new Error("HTTP 507 at /api/views"))
          : Promise.resolve();
      const store: SavedViewsStore = {
        list: () => Promise.resolve([{ name: "Team", search: "" }]),
        save: answer,
        remove: answer,
      };
      const { input, expanded } = await openMenu({
        storageKey: "refused",
        store,
      });
      const line = () => document.querySelector(part("views-error"));
      const save = async (name: string) => {
        await type(input, name);
        find(part("views-save")).click();
        await settle();
      };
      const said = () => {
        expect(line()?.textContent?.trim()).toBe(labels.savedViewsError);
        expect(line()?.getAttribute("role")).toBe("alert");
        expect(document.body.textContent).not.toContain("HTTP 507");
        expect(expanded()).toBe("true");
      };
      expect(line()).toBeNull();

      await save("Mine");
      said();
      expect(input.isConnected).toBe(true);

      refuses = false;
      await save("Kept");
      expect(line()).toBeNull();

      refuses = true;
      find(`button[aria-label="${labels.deleteView}: Team"]`).click();
      await settle();
      said();
    });

    it("draws a line under the saved views, and none while there are none", async () => {
      const { input } = await openMenu({
        storageKey: "divider",
        storage: { getItem: () => null, setItem: ignore, removeItem: ignore },
      });
      const line = () => document.querySelector(part("views-divider"));
      expect(line()).toBeNull();
      await type(input, "Mine");
      find(part("views-save")).click();
      await settle();
      expect(line()).not.toBeNull();
      expect(input.isConnected).toBe(true);
      find(`button[aria-label="${labels.deleteView}: Mine"]`).click();
      await settle();
      expect(line()).toBeNull();
    });

    it("says that a new name is taken, and keeps the field open for another", async () => {
      const rename = vi.fn();
      const named = [
        { name: "Mine", search: "" },
        { name: "Yours", search: "" },
      ];
      await mount(() => panel(rename, undefined, named));
      const input = await startRename();
      const line = () => document.querySelector(part("views-error"));
      const enter = async () => {
        input.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
            cancelable: true,
          })
        );
        await settle();
      };
      await type(input, "Yours");
      await enter();
      expect(rename).not.toHaveBeenCalled();
      expect(field()?.value).toBe("Yours");
      expect(document.activeElement).toBe(input);
      expect(line()?.textContent?.trim()).toBe(labels.viewNameTaken);
      expect(line()?.getAttribute("role")).toBe("alert");
      await type(input, "Ours");
      expect(line()).toBeNull();
      await enter();
      expect(rename).toHaveBeenCalledExactlyOnceWith("Mine", "Ours");
    });

    it("says in the panel too that a change was not kept", async () => {
      const error = shallowRef<unknown>();
      // A view may be called anything, the word for what went wrong too.
      const named = [{ name: "error", search: "" }];
      await mount(() => panel(ignore, error.value, named));
      const line = () => document.querySelector(part("views-error"));
      expect(line()).toBeNull();
      error.value = new Error("HTTP 507 at /api/views");
      await settle();
      expect(line()?.textContent?.trim()).toBe(labels.savedViewsError);
      expect(line()?.getAttribute("role")).toBe("alert");
      expect(document.querySelectorAll(part("saved-view-row"))).toHaveLength(1);
      error.value = undefined;
      await settle();
      expect(line()).toBeNull();
    });

    it.each([
      ["24px", "a desktop", false],
      ["44px", "a phone", true],
    ])("deletes a view with a button of %s on %s", async (size, _on, phone) => {
      // jsdom has no layout: the sizes the button asks for are what counts.
      const before = globalThis.matchMedia;
      cleanup.push(() => vi.stubGlobal("matchMedia", before));
      vi.stubGlobal("matchMedia", (media: string) => ({
        media,
        matches: phone && media.includes("max-width"),
        onchange: null,
        addEventListener: ignore,
        removeEventListener: ignore,
        addListener: ignore,
        removeListener: ignore,
        dispatchEvent: () => false,
      }));
      const store: SavedViewsStore = {
        list: () => Promise.resolve([...views]),
        save: () => Promise.resolve(),
        remove: () => Promise.resolve(),
      };
      const expectSize = (button: HTMLElement) => {
        expect(button.style.minWidth).toBe(size);
        expect(button.style.minHeight).toBe(size);
      };
      await openMenu({ storageKey: "sizes", store });
      expectSize(find(part("views-delete")));
      await mount(() => panel());
      expectSize(
        find(
          `${part("saved-view-row")} button[aria-label="${labels.deleteView}: Mine"]`
        )
      );
    });

    it("Escape clears a new name first and closes the menu next", async () => {
      const { input, expanded } = await openMenu({
        storageKey: "names",
        storage: null,
      });
      input.focus();
      await type(input, "Draft");
      await escape(input, true);
      expect(input.value).toBe("Draft");
      expect(expanded()).toBe("true");
      await escape(input);
      expect(input.value).toBe("");
      expect(expanded()).toBe("true");
      await escape(input);
      expect(expanded()).toBe("false");
    });
  });
}
