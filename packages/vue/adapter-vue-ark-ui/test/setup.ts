// Ark UI measures its radio indicator and positions its overlays with a
// ResizeObserver, which jsdom does not provide. An observer that never reports
// is enough: layout is not under test here; the browser specs measure it.
class TestResizeObserver implements ResizeObserver {
  private readonly targets = new Set<Element>();
  observe(target: Element): void {
    this.targets.add(target);
  }
  unobserve(target: Element): void {
    this.targets.delete(target);
  }
  disconnect(): void {
    this.targets.clear();
  }
}

if (!("ResizeObserver" in globalThis))
  Object.defineProperty(globalThis, "ResizeObserver", {
    configurable: true,
    value: TestResizeObserver,
  });

// Ark UI scrolls a highlighted option into view. jsdom has no layout, so the
// element scroll methods it lacks do nothing.
if (typeof Element !== "undefined") {
  Element.prototype.scrollTo ??= function scrollTo(): void {
    return undefined;
  };
  Element.prototype.scrollIntoView ??= function scrollIntoView(): void {
    return undefined;
  };
}

// jsdom paints at a simulated 60 Hz, so the frames Ark UI waits for before it
// tracks a new layer or removes a closed one would outlast a test's settle
// step. A frame runs on the next task instead, still after the current one.
if (typeof window !== "undefined") {
  window.requestAnimationFrame = (callback) =>
    window.setTimeout(() => callback(performance.now()), 0);
  window.cancelAnimationFrame = (handle) => window.clearTimeout(handle);
}

// Ark UI chooses where focus goes when a dialog or menu opens by asking which
// elements are visible, and jsdom lays nothing out, so every element reads as
// hidden and focus falls back to the container. An element that is connected,
// not hidden and not `display: none` up its tree reports one box, as it would
// in a browser.
if (typeof HTMLElement !== "undefined") {
  const shown = (element: Element): boolean => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      if (node.hasAttribute("hidden")) return false;
      if (getComputedStyle(node).display === "none") return false;
    }
    return element.isConnected;
  };
  HTMLElement.prototype.getClientRects =
    function getClientRects(): DOMRectList {
      const boxes = shown(this) ? [new DOMRect(0, 0, 1, 1)] : [];
      return Object.assign(boxes, {
        item: (index: number) => boxes[index] ?? null,
      });
    };
}
