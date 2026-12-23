/**
 * jsdom has no `ResizeObserver`. This one reports whenever a style changes,
 * which is how a hidden dropdown is drawn where no layout is measured.
 */
class DrawnObserver implements ResizeObserver {
  readonly #changes: MutationObserver;
  #target: Element | null = null;

  constructor(report: ResizeObserverCallback) {
    this.#changes = new MutationObserver(() => {
      const target = this.#target;
      if (!target) return;
      const contentRect = target.getBoundingClientRect();
      report(
        [
          {
            target,
            contentRect,
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
          },
        ],
        this
      );
    });
  }

  observe(target: Element): void {
    this.#target = target;
    this.#changes.observe(document.body, {
      attributes: true,
      attributeFilter: ["style"],
      subtree: true,
    });
  }

  unobserve(): void {
    this.disconnect();
  }

  disconnect(): void {
    this.#changes.disconnect();
  }
}

globalThis.ResizeObserver ??= DrawnObserver;
