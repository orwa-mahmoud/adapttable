import { afterEach, describe, expect, it } from "vitest";

import { followPivotField } from "./pivotFieldFocus";

const USABLE = "select:not(:disabled)";

afterEach(() => {
  document.body.replaceChildren();
});

/** One field as a panel draws it: up, down and remove. */
function fieldMarkup(index: number, count: number): string {
  const up = index === 0 ? "disabled" : "";
  const down = index === count - 1 ? "disabled" : "";
  return `<li data-adapttable-part="pivot-field"><button ${up}>up</button><button ${down}>down</button><button>remove</button></li>`;
}

/** A zone of `count` fields, and the select that adds one. */
function draw(count: number): void {
  const fields = Array.from({ length: count }, (_, index) =>
    fieldMarkup(index, count)
  );
  const zone = document.querySelector('[data-adapttable-part="pivot-zone"]');
  const list = zone?.querySelector("ul");
  if (list) {
    list.innerHTML = fields.join("");
    return;
  }
  document.body.innerHTML = `<div data-adapttable-part="pivot-zone"><ul>${fields.join("")}</ul><select></select></div><input>`;
}

const button = (field: number, name: string): HTMLButtonElement =>
  [
    ...document
      .querySelectorAll('[data-adapttable-part="pivot-field"]')
      [field]!.querySelectorAll("button"),
  ].find((candidate) => candidate.textContent === name)!;

describe("followPivotField", () => {
  it("stays on the button of the field that moved", () => {
    draw(3);
    button(0, "down").focus();
    const focus = followPivotField(1, USABLE);
    draw(3);
    focus?.();
    expect(document.activeElement).toBe(button(1, "down"));
  });

  it("turns to the other direction at the end of the zone, never to remove", () => {
    draw(2);
    button(0, "down").focus();
    const focus = followPivotField(1, USABLE);
    draw(2);
    focus?.();
    expect(document.activeElement).toBe(button(1, "up"));
  });

  it("goes to the neighbour of a removed field, then to what the zone has left", () => {
    draw(2);
    button(1, "remove").focus();
    const last = followPivotField(0, USABLE);
    draw(1);
    last?.();
    expect(document.activeElement).toBe(button(0, "remove"));

    const only = followPivotField(0, USABLE);
    draw(0);
    only?.();
    expect(document.activeElement).toBe(document.querySelector("select"));
  });

  it("leaves the focus where the reader took it meanwhile", () => {
    draw(2);
    button(0, "down").focus();
    const focus = followPivotField(1, USABLE);
    const elsewhere = document.querySelector("input")!;
    elsewhere.focus();
    focus?.();
    expect(document.activeElement).toBe(elsewhere);
  });

  it("has nothing to follow outside a field", () => {
    draw(1);
    document.querySelector("input")!.focus();
    expect(followPivotField(0, USABLE)).toBeUndefined();
  });
});
