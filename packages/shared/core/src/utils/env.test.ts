import { afterEach, describe, expect, it, vi } from "vitest";

import { isBrowser, safeLocalStorage } from "./env";

afterEach(() => vi.unstubAllGlobals());

describe("env", () => {
  it("detects the browser and hands back localStorage", () => {
    expect(isBrowser()).toBe(true);
    expect(safeLocalStorage()).toBe(globalThis.localStorage);
  });

  it("does without storage the browser refuses to open", () => {
    const own = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("denied", "SecurityError");
      },
    });
    try {
      expect(safeLocalStorage()).toBeUndefined();
    } finally {
      if (own) Object.defineProperty(globalThis, "localStorage", own);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
    expect(safeLocalStorage()).toBe(globalThis.localStorage);
  });

  it("returns undefined under SSR (no window at all)", () => {
    vi.stubGlobal("window", undefined);
    expect(isBrowser()).toBe(false);
    expect(safeLocalStorage()).toBeUndefined();
  });
});
