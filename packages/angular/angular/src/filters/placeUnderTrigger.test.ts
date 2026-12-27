/**
 * A native panel, positioned `fixed`, under the button that opened it.
 */
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdaptUnderTrigger } from "./placeUnderTrigger";

@Component({
  imports: [AdaptUnderTrigger],
  template: `
    <button #trigger type="button" [style.direction]="direction()">
      Filter
    </button>
    @if (open()) {
      <div [adaptUnderTrigger]="trigger" id="panel" style="position: fixed">
        Panel
      </div>
    }
  `,
})
class Host {
  readonly open = signal(true);
  readonly direction = signal<"ltr" | "rtl">("ltr");
}

const PAGE_WIDTH = 1000;
const PANEL_WIDTH = 320;
const BUTTON_WIDTH = 20;

let button = { left: 0, bottom: 0 };

async function drawn(direction: "ltr" | "rtl" = "ltr") {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.componentInstance.direction.set(direction);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture;
}
const panel = () => document.querySelector<HTMLElement>("#panel")!;

beforeEach(() => {
  button = { left: 100, bottom: 50 };
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(
    PANEL_WIDTH
  );
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
    PAGE_WIDTH
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(button.left, button.bottom - 20, BUTTON_WIDTH, 20)
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("AdaptUnderTrigger", () => {
  it("opens the panel at the button's start edge", async () => {
    await drawn();
    expect(panel().style.left).toBe("100px");
    expect(panel().style.top).toBe("54px");
  });

  it("draws the panel in the browser's top layer, where there is one", async () => {
    const shown: Element[] = [];
    Object.defineProperty(HTMLElement.prototype, "showPopover", {
      configurable: true,
      value(this: HTMLElement) {
        shown.push(this);
      },
    });
    try {
      await drawn();
      expect(shown).toEqual([panel()]);
      expect(panel().getAttribute("popover")).toBe("manual");
      expect(panel().style.margin).toMatch(/^0/);
      expect(panel().style.left).toBe("100px");
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
    }
  });

  it("lines the panel up with the button's right edge in RTL", async () => {
    button.left = 600;
    await drawn("rtl");
    expect(panel().style.left).toBe(
      `${String(600 + BUTTON_WIDTH - PANEL_WIDTH)}px`
    );
  });

  it("keeps the panel inside the page", async () => {
    button.left = PAGE_WIDTH - BUTTON_WIDTH;
    await drawn();
    expect(panel().style.left).toBe(
      `${String(PAGE_WIDTH - PANEL_WIDTH - 8)}px`
    );
  });

  it("follows the button while the page scrolls, until the panel closes", async () => {
    const fixture = await drawn();
    const closing = panel();
    button.bottom = 200;
    window.dispatchEvent(new Event("scroll"));
    expect(closing.style.top).toBe("204px");

    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(document.querySelector("#panel")).toBeNull();
    button.bottom = 300;
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("resize"));
    expect(closing.style.top).toBe("204px");
  });
});
