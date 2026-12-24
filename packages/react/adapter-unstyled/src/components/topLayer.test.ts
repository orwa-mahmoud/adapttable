import { afterEach, expect, it, vi } from "vitest";

import { raiseToTopLayer } from "./topLayer";

afterEach(() => {
  document.body.replaceChildren();
});

/** A layer with a field in it that has the focus. */
function openLayer(): { layer: HTMLElement; field: HTMLElement } {
  const layer = document.createElement("div");
  const field = document.createElement("input");
  layer.append(field);
  document.body.append(layer);
  field.focus();
  return { layer, field };
}

it("lifts the element and leaves the focus where it was inside it", () => {
  const { layer, field } = openLayer();
  // A browser hides the element between the two steps, which drops the focus.
  const shown = vi.fn(() => field.blur());
  layer.showPopover = shown;
  raiseToTopLayer(layer);
  expect(shown).toHaveBeenCalledOnce();
  expect(layer).toHaveAttribute("popover", "manual");
  expect(field).toHaveFocus();
});

it("leaves the element as it is where there is no top layer", () => {
  const { layer, field } = openLayer();
  Object.defineProperty(layer, "showPopover", { value: undefined });
  raiseToTopLayer(layer);
  expect(layer).not.toHaveAttribute("popover");
  expect(field).toHaveFocus();
});
