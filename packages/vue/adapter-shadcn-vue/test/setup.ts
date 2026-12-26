const nothing = (): void => undefined;

// jsdom lays nothing out and has no ResizeObserver, which the kit's tooltip
// reads its size with. Nothing changes size there, so nothing is reported.
if (typeof window !== "undefined" && !window.ResizeObserver)
  window.ResizeObserver = class implements ResizeObserver {
    readonly observe = nothing;
    readonly unobserve = nothing;
    readonly disconnect = nothing;
  };
