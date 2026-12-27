/**
 * Scrolling back to the table when its view changes: only a later change of
 * the keys scrolls, never the first paint, and only when the table's top is
 * above the sticky chrome.
 */
import { Injector, PLATFORM_ID, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { wireScrollReset } from "./scrollReset";

function rootAt(top: number): HTMLElement {
  const root = document.createElement("div");
  vi.spyOn(root, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: top,
    top,
    left: 0,
    right: 100,
    bottom: top + 40,
    width: 100,
    height: 40,
    toJSON: () => ({}),
  });
  return root;
}

async function settle(): Promise<void> {
  TestBed.tick();
  await Promise.resolve();
}

function setup(options: {
  readonly root: HTMLElement | null;
  readonly enabled?: boolean;
  readonly reducedMotion?: boolean;
  readonly platform?: string;
}) {
  const keys = signal<readonly (string | number)[]>(["", 1]);
  const enabled = signal(options.enabled ?? true);
  const scrollBy = vi
    .spyOn(window, "scrollBy")
    .mockImplementation(() => undefined);
  const injector = Injector.create({
    providers: options.platform
      ? [{ provide: PLATFORM_ID, useValue: options.platform }]
      : [],
    parent: TestBed.inject(Injector),
  });
  wireScrollReset({
    root: () => options.root,
    keys,
    enabled,
    offset: () => 64,
    gap: () => 8,
    reducedMotion: () => options.reducedMotion ?? false,
    injector,
  });
  return { keys, enabled, scrollBy, injector };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("wireScrollReset", () => {
  it("scrolls the table back below the chrome when the keys change", async () => {
    const { keys, scrollBy } = setup({ root: rootAt(-300) });
    await settle();
    expect(scrollBy).not.toHaveBeenCalled();
    keys.set(["", 2]);
    await settle();
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({
      top: -372,
      behavior: "smooth",
    });
  });

  it("jumps when the reader prefers reduced motion", async () => {
    const { keys, scrollBy } = setup({
      root: rootAt(-300),
      reducedMotion: true,
    });
    await settle();
    keys.set(["", 2]);
    await settle();
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({
      top: -372,
      behavior: "instant",
    });
  });

  it("leaves a table whose top is in view", async () => {
    const { keys, scrollBy } = setup({ root: rootAt(100) });
    await settle();
    keys.set(["", 2]);
    await settle();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("does nothing while turned off, and turning it on alone does not scroll", async () => {
    const { keys, enabled, scrollBy } = setup({
      root: rootAt(-300),
      enabled: false,
    });
    await settle();
    keys.set(["", 2]);
    await settle();
    enabled.set(true);
    await settle();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("leaves the page alone on a server", async () => {
    const { keys, scrollBy } = setup({
      root: rootAt(-300),
      platform: "server",
    });
    await settle();
    keys.set(["", 2]);
    await settle();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("leaves the page alone when the table goes right after the change", async () => {
    const { keys, scrollBy, injector } = setup({ root: rootAt(-300) });
    await settle();
    keys.set(["", 2]);
    TestBed.tick();
    injector.destroy();
    await Promise.resolve();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("does nothing before the table has a root", async () => {
    const { keys, scrollBy } = setup({ root: null });
    await settle();
    keys.set(["", 2]);
    await settle();
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
