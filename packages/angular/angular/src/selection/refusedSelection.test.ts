/** A selection the host refuses leaves the checkbox as the host holds it. */
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it } from "vitest";

import { AdaptAttrs } from "../attrs";
import { injectSelection } from "./selection";

@Component({
  imports: [AdaptAttrs],
  template: `
    <p>{{ asked() }}</p>
    <input [adaptAttrs]="selection.rowCheckboxAttrs('one')" />
    <input [adaptAttrs]="selection.rowCheckboxAttrs('two')" />
  `,
})
class Refusing {
  readonly asked = signal(0);
  readonly ids = signal<readonly string[]>([]);
  readonly selection = injectSelection({
    rows: signal([{ id: "one" }, { id: "two" }]),
    rowKey: (row: { id: string }) => row.id,
    selectedIds: this.ids,
    onSelectionChange: () => {
      this.asked.update((count) => count + 1);
    },
  });
}

it("puts a refused checkbox back, every time", async () => {
  const fixture = TestBed.createComponent(Refusing);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const box = document.querySelector<HTMLInputElement>("input")!;
  for (const count of [1, 2]) {
    box.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.asked()).toBeGreaterThanOrEqual(count);
    expect(box.checked).toBe(false);
  }
  fixture.componentInstance.ids.set(["one"]);
  await fixture.whenStable();
  expect(box.checked).toBe(true);
  document.body.replaceChildren();
});

it("keeps the record of a row whose state did not change", async () => {
  const fixture = TestBed.createComponent(Refusing);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const { selection, ids } = fixture.componentInstance;
  const two = selection.rowCheckboxAttrs("two");
  ids.set(["one"]);
  await fixture.whenStable();
  expect(selection.rowCheckboxAttrs("two")).toBe(two);
  expect(selection.rowCheckboxAttrs("one").checked).toBe(true);
});
