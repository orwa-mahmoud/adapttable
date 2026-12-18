import { vi } from "vitest";
import type * as Vue from "vue";

// Vuestic UI's responsive helpers read `window.matchMedia`, which jsdom lacks.
if (typeof window !== "undefined" && !window.matchMedia)
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;

// Vuestic's textarea, select and sticky helpers observe element sizes; jsdom has no ResizeObserver.
if (typeof globalThis.ResizeObserver === "undefined")
  globalThis.ResizeObserver = class {
    observe = (): undefined => undefined;
    unobserve = (): undefined => undefined;
    disconnect = (): undefined => undefined;
  };

// Vuestic UI's components read the global config its plugin provides, and a
// Vuestic application installs `createVuestic()` on every app, as its docs
// require. Every app a test creates, in the browser and on the server, does the
// same. The plugin is loaded after the mock is in place: Vuestic UI itself
// imports `vue`, so loading it inside the mock's factory would wait on itself
// wherever the kit is compiled with the tests.
const vuestic = vi.hoisted(() => ({
  create: undefined as (() => Vue.Plugin) | undefined,
}));
vi.mock("vue", async (importOriginal) => {
  const vue = await importOriginal<typeof Vue>();
  const withVuestic = <T extends Vue.App>(app: T): T =>
    vuestic.create ? app.use(vuestic.create()) : app;
  return {
    ...vue,
    createApp: (...args: Parameters<typeof vue.createApp>) =>
      withVuestic(vue.createApp(...args)),
    createSSRApp: (...args: Parameters<typeof vue.createSSRApp>) =>
      withVuestic(vue.createSSRApp(...args)),
  };
});
vuestic.create = (await import("vuestic-ui")).createVuestic;
