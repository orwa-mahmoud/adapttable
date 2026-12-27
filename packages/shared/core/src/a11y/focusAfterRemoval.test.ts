import { afterEach, expect, it, vi } from "vitest";

import { focusAfterRemoval } from "./focusAfterRemoval";

afterEach(() => document.body.replaceChildren());

const REMOVE = "[data-remove]";

/** A strip of chips, each with its own remove button, beside an add button. */
function strip(...chips: string[]): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML =
    chips
      .map((chip) => `<span><button data-remove id="${chip}"></button></span>`)
      .join("") + `<button id="add"></button>`;
  document.body.append(root);
  return root;
}

const focused = () => document.activeElement?.id;

it("goes to the control that took the removed one's place", () => {
  const root = strip("a", "c");
  expect(
    focusAfterRemoval({ root, control: REMOVE, index: 1, otherwise: ["#add"] })
  ).toBe(true);
  expect(focused()).toBe("c");
});

it("goes to the one before when the last was removed", () => {
  const root = strip("a", "b");
  focusAfterRemoval({ root, control: REMOVE, index: 2, otherwise: ["#add"] });
  expect(focused()).toBe("b");
});

it("goes to the first usable fallback when none is left", () => {
  const root = strip();
  const off = document.createElement("button");
  off.id = "off";
  off.disabled = true;
  root.prepend(off);
  focusAfterRemoval({
    root,
    control: REMOVE,
    index: 0,
    otherwise: ["#none", "#off", "#add"],
  });
  expect(focused()).toBe("add");
});

it("says so when nothing could take the focus", () => {
  expect(
    focusAfterRemoval({ root: null, control: REMOVE, index: 0, otherwise: [] })
  ).toBe(false);
});

it("passes a wrapper Tab does not reach for the control inside it", () => {
  const root = strip();
  root.innerHTML = `<div data-remove tabindex="-1" id="cell"><button id="inner"></button></div>`;
  focusAfterRemoval({ root, control: REMOVE, index: 0, otherwise: [] });
  expect(focused()).toBe("inner");
});

it("leaves the page where it stands when the focus follows its own row", () => {
  const root = strip("a");
  const focus = vi.spyOn(HTMLElement.prototype, "focus");
  const move = { root, control: REMOVE, index: 0, otherwise: [] };
  focusAfterRemoval({ ...move, preventScroll: true });
  expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
  focusAfterRemoval(move);
  expect(focus).toHaveBeenLastCalledWith({ preventScroll: false });
  focus.mockRestore();
});
