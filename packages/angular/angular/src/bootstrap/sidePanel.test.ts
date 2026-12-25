/** The side panel both Bootstrap kits draw, under the shared chrome. */
import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";

import { AdaptSidePanelChrome } from "../layout/sidePanelChrome";
import {
  AdaptBootstrapSidePanelClose,
  AdaptBootstrapSidePanelFrame,
  AdaptBootstrapSidePanelTab,
} from "./sidePanel";

it("shows the open panel, switches by its tabs and closes", async () => {
  const onOpenPanel = vi.fn();
  const onClose = vi.fn();
  const fixture = TestBed.createComponent(AdaptSidePanelChrome);
  const inputs = {
    panels: [
      { key: "notes", label: "Notes", content: "Remember the budget" },
      { key: "log", content: "Nothing yet" },
    ],
    openPanel: "notes",
    onOpenPanel,
    onClose,
    side: "start",
    slots: {
      Frame: AdaptBootstrapSidePanelFrame,
      Tab: AdaptBootstrapSidePanelTab,
      Close: AdaptBootstrapSidePanelClose,
    },
  };
  for (const [name, value] of Object.entries(inputs))
    fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const panel = root.querySelector<HTMLElement>("aside")!;
  expect(panel.dataset["side"]).toBe("start");
  expect(panel.textContent).toContain("Remember the budget");

  const tabs = [...panel.querySelectorAll<HTMLElement>('[role="tab"]')];
  expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(["Notes", "log"]);
  expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual([
    "true",
    "false",
  ]);
  tabs[1]!.click();
  expect(onOpenPanel).toHaveBeenCalledExactlyOnceWith("log");

  panel
    .querySelector<HTMLElement>('[data-adapttable-part="side-panel-close"]')!
    .click();
  expect(onClose).toHaveBeenCalledOnce();
});
