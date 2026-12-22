/** A kit's scroll box is found wherever its template places the structure. */
import { Component, Directive, forwardRef, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it } from "vitest";

import { AdaptDesktopStructure } from "./desktopStructure";
import { AdaptHeaderTemplateSlot } from "./headerTemplate";
import { AdaptDesktopTableHost } from "./kitHosts";

@Directive({
  selector: "stub-structure",
  providers: [
    {
      provide: AdaptDesktopStructure,
      useExisting: forwardRef(() => StubStructure),
    },
  ],
})
class StubStructure {
  readonly box = document.createElement("div");
  scrollElement(): HTMLElement {
    return this.box;
  }
}

@Component({
  imports: [StubStructure],
  providers: [AdaptHeaderTemplateSlot],
  template: `<stub-structure />`,
})
class TopLevel extends AdaptDesktopTableHost<unknown> {}

@Component({
  imports: [StubStructure],
  providers: [AdaptHeaderTemplateSlot],
  template: `@if (shown()) {
    <stub-structure />
  }`,
})
class Nested extends AdaptDesktopTableHost<unknown> {
  readonly shown = signal(false);
}

it("finds a structure at the top of the kit's template", () => {
  const fixture = TestBed.createComponent(TopLevel);
  expect(fixture.componentInstance.scrollElement()).toBeInstanceOf(HTMLElement);
});

it("follows a structure the kit draws later", async () => {
  const fixture = TestBed.createComponent(Nested);
  fixture.componentRef.setInput("view", {});
  fixture.componentRef.setInput("rowKey", () => "");
  fixture.autoDetectChanges();
  await fixture.whenStable();
  expect(fixture.componentInstance.scrollElement()).toBeNull();
  fixture.componentInstance.shown.set(true);
  await fixture.whenStable();
  expect(fixture.componentInstance.scrollElement()).toBeInstanceOf(HTMLElement);
});
