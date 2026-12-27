/**
 * What the table lifts above Taiga's popups and the assistant's window.
 */
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  AdaptContextMenuItem,
  AdaptContextMenuSeparator,
  AdaptContextMenuSurface,
} from "../context-menu/menu";
import { AdaptExportProgressSurface } from "./components/toolbarExtras";

@Component({
  imports: [AdaptContextMenuSurface],
  template: `<adapt-context-menu-surface [props]="props" />`,
})
class MenuHost {
  readonly props = {
    at: { x: 10, y: 20 },
    label: "Actions",
    onClose: () => undefined,
    rows: [],
    Item: AdaptContextMenuItem,
    Separator: AdaptContextMenuSeparator,
  };
}

@Component({
  imports: [AdaptExportProgressSurface],
  template: `<adapt-export-progress-surface [props]="props" />`,
})
class ProgressHost {
  readonly props = {
    status: "busy" as const,
    heading: "Exporting",
    message: "",
    error: "",
    progress: undefined,
    progressLabel: "Progress",
    cancel: undefined,
    retry: undefined,
    dismiss: undefined,
    download: undefined,
  };
}

const lifted: HTMLElement[] = [];

beforeEach(() => {
  HTMLElement.prototype.showPopover = function show(this: HTMLElement) {
    lifted.push(this);
  };
});

afterEach(() => {
  lifted.length = 0;
  Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
  document.body.replaceChildren();
});

describe("the browser's top layer", () => {
  it.each([
    ["the right-click menu", MenuHost, "context-menu"],
    ["the export's progress", ProgressHost, "export-progress-surface"],
  ] as const)("holds %s", async (_name, host, part) => {
    const fixture = TestBed.createComponent<unknown>(host);
    document.body.append(fixture.nativeElement as HTMLElement);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const surface = document.querySelector(`[data-adapttable-part="${part}"]`);
    expect(surface).not.toBeNull();
    expect(lifted).toEqual([surface]);
  });
});
