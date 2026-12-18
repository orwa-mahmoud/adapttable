import { expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, shallowRef } from "vue";

import { useNativeAttrs } from "../src/controls/nativeAttrs";
import { mount, node } from "./mount";

/** A wrapper that hands its bag to an inner native field, as the kit bridges do. */
const Bridge = defineComponent(
  (props: { readonly bag: Readonly<Record<string, unknown>> }) => {
    const field = shallowRef<HTMLInputElement | null>(null);
    useNativeAttrs(
      () => field.value,
      () => props.bag
    );
    return () => h("div", [h("input", { ref: field })]);
  },
  { props: ["bag"] }
);

it("writes attribute values as Vue does and takes back the ones a render drops", async () => {
  const bag = shallowRef<Record<string, unknown>>({
    "aria-invalid": true,
    "aria-expanded": false,
    "data-count": 3,
    "data-config": { mode: "fast" },
    required: true,
    disabled: false,
  });
  const { root } = mount(() => h(Bridge, { bag: bag.value }));
  await nextTick();
  const input = node<HTMLInputElement>(root, "input");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-expanded")).toBe("false");
  expect(input.getAttribute("data-count")).toBe("3");
  expect(input.getAttribute("data-config")).toBe('{"mode":"fast"}');
  expect(input.getAttribute("required")).toBe("");
  expect(input.hasAttribute("disabled")).toBe(false);
  bag.value = { "aria-invalid": false };
  await nextTick();
  expect(input.getAttribute("aria-invalid")).toBe("false");
  expect(input.hasAttribute("required")).toBe(false);
  expect(input.hasAttribute("data-count")).toBe(false);
});

it("calls the latest handlers and stops listening once a render drops the listener", async () => {
  const first = vi.fn();
  const second = vi.fn();
  const bag = shallowRef<Record<string, unknown>>({ onFocus: first });
  const { root } = mount(() => h(Bridge, { bag: bag.value }));
  await nextTick();
  const input = node<HTMLInputElement>(root, "input");
  input.dispatchEvent(new FocusEvent("focus"));
  expect(first).toHaveBeenCalledTimes(1);
  bag.value = { onFocus: [second, first] };
  await nextTick();
  input.dispatchEvent(new FocusEvent("focus"));
  expect(second).toHaveBeenCalledTimes(1);
  expect(first).toHaveBeenCalledTimes(2);
  bag.value = {};
  await nextTick();
  input.dispatchEvent(new FocusEvent("focus"));
  expect(first).toHaveBeenCalledTimes(2);
  expect(second).toHaveBeenCalledTimes(1);
});
