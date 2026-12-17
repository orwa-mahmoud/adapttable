// BootstrapVue Next's responsive helpers read `window.matchMedia`, which jsdom lacks.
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
