import { afterEach, expect, it, vi } from "vitest";
import { type Component, createApp, h } from "vue";
import { createVuetify } from "vuetify";
import { VDefaultsProvider } from "vuetify/components/VDefaultsProvider";
import { VDialog } from "vuetify/components/VDialog";
import { VMenu } from "vuetify/components/VMenu";

import { overlayDefaults } from "../src/overlayDefaults";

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

it.each<[string, Component]>([
  ["dialog", VDialog],
  ["menu", VMenu],
])(
  "mounts a list inside a menu inside a %s in the given element",
  async (_name, Outer) => {
    const host = element();
    const screen = element();
    const app = createApp({
      render: () =>
        h(VDefaultsProvider, { defaults: overlayDefaults(screen) }, () =>
          h(Outer, { modelValue: true }, () =>
            h(VMenu, { modelValue: true }, () =>
              h(VMenu, { modelValue: true }, () => h("p", { id: "innermost" }))
            )
          )
        ),
    });
    app.use(createVuetify({ ssr: true }));
    app.mount(host);
    stops.push(() => app.unmount());
    await vi.waitFor(() =>
      expect(screen.querySelector("#innermost")).not.toBeNull()
    );
  }
);

it("leaves the overlays where Vuetify mounts them outside fullscreen", () => {
  expect(overlayDefaults(undefined)).toBeUndefined();
});
