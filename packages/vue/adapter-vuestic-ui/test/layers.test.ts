import { expect, it, vi } from "vitest";
import { h } from "vue";

import { withVuesticHint } from "../src/controls/hint";
import { VuesticDateInput } from "../src/controls/VuesticDateInput";
import { LAYER_CLASS } from "../src/overlays/layer";
import { mount, node } from "./mount";

/** The popup around an element, which Vuestic UI alone would stack by count. */
const layered = (element: Element) =>
  element.closest(".va-dropdown__content-wrapper")?.classList;

it("draws a hint above the panel or window its control stands in", async () => {
  const { root } = mount(() =>
    withVuesticHint({ text: "Close" }, (attrs) => h("button", attrs, "×"))
  );
  // The element around the button hears the pointer, once the hint is set up.
  const trigger = node(root, "button").parentElement;
  const hint = await vi.waitFor(() => {
    trigger?.dispatchEvent(new MouseEvent("mouseenter"));
    return node(document, '[role="tooltip"]');
  });
  expect(hint.textContent).toContain("Close");
  expect(layered(hint)?.contains(LAYER_CLASS)).toBe(true);
});

it("leaves the focus where the reader has it when a hint closes", async () => {
  const { root } = mount(() => [
    withVuesticHint({ text: "Close" }, (attrs) => h("button", attrs, "×")),
    h("input"),
  ]);
  const trigger = node(root, "button").parentElement;
  await vi.waitFor(() => {
    trigger?.dispatchEvent(new MouseEvent("mouseenter"));
    return node(document, '[role="tooltip"]');
  });
  const field = node<HTMLInputElement>(root, "input");
  field.focus();
  trigger?.dispatchEvent(new MouseEvent("mouseleave"));
  await vi.waitFor(() =>
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  );
  expect(document.activeElement).toBe(field);
});

it("draws a cell's calendar above the header and the pinned rows", async () => {
  const { root } = mount(() =>
    h(VuesticDateInput, { value: "2024-03-05", teleported: true })
  );
  await vi.waitFor(() => node(root, ".va-date-input .va-icon"));
  node<HTMLElement>(root, ".va-date-input .va-icon").click();
  const calendar = await vi.waitFor(() => node(document, ".va-date-picker"));
  expect(root.contains(calendar)).toBe(false);
  expect(layered(calendar)?.contains(LAYER_CLASS)).toBe(true);
});
