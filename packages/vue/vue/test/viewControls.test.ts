import {
  createMemoryAdapter,
  type SavedView,
  type TableDensity,
} from "@adapttable/core";
import { resolveLabels } from "@adapttable/core/locale";
import { describe, expect, it, vi } from "vitest";
import {
  computed,
  createApp,
  defineComponent,
  effectScope,
  h,
  nextTick,
  shallowRef,
} from "vue";

import { densityChooser } from "../src/features/density";
import type { StaticTableFeature } from "../src/features/tableFeature";
import {
  type ManagedOverlayPanelProps,
  managedOverlayPanel,
} from "../src/overlayPanel";
import {
  SavedViewsMenuChrome,
  type SavedViewsMenuSlots,
} from "../src/url/SavedViewsMenuChrome";
import { SavedViewsPanelChrome } from "../src/url/SavedViewsPanelChrome";
import {
  useSavedViews,
  type UseSavedViewsResult,
} from "../src/url/useSavedViews";
import { useDataTableShell } from "../src/useDataTableShell";
import {
  DensityChooserChrome,
  type DensityChooserSlots,
  FullscreenButtonChrome,
  type ViewControlButtonProps,
} from "../src/viewControls/viewControlsChrome";
import {
  nativeDensity,
  nativeMenuSlots,
  nativePanelSlots,
  nativeSavedViews,
} from "./fixtures/viewControls";
function mount(render: () => ReturnType<typeof h>, setup?: () => void) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(
    defineComponent({
      setup() {
        setup?.();
        return render;
      },
    })
  );
  app.mount(root);
  return {
    root,
    stop: () => {
      app.unmount();
      root.remove();
    },
  };
}
function shellFixture(
  extra: Parameters<typeof useDataTableShell<{ id: string }>>[0]
) {
  const scope = effectScope();
  const shell = scope.run(() => useDataTableShell(extra));
  if (!shell) throw new Error("shell missing");
  return { shell, stop: () => scope.stop() };
}
const columns = [{ key: "id" }];
const base = {
  data: [{ id: "one" }],
  columns,
  rowKey: (row: { id: string }) => row.id,
  urlSync: false,
};
describe("Vue view-control feature composition", () => {
  it("requires dedicated controls, not any unrelated toolbar slot", () => {
    const scope = effectScope();
    expect(() =>
      scope.run(() =>
        useDataTableShell({ ...base, features: [densityChooser()] })
      )
    ).toThrow("vue-density-control");
    scope.stop();
  });
  it("shares the table-local backend for search, density and saved-view capture", () => {
    const other = createMemoryAdapter("other.q=protected");
    const fixture = shellFixture({
      ...base,
      urlAdapter: other,
      features: [
        nativeDensity(),
        nativeSavedViews({ storageKey: "views", storage: null }),
      ],
    });
    fixture.shell.source.value.setSearch("Ada");
    fixture.shell.setDensity("compact");
    fixture.shell.savedViews.value?.save("Compact");
    const saved = fixture.shell.savedViews.value?.views.value[0];
    expect(saved?.search).toContain("q=Ada");
    expect(saved?.search).toContain("density=compact");
    expect(other.getSearch()).toBe("other.q=protected");
    fixture.shell.source.value.setSearch("Grace");
    fixture.shell.setDensity("comfortable");
    fixture.shell.savedViews.value?.apply("Compact");
    expect(fixture.shell.source.value.search).toBe("Ada");
    expect(fixture.shell.density.value).toBe("compact");
    fixture.stop();
  });
  it("keeps controlled density/layout authoritative when a view is applied and the host rejects or later replaces", async () => {
    const density = shallowRef<TableDensity>("comfortable");
    const layout = shallowRef({
      hidden: [] as string[],
      pinned: {},
      order: [] as string[],
      widths: {},
    });
    const change = vi.fn();
    const fixture = shellFixture(() => ({
      ...base,
      density,
      columnLayout: layout,
      onDensityChange: change,
      features: [
        nativeDensity(),
        nativeSavedViews({ storageKey: "views", storage: null }),
      ],
    }));
    fixture.shell.urlAdapter.value.setSearch("density=compact&colHide=id");
    fixture.shell.savedViews.value?.save("Compact");
    fixture.shell.urlAdapter.value.setSearch("");
    fixture.shell.savedViews.value?.apply("Compact");
    expect(fixture.shell.density.value).toBe("comfortable");
    expect(fixture.shell.table.layout.value.state.hidden).toEqual([]);
    fixture.shell.setDensity("compact");
    expect(change).toHaveBeenCalledExactlyOnceWith("compact");
    expect(fixture.shell.density.value).toBe("comfortable");
    density.value = "compact";
    await nextTick();
    expect(fixture.shell.density.value).toBe("compact");
    density.value = "comfortable";
    expect(fixture.shell.density.value).toBe("comfortable");
    fixture.stop();
    fixture.shell.setDensity("compact");
    expect(change).toHaveBeenCalledTimes(1);
  });
  it("replaces/removes features, flushes pending state and invalidates retained actions", () => {
    const features = shallowRef<readonly StaticTableFeature[]>([
      nativeDensity(),
      nativeSavedViews({ storageKey: "views", storage: null }),
    ]);
    const fixture = shellFixture(() => ({
      ...base,
      defaultDensity: "compact",
      features,
    }));
    expect(fixture.shell.density.value).toBe("compact");
    const old = fixture.shell.savedViews.value;
    fixture.shell.setDensity("comfortable");
    features.value = [];
    expect(fixture.shell.urlAdapter.value.getSearch()).toContain(
      "density=comfortable"
    );
    expect(fixture.shell.savedViews.value).toBeUndefined();
    old?.save("ignored");
    expect(old?.views.value).toEqual([]);
    expect(fixture.shell.density.value).toBe("compact");
    fixture.stop();
  });
});
describe("required Chrome controls", () => {
  it("projects localized density and fullscreen semantics without native fallback", () => {
    const Control = vi.fn<DensityChooserSlots["Control"]>(() => null);
    const labels = resolveLabels({
      density: "Densité",
      densityCompact: "Compacte",
      exitFullscreen: "Quitter",
    });
    DensityChooserChrome({
      density: "compact",
      onDensityChange: () => undefined,
      labels,
      dir: "rtl",
      classNames: { densitySelect: "density" },
      slots: { Control },
    });
    expect(Control.mock.calls[0]?.[0]).toMatchObject({
      attrs: { "aria-label": "Densité", dir: "rtl", class: "density" },
      value: "compact",
    });
    const Button = vi.fn<(props: ViewControlButtonProps) => null>(() => null);
    const fullscreen = {
      active: true,
      supported: true,
      toggle: () => undefined,
      exit: () => undefined,
      container: undefined,
    };
    FullscreenButtonChrome({
      fullscreen,
      labels,
      dir: "rtl",
      slots: { Button },
    });
    expect(Button.mock.calls[0]?.[0]).toMatchObject({
      attrs: { "aria-label": "Quitter", "data-active": true },
      label: "Quitter",
    });
    // The name already says the state; a pressed one would contradict it.
    expect(Button.mock.calls[0]?.[0]?.attrs).not.toHaveProperty("aria-pressed");
    expect(
      FullscreenButtonChrome({
        fullscreen: { ...fullscreen, supported: false },
        labels,
        dir: "rtl",
        slots: { Button },
      })
    ).toBeNull();
  });
  it("owns the saved-view menu keyboard, focus, parts, apply, delete, save and outside dismissal", async () => {
    let state: ReturnType<typeof useSavedViews> | undefined;
    const fixture = mount(
      () =>
        h(SavedViewsMenuChrome, {
          savedViews: state!,
          labels: resolveLabels({}),
          dir: "rtl",
          slots: nativeMenuSlots,
          classNames: { viewsPanel: "panel-class" },
        }),
      () => {
        state = useSavedViews({ storageKey: "views", storage: null });
      }
    );
    await nextTick();
    state?.save("First");
    await nextTick();
    const trigger = fixture.root.querySelector<HTMLButtonElement>(
      '[data-adapttable-part="views-button"]'
    )!;
    trigger.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })
    );
    await nextTick();
    const panel = fixture.root.querySelector(
      '[data-adapttable-part="views-panel"]'
    );
    expect(panel?.getAttribute("dir")).toBe("rtl");
    expect(panel?.className).toBe("panel-class");
    expect(document.activeElement?.textContent).toBe("First");
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await nextTick();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    await nextTick();
    const input = fixture.root.querySelector<HTMLInputElement>("input")!;
    input.value = "Second";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
    await nextTick();
    expect(state?.views.value.map((view) => view.name)).toEqual([
      "First",
      "Second",
    ]);
    const remove = fixture.root.querySelector<HTMLButtonElement>(
      '[data-adapttable-part="views-delete"]'
    );
    remove?.focus();
    remove?.click();
    await nextTick();
    await new Promise(requestAnimationFrame);
    expect(state?.views.value.map((view) => view.name)).toEqual(["Second"]);
    expect(document.activeElement?.textContent).toBe("Second");
    fixture.root
      .querySelector<HTMLButtonElement>('[data-adapttable-part="views-item"]')
      ?.click();
    await nextTick();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    await nextTick();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await nextTick();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fixture.stop();
  });
  it("clears a typed view name on Escape before the menu closes, and leaves a composed one alone", async () => {
    let state: ReturnType<typeof useSavedViews> | undefined;
    const fixture = mount(
      () =>
        h(SavedViewsMenuChrome, {
          savedViews: state!,
          labels: resolveLabels({}),
          dir: "ltr",
          slots: nativeMenuSlots,
        }),
      () => {
        state = useSavedViews({ storageKey: "views", storage: null });
      }
    );
    const part = <T extends HTMLElement>(name: string) =>
      fixture.root.querySelector<T>(`[data-adapttable-part="${name}"]`)!;
    const expanded = () => part("views-button").getAttribute("aria-expanded");
    const escape = async (isComposing = false) => {
      const event = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
        isComposing,
      });
      part("views-input").dispatchEvent(event);
      await nextTick();
      return event.defaultPrevented;
    };
    await nextTick();
    part("views-button").click();
    await nextTick();
    const input = part<HTMLInputElement>("views-input");
    // The first letters of a composed name have not reached the field yet.
    expect(await escape(true)).toBe(false);
    expect(expanded()).toBe("true");
    input.value = "Draft";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(await escape(true)).toBe(false);
    expect(input.value).toBe("Draft");
    expect(expanded()).toBe("true");
    expect(await escape()).toBe(true);
    expect(input.value).toBe("");
    expect(expanded()).toBe("true");
    await escape();
    expect(expanded()).toBe("false");
    expect(state?.views.value).toEqual([]);
    fixture.stop();
  });
  /** The menu, open, over views the host holds. */
  async function openMenu(
    held: readonly SavedView[],
    slots: SavedViewsMenuSlots = nativeMenuSlots
  ) {
    const views = shallowRef(held);
    const error = shallowRef<unknown>();
    const state = {
      views: computed(() => views.value),
      defaultView: computed(() => undefined),
      error: computed(() => error.value),
      save: vi.fn(),
      apply: vi.fn(),
      remove: vi.fn(),
      rename: vi.fn(),
      move: vi.fn(),
      setDefault: vi.fn(),
      reload: vi.fn(),
    } satisfies UseSavedViewsResult;
    const labels = resolveLabels({});
    const fixture = mount(() =>
      h(SavedViewsMenuChrome, { savedViews: state, labels, dir: "ltr", slots })
    );
    await nextTick();
    const part = <T extends HTMLElement>(name: string) =>
      fixture.root.querySelector<T>(`[data-adapttable-part="${name}"]`);
    part("views-button")?.click();
    await nextTick();
    const type = async (text: string) => {
      const input = part<HTMLInputElement>("views-input")!;
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await nextTick();
      return input;
    };
    const expanded = () => part("views-button")?.getAttribute("aria-expanded");
    return { ...fixture, state, error, labels, part, type, expanded };
  }
  it("neither deletes a view the reader may not change nor saves over it", async () => {
    const menu = await openMenu([
      { name: "Team", search: "", readOnly: true },
      { name: "Mine", search: "" },
    ]);
    const [team, mine] = menu.root.querySelectorAll<HTMLButtonElement>(
      '[data-adapttable-part="views-delete"]'
    );
    expect(team?.disabled).toBe(true);
    expect(mine?.disabled).toBe(false);
    const input = await menu.type(" Team ");
    const save = menu.part<HTMLButtonElement>("views-save")!;
    expect(save.disabled).toBe(true);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(menu.state.save).not.toHaveBeenCalled();
    await menu.type(" Team 2 ");
    expect(save.disabled).toBe(false);
    save.click();
    expect(menu.state.save).toHaveBeenCalledExactlyOnceWith("Team 2");
    menu.stop();
  });
  it("says that a change was not kept, and keeps the name being typed", async () => {
    const menu = await openMenu([]);
    const input = await menu.type("Draft");
    input.focus();
    menu.error.value = new Error("quota");
    await nextTick();
    const line = menu.part("views-error");
    expect(line?.getAttribute("role")).toBe("alert");
    expect(line?.textContent).toBe(menu.labels.savedViewsError);
    expect(menu.part("views-input")).toBe(input);
    expect(input.value).toBe("Draft");
    expect(document.activeElement).toBe(input);
    menu.stop();
  });
  it("stays open for a press inside it, and leaves the focus where an applied view took it", async () => {
    const menu = await openMenu([{ name: "Mine", search: "" }]);
    menu
      .part("views-input")
      ?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await nextTick();
    expect(menu.expanded()).toBe("true");
    const page = document.createElement("button");
    document.body.append(page);
    menu.state.apply.mockImplementation(() => page.focus());
    menu.part("views-item")?.click();
    await nextTick();
    expect(menu.state.apply).toHaveBeenCalledExactlyOnceWith("Mine");
    expect(menu.expanded()).toBe("false");
    expect(document.activeElement).toBe(page);
    page.remove();
    menu.stop();
  });
  it("opens and closes on its button, and lets a kit's own popup close it", async () => {
    const panels: ManagedOverlayPanelProps[] = [];
    const menu = await openMenu([], {
      ...nativeMenuSlots,
      Panel: managedOverlayPanel((props) => {
        panels.push(props);
        return h("div", props.attrs, [props.content]);
      }),
    });
    expect(menu.expanded()).toBe("true");
    panels.at(-1)?.onClose("outside");
    await nextTick();
    expect(menu.expanded()).toBe("false");
    menu.part("views-button")?.click();
    await nextTick();
    expect(menu.expanded()).toBe("true");
    // A popup that closes late speaks for the menu it belonged to.
    panels[0]?.onClose("outside");
    await nextTick();
    expect(menu.expanded()).toBe("true");
    menu.part("views-button")?.click();
    await nextTick();
    expect(menu.expanded()).toBe("false");
    menu.stop();
  });
  it("uses neutral panel controls for rename/escape/read-only/default/move/remove", async () => {
    let state: ReturnType<typeof useSavedViews> | undefined;
    const fixture = mount(
      () =>
        h(SavedViewsPanelChrome, {
          views: state!.views.value,
          onApply: state!.apply,
          onRename: state!.rename,
          onMove: state!.move,
          onSetDefault: state!.setDefault,
          onRemove: state!.remove,
          slots: nativePanelSlots,
          footer: "Footer",
        }),
      () => {
        state = useSavedViews({ storageKey: "views", storage: null });
      }
    );
    await nextTick();
    expect(fixture.root.textContent).toContain("Footer");
    state?.save("First");
    state?.save("Second");
    await nextTick();
    const labels = resolveLabels({});
    // Each button names its view, so two rows' buttons are told apart.
    const action = (label: string, view: string) =>
      fixture.root.querySelector<HTMLButtonElement>(
        `button[aria-label="${label}: ${view}"]`
      );
    action(labels.renameView, "First")?.click();
    await nextTick();
    const input = fixture.root.querySelector<HTMLInputElement>("input")!;
    expect(document.activeElement).toBe(input);
    input.value = "Renamed";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
    await nextTick();
    expect(state?.views.value[0]?.name).toBe("Renamed");
    action(labels.renameView, "Renamed")?.click();
    await nextTick();
    fixture.root
      .querySelector<HTMLInputElement>("input")
      ?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    await nextTick();
    expect(fixture.root.querySelector("input")).toBeNull();
    action(labels.setDefaultView, "Renamed")?.click();
    await nextTick();
    expect(state?.defaultView.value?.name).toBe("Renamed");
    action(labels.moveViewDown, "Renamed")?.click();
    await nextTick();
    expect(state?.views.value[1]?.name).toBe("Renamed");
    action(labels.deleteView, "Renamed")?.click();
    await nextTick();
    expect(state?.views.value.length).toBe(1);
    fixture.stop();
  });
  it("puts a name being typed away when its view is taken over or removed", async () => {
    const views = shallowRef<readonly SavedView[]>([
      { name: "Mine", search: "" },
      { name: "Other", search: "" },
    ]);
    const rename = vi.fn();
    const labels = resolveLabels({});
    const fixture = mount(() =>
      h(SavedViewsPanelChrome, {
        views: views.value,
        onApply: vi.fn(),
        onRename: rename,
        onMove: vi.fn(),
        onSetDefault: vi.fn(),
        onRemove: vi.fn(),
        slots: nativePanelSlots,
      })
    );
    await nextTick();
    const field = () => fixture.root.querySelector("input");
    const edit = async (view: string) => {
      fixture.root
        .querySelector<HTMLButtonElement>(
          `button[aria-label="${labels.renameView}: ${view}"]`
        )
        ?.click();
      await nextTick();
    };
    await edit("Mine");
    expect(field()).not.toBeNull();
    // A list that comes again with the view still in it keeps the field.
    views.value = [...views.value];
    await nextTick();
    expect(field()).not.toBeNull();
    views.value = [
      { name: "Mine", search: "", readOnly: true },
      { name: "Other", search: "" },
    ];
    await nextTick();
    expect(field()).toBeNull();
    await edit("Other");
    expect(field()).not.toBeNull();
    views.value = [{ name: "Mine", search: "", readOnly: true }];
    await nextTick();
    expect(field()).toBeNull();
    expect(rename).not.toHaveBeenCalled();
    fixture.stop();
  });
});

