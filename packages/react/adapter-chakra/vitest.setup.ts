import "@testing-library/jest-dom/vitest";

import { configure } from "@testing-library/react";
import { expect } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";

import { stubMatchMedia, stubResizeObserver } from "../react/test/kit/jsdom";

expect.extend(axeMatchers);

// Chakra's overlays position through zag and floating-ui, which observe element
// size and intersection; the tests assert DOM presence and behaviour, not pixel
// placement.
stubMatchMedia();
stubResizeObserver();

const noop = (): undefined => undefined;

globalThis.IntersectionObserver ??= class implements IntersectionObserver {
  readonly root: Document | Element | null = null;
  readonly rootMargin: string = "";
  readonly scrollMargin: string = "";
  readonly thresholds: readonly number[] = [];
  constructor(
    _callback: IntersectionObserverCallback,
    _options?: IntersectionObserverInit
  ) {
    noop();
  }
  observe(): void {
    noop();
  }
  unobserve(): void {
    noop();
  }
  disconnect(): void {
    noop();
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
};

if (typeof Element.prototype.scrollTo !== "function") {
  Element.prototype.scrollTo = noop;
}

// Testing Library waits one second for an element to appear or disappear.
// That default assumes an idle machine; these suites run ten workers deep and
// a kit's own exit animation can outlast it under that load — a scheduling
// deadline expiring, not a component failing to close.
configure({ asyncUtilTimeout: 5000 });
