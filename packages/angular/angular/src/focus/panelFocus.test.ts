/**
 * Focus in a panel drawn away from its button.
 */
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AdaptPanelFocus } from "./panelFocus";

@Component({
  imports: [AdaptPanelFocus],
  template: `
    <button type="button" id="opener">Open</button>
    <button type="button" id="other">Other</button>
    @if (open()) {
      <div [style.visibility]="placed() ? null : 'hidden'">
        <div adaptPanelFocus>
          <button type="button" id="inside">Inside</button>
        </div>
      </div>
    }
  `,
})
class Host {
  readonly open = signal(false);
  readonly placed = signal(false);
}

async function opened(placed: boolean) {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  document.querySelector<HTMLElement>("#opener")!.focus();
  fixture.componentInstance.placed.set(placed);
  fixture.componentInstance.open.set(true);
  await fixture.whenStable();
  return fixture;
}
const focused = () => document.activeElement?.id;
const frames = () => new Promise((resolve) => setTimeout(resolve, 60));

beforeEach(() => {
  // As a browser does, and jsdom does not: a hidden control takes no focus.
  const focus = HTMLElement.prototype.focus;
  vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (
    this: HTMLElement,
    options
  ) {
    if (getComputedStyle(this).visibility !== "hidden") {
      focus.call(this, options);
    }
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("AdaptPanelFocus", () => {
  it("focuses the panel's first control as it is drawn", async () => {
    await opened(true);
    expect(focused()).toBe("inside");
  });

  it("waits for a panel that is drawn hidden until it is placed", async () => {
    const fixture = await opened(false);
    await frames();
    expect(focused()).toBe("opener");
    fixture.componentInstance.placed.set(true);
    await vi.waitFor(() => {
      expect(focused()).toBe("inside");
    });
  });

  it("leaves the focus where the reader took it meanwhile", async () => {
    const fixture = await opened(false);
    document.querySelector<HTMLElement>("#other")!.focus();
    fixture.componentInstance.placed.set(true);
    await fixture.whenStable();
    await frames();
    expect(focused()).toBe("other");
  });
});
