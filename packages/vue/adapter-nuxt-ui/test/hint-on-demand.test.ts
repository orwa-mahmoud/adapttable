import UApp from "@nuxt/ui/components/App.vue";
import { afterEach, beforeEach, it, vi } from "vitest";
import { h } from "vue";

import { hintOnDemandTests } from "../../vue/test/kit/hintOnDemand";
import { withNuxtHint } from "../src/controls/hint";
import NuxtButton from "../src/controls/NuxtButton.vue";

const nothing = (): void => undefined;

// jsdom lays nothing out and has no ResizeObserver, which Nuxt UI's tooltip
// reads its size with.
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly observe = nothing;
      readonly unobserve = nothing;
      readonly disconnect = nothing;
    }
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

for (const test of hintOnDemandTests({
  hinted: (hint) =>
    withNuxtHint(hint, (attrs) =>
      h(
        NuxtButton,
        { attrs: { ...attrs, "aria-label": hint.name } },
        () => hint.name
      )
    ),
  tip: '[data-slot="content"]',
  within: (child) => h(UApp, { toaster: null }, { default: child }),
}))
  it(test.name, test.run);
