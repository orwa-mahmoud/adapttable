// jsdom lays nothing out and has no ResizeObserver, which the kit's tooltip
// reads its size with. Nothing changes size there, so nothing is reported.
if (typeof window !== "undefined" && !window.ResizeObserver)
  window.ResizeObserver = class implements ResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
