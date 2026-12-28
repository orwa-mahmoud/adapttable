import { afterEach, beforeEach, expect, it } from "vitest";

import { holdOpeningFocus } from "./holdOpeningFocus";

const el = (id: string) => document.getElementById(id)!;
let stop = (): void => undefined;

beforeEach(() => {
  document.body.innerHTML = `<button id="behind"></button>
    <div id="dialog" role="dialog" tabindex="-1"><input id="field" /><button id="inside"></button></div>`;
  stop = holdOpeningFocus(el("field"));
});
afterEach(() => {
  stop();
});

it("returns the focus to the field, from the dialog and from behind it", () => {
  el("dialog").focus();
  expect(document.activeElement).toBe(el("field"));
  el("behind").focus();
  expect(document.activeElement).toBe(el("field"));
});

it.each(["keydown", "pointerdown"])("ends with the first %s", (type) => {
  el("field").dispatchEvent(new Event(type, { bubbles: true }));
  el("behind").focus();
  expect(document.activeElement).toBe(el("behind"));
});

it("ends when a screen reader moves to a control of the dialog", () => {
  el("inside").focus();
  expect(document.activeElement).toBe(el("inside"));
  el("dialog").focus();
  expect(document.activeElement).toBe(el("dialog"));
});

it("gives way to another side that keeps pulling", () => {
  const pull = () => {
    if (document.activeElement !== el("behind")) el("behind").focus();
  };
  el("field").addEventListener("focus", pull);
  el("field").focus();
  expect(document.activeElement).toBe(el("behind"));
});

it("wins over a panel that answers the focus by closing", () => {
  let open = true;
  el("field").addEventListener("focus", () => {
    if (open) {
      open = false;
      el("behind").focus();
    }
  });
  el("field").focus();
  expect(document.activeElement).toBe(el("field"));
});

it("leaves the focus alone once its field is gone", () => {
  el("dialog").remove();
  el("behind").focus();
  expect(document.activeElement).toBe(el("behind"));
});
