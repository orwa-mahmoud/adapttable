import { afterEach, expect, it, vi } from "vitest";
import { type Component, createApp, defineComponent, h } from "vue";
import { createVuetify } from "vuetify";
import { VDefaultsProvider } from "vuetify/components/VDefaultsProvider";
import { VDialog } from "vuetify/components/VDialog";
import { VMenu } from "vuetify/components/VMenu";

import { useOverlayDefaults } from "../src/overlayDefaults";

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function element(): HTMLElement {
  const value = document.createElement("div");
  document.body.append(value);
  stops.push(() => value.remove());
  return value;
}

/** Four overlays, each opened from the one before it. */
function mountNested(
  Outer: Component,
  attach: HTMLElement | undefined,
  options: Parameters<typeof createVuetify>[0]
): ReturnType<typeof createVuetify> {
  const Host = defineComponent(() => {
    const defaults = useOverlayDefaults(() => attach);
    const menu = (inside: () => unknown) =>
      h(VMenu, { modelValue: true }, inside);
    return () =>
      h(VDefaultsProvider, { defaults: defaults.value }, () =>
        h(Outer, { modelValue: true }, () =>
          menu(() => menu(() => menu(() => h("p", { id: "innermost" }))))
        )
      );
  });
  const app = createApp(Host);
  const vuetify = createVuetify({ ssr: true, ...options });
  app.use(vuetify);
  app.mount(element());
  stops.push(() => app.unmount());
  return vuetify;
}

it.each<[string, Component, Parameters<typeof createVuetify>[0]]>([
  ["dialog", VDialog, {}],
  ["menu", VMenu, {}],
  [
    "menu of an application with its own defaults",
    VMenu,
    { defaults: { VMenu: { contentClass: "theirs" } } },
  ],
])(
  "mounts what opens inside a %s in the given element",
  async (_name, Outer, vuetify) => {
    const screen = element();
    mountNested(Outer, screen, vuetify);
    const innermost = await vi.waitFor(() => {
      const found = screen.querySelector("#innermost");
      expect(found).not.toBeNull();
      return found!;
    });
    if (vuetify?.defaults) expect(innermost.closest(".theirs")).not.toBeNull();
  }
);

it("follows an application that changes its defaults in fullscreen", async () => {
  const screen = element();
  const vuetify = mountNested(VMenu, screen, {});
  await vi.waitFor(() =>
    expect(screen.querySelector("#innermost")).not.toBeNull()
  );
  vuetify.defaults.value = { VMenu: { contentClass: "later" } };
  await vi.waitFor(() =>
    expect(screen.querySelector(".later #innermost")).not.toBeNull()
  );
});

it("leaves the overlays where Vuetify mounts them outside fullscreen", async () => {
  mountNested(VDialog, undefined, {});
  await vi.waitFor(() =>
    expect(
      document.querySelector("body > .v-overlay-container #innermost")
    ).not.toBeNull()
  );
});
