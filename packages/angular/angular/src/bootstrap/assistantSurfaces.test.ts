/** The assistant's badge, panel and window, as both Bootstrap kits draw them. */
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it } from "vitest";

import {
  AdaptBootstrapAssistantBadge,
  AdaptBootstrapAssistantPanel,
  AdaptBootstrapAssistantWindow,
} from "./assistantSurfaces";

@Component({
  imports: [
    AdaptBootstrapAssistantBadge,
    AdaptBootstrapAssistantPanel,
    AdaptBootstrapAssistantWindow,
  ],
  template: `
    <ng-template #talk><p>Hello</p></ng-template>
    <adapt-assistant-badge
      [props]="{ part: 'assistant-status', label: 'Ready', tone: 'busy' }"
    />
    <adapt-assistant-panel
      [props]="{ part: 'assistant-panel', label: 'Ask AI', children: talk }"
    />
    <adapt-assistant-window
      [props]="{
        part: 'assistant-window',
        label: 'Ask AI',
        className: 'mine',
        style: {
          position: position(),
          insetBlockEnd: '1rem',
          insetInlineEnd: '1rem',
        },
        children: talk,
      }"
    />
  `,
})
class Host {
  readonly position = signal<"absolute" | "fixed">("absolute");
}

it("draws the conversation in a named region, and beside the table in a dialog", async () => {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const part = (name: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      `[data-adapttable-part="${name}"]`
    )!;
  expect(part("assistant-status").textContent.trim()).toBe("Ready");
  expect(part("assistant-status").dataset["tone"]).toBe("busy");

  const panel = part("assistant-panel");
  expect(panel.tagName).toBe("SECTION");
  expect(panel.getAttribute("aria-label")).toBe("Ask AI");
  expect(panel.textContent).toContain("Hello");

  const window = part("assistant-window");
  expect(window.getAttribute("role")).toBe("dialog");
  // The table behind stays usable, so it does not claim to be modal.
  expect(window.hasAttribute("aria-modal")).toBe(false);
  expect([...window.classList]).toEqual(
    expect.arrayContaining(["card", "mine"])
  );
  expect(window.style.position).toBe("absolute");
  fixture.componentInstance.position.set("fixed");
  await fixture.whenStable();
  expect(window.style.position).toBe("fixed");
});
