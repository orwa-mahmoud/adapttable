/**
 * A native disclosure whose content opens above the table.
 */
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { AdaptFloatingDetails } from "./floatingDetails";

const place = vi.fn();

@Component({
  imports: [AdaptFloatingDetails],
  template: `
    @if (shown()) {
      <details
        #float="adaptFloatingDetails"
        [adaptFloatingDetails]="list"
        [place]="place"
        [style.direction]="direction()"
        (keydown.escape)="float.dismiss($event)"
      >
        <summary>Tags</summary>
        <div #list style="position: fixed">
          <button type="button">A</button>
        </div>
      </details>
    }
  `,
})
class Host {
  readonly shown = signal(true);
  readonly direction = signal<"ltr" | "rtl">("ltr");
  readonly place = place;
}

async function mount() {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const details = document.querySelector("details")!;
  return {
    fixture,
    details,
    list: details.querySelector("div")!,
    toggle: (open: boolean) => {
      details.open = open;
      details.dispatchEvent(new Event("toggle"));
    },
  };
}

afterEach(() => {
  place.mockReset();
  document.body.replaceChildren();
});

describe("AdaptFloatingDetails", () => {
  it.each([
    ["ltr", "rtl"],
    ["rtl", "ltr"],
  ] as const)(
    "lines its content up with the start edge in %s",
    async (direction, handed) => {
      const { fixture, details, list, toggle } = await mount();
      fixture.componentInstance.direction.set(direction);
      await fixture.whenStable();
      expect(place).not.toHaveBeenCalled();
      toggle(true);
      expect(place).toHaveBeenLastCalledWith(
        list,
        details.querySelector("summary"),
        handed
      );
    }
  );

  it("places content a reader opened before Angular was there", async () => {
    @Component({
      imports: [AdaptFloatingDetails],
      template: `
        <details open [adaptFloatingDetails]="list" [place]="place">
          <summary>Tags</summary>
          <div #list style="position: fixed"></div>
        </details>
      `,
    })
    class OpenedEarly {
      readonly place = place;
    }
    // The browser told of the opening before anything listened for it.
    const missed = (event: Event) => {
      event.stopImmediatePropagation();
    };
    document.addEventListener("toggle", missed, true);
    onTestFinished(() => {
      document.removeEventListener("toggle", missed, true);
    });
    const fixture = TestBed.createComponent(OpenedEarly);
    document.body.append(fixture.nativeElement as HTMLElement);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    expect(place).toHaveBeenCalledWith(
      document.querySelector("div[style]"),
      document.querySelector("summary"),
      "rtl"
    );
  });

  it("follows the page while it is open, and no longer once it is gone", async () => {
    const { fixture, toggle } = await mount();
    toggle(true);
    place.mockClear();
    window.dispatchEvent(new Event("scroll"));
    expect(place).toHaveBeenCalled();
    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();
    place.mockClear();
    window.dispatchEvent(new Event("scroll"));
    expect(place).not.toHaveBeenCalled();
  });

  it("closes on Escape, back on its summary, and no further", async () => {
    const { details, toggle } = await mount();
    toggle(true);
    const heard = vi.fn();
    document.addEventListener("keydown", heard);
    details
      .querySelector("button")!
      .dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    document.removeEventListener("keydown", heard);
    expect(details.open).toBe(false);
    expect(document.activeElement).toBe(details.querySelector("summary"));
    expect(heard).not.toHaveBeenCalled();
  });
});
