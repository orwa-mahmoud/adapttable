import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { SavedView } from "@adapttable/vue";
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
 * ends the name being typed first, and what stands around the field next.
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
    function panel(onRename: (from: string, to: string) => void) {
      const ignore = () => undefined;
      return h(kit.SavedViewsPanel, {
        views,
        onApply: ignore,
        onRename,
        onMove: ignore,
        onSetDefault: ignore,
        onRemove: ignore,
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

    it("Escape clears a new name first and closes the menu next", async () => {
      await mount(() =>
        h(kit.DataTable, {
          data: [{ id: "a", name: "Ada" }],
          columns: [{ key: "name" }],
          rowKey: (row: { id: string }) => row.id,
          urlSync: false,
          forceMobile: false,
          features: [kit.savedViews({ storageKey: "names", storage: null })],
        })
      );
      const trigger = find(part("views-button"));
      const expanded = () => trigger.getAttribute("aria-expanded");
      trigger.focus();
      trigger.click();
      await settle();
      // A library may keep the part on the wrapper around its native input.
      const input = find<HTMLInputElement>(
        `input${part("views-input")}, ${part("views-input")} input`
      );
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
