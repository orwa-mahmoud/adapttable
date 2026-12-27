/**
 * Browser APIs jsdom does not have, stubbed for the kits' test setup. Each kit
 * calls the ones its components touch; an API jsdom gains is left alone.
 */

/** No media query matches, so a table takes its desktop layout. */
export function stubMatchMedia(): void {
  if (typeof globalThis.matchMedia === "function") return;
  globalThis.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  });
}

/** An observer that never reports a size. */
export function stubResizeObserver(): void {
  if (typeof globalThis.ResizeObserver === "function") return;
  globalThis.ResizeObserver = class {
    observe(): void {
      /* no-op in jsdom */
    }
    unobserve(): void {
      /* no-op in jsdom */
    }
    disconnect(): void {
      /* no-op in jsdom */
    }
  };
}

/** A focused option asks to be scrolled into view. */
export function stubScrollIntoView(): void {
  if (typeof Element.prototype.scrollIntoView === "function") return;
  Element.prototype.scrollIntoView = () => undefined;
}

/** A select's or popover's trigger captures the pointer as it is pressed. */
export function stubPointerCapture(): void {
  if (typeof Element.prototype.setPointerCapture === "function") return;
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => undefined;
  Element.prototype.releasePointerCapture = () => undefined;
}
