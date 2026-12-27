// Ant Design Vue's responsive helpers read `window.matchMedia`, which jsdom lacks.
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

// jsdom lays nothing out, so an element's size changes only when it is drawn
// or hidden: this observer reports on observing, and whenever that flips.
if (typeof window !== "undefined" && !window.ResizeObserver)
  window.ResizeObserver = class implements ResizeObserver {
    readonly #watches = new Map<Element, MutationObserver>();
    readonly #report: ResizeObserverCallback;
    constructor(report: ResizeObserverCallback) {
      this.#report = report;
    }
    observe(target: Element): void {
      const drawn = () => target.closest('[style*="display: none"]') === null;
      let last = drawn();
      const report = () => {
        const entry: ResizeObserverEntry = {
          target,
          contentRect: target.getBoundingClientRect(),
          borderBoxSize: [],
          contentBoxSize: [],
          devicePixelContentBoxSize: [],
        };
        this.#report([entry], this);
      };
      const watch = new MutationObserver(() => {
        if (drawn() === last) return;
        last = !last;
        report();
      });
      watch.observe(target.ownerDocument, {
        subtree: true,
        attributes: true,
        attributeFilter: ["style"],
      });
      this.unobserve(target);
      this.#watches.set(target, watch);
      queueMicrotask(() => {
        if (this.#watches.get(target) === watch) report();
      });
    }
    unobserve(target: Element): void {
      this.#watches.get(target)?.disconnect();
      this.#watches.delete(target);
    }
    disconnect(): void {
      for (const target of [...this.#watches.keys()]) this.unobserve(target);
    }
  };