it("wires native density and fullscreen through the same mounted shell", async () => {
  const { ViewControlsFixture } = await import("./fixtures/viewControls");
  let promoted: Element | null = null;
  Object.defineProperty(document, "fullscreenEnabled", {
    configurable: true,
    value: true,
  });
  Object.defineProperty(document, "fullscreenElement", {
    configurable: true,
    get: () => promoted,
  });
  const request = vi.fn(function requestFullscreen(this: HTMLElement) {
    promoted = this.closest("section");
    document.dispatchEvent(new Event("fullscreenchange"));
    return Promise.resolve();
  });
  Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
    configurable: true,
    value: request,
  });
  Object.defineProperty(document, "exitFullscreen", {
    configurable: true,
    value: () => {
      promoted = null;
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    },
  });
  const fixture = mount(() => h(ViewControlsFixture));
  await nextTick();
  fixture.root
    .querySelector<HTMLButtonElement>(
      '[data-adapttable-part="fullscreen-toggle"]'
    )
    ?.click();
  await nextTick();
  expect(request).toHaveBeenCalledTimes(1);
  expect(promoted).toBe(fixture.root.querySelector("section"));
  const density = fixture.root.querySelector<HTMLSelectElement>(
    '[data-adapttable-part="density-toggle"]'
  )!;
  density.value = "compact";
  density.dispatchEvent(new Event("change", { bubbles: true }));
  await nextTick();
  expect(
    fixture.root.querySelector("section")?.getAttribute("data-density")
  ).toBe("compact");
  expect(promoted).toBe(fixture.root.querySelector("section"));
  fixture.stop();
  expect(promoted).toBeNull();
  Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
});
