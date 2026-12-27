/**
 * The keys of an input method, inside a library's panel.
 */
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, expect, it, vi } from "vitest";

import { AdaptComposingKeys } from "./composingKeys";

@Component({
  imports: [AdaptComposingKeys],
  template: `
    <input id="outside" />
    @if (open()) {
      <div adaptComposingKeys><input id="inside" /></div>
    }
  `,
})
class Host {
  readonly open = signal(true);
}

const heard = vi.fn();
/** A library closes its panel from the document, before the panel hears. */
const library = (event: KeyboardEvent) => {
  heard(event.key);
};

afterEach(() => {
  document.removeEventListener("keydown", library, true);
  document.body.replaceChildren();
});

it("keeps a composed key from the library, and only that key, while the panel is drawn", async () => {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  document.addEventListener("keydown", library, true);
  const press = (id: string, init: KeyboardEventInit = {}) => {
    heard.mockClear();
    document.querySelector(`#${id}`)!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        ...init,
      })
    );
    return heard.mock.calls.length;
  };
  expect(press("inside", { isComposing: true })).toBe(0);
  // Safari ends the composition first: the code alone tells the key.
  expect(press("inside", { keyCode: 229 })).toBe(0);
  expect(press("inside")).toBe(1);
  expect(press("outside", { isComposing: true })).toBe(1);

  const field = document.querySelector("#inside")!;
  fixture.componentInstance.open.set(false);
  await fixture.whenStable();
  document.body.append(field);
  expect(press("inside", { isComposing: true })).toBe(1);
});
