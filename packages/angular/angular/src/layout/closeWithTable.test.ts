import { Component, ElementRef, inject, Injector } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";

import { injectDrawn, injectHydrated } from "../hooks/drawn";
import { closeWithTable, type OverlayList } from "./closeWithTable";

interface Overlay {
  detach: () => void;
}

const kept = new Set<Overlay>();
const LIBRARY: OverlayList<Overlay> = {
  add: (overlay) => kept.add(overlay),
  remove: (overlay) => kept.delete(overlay),
};

@Component({ selector: "adapt-kept-table", template: "" })
class Table {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly overlays = closeWithTable(LIBRARY);
  readonly drawn = injectDrawn();
  readonly drawnAtOnce = this.drawn();
  readonly hydrated = injectHydrated();
}

function mount() {
  const fixture = TestBed.createComponent(Table);
  document.body.append(fixture.nativeElement as HTMLElement);
  const table = fixture.componentInstance;
  const open = (): Overlay => {
    const overlay: Overlay = {
      detach: vi.fn(() => {
        table.overlays.remove(overlay);
      }),
    };
    table.overlays.add(overlay);
    return overlay;
  };
  return { fixture, table, open };
}

/** What a MutationObserver heard is told in a microtask. */
const told = () => new Promise((resolve) => setTimeout(resolve));

it("closes what a table opened once a router takes its page away", async () => {
  const { fixture, table, open } = mount();
  const menu = open();
  const submenu = open();
  expect(kept).toEqual(new Set([menu, submenu]));
  // Something else on the page changes: the table is still there.
  document.body.append(document.createElement("p"));
  await told();
  expect(menu.detach).not.toHaveBeenCalled();

  table.element.remove();
  await told();
  expect(menu.detach).toHaveBeenCalledOnce();
  expect(submenu.detach).toHaveBeenCalledOnce();
  expect(kept.size).toBe(0);
  fixture.destroy();
});

it("leaves an overlay that closed by itself alone", async () => {
  const { fixture, table, open } = mount();
  const menu = open();
  table.overlays.remove(menu);
  table.element.remove();
  await told();
  expect(menu.detach).not.toHaveBeenCalled();
  open();
  fixture.destroy();
  kept.clear();
});

it("says when a component is in the page, and that a browser may open layers", async () => {
  const { fixture, table } = mount();
  expect(table.drawnAtOnce).toBe(false);
  expect(table.hydrated()).toBe(true);
  await fixture.whenStable();
  expect(table.drawn()).toBe(true);
  expect(fixture.debugElement.injector.get(Injector)).toBeDefined();
  fixture.destroy();
});
