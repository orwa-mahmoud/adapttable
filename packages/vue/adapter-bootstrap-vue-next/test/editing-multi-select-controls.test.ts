import { describe, expect, it, vi } from "vitest";
import { h, nextTick, ref, shallowRef } from "vue";

import BvnMultiSelect from "../src/controls/BvnMultiSelect.vue";
import { mount, node } from "./mount";
async function tick() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await nextTick();
}
function option(select: HTMLSelectElement, label: string): HTMLOptionElement {
  const found = [...select.options].find(
    (item) => item.textContent?.trim() === label
  );
  if (!found) throw new Error(`Missing ${label}`);
  return found;
}
describe("BootstrapVue Next controlled multi-select bridge", () => {
  it.each([false, true])(
    "keeps multiple choice controlled when the host accepts=%s",
    async (accept) => {
      const value = ref<string[]>(["a"]);
      const change = vi.fn((next: string[]) => {
        if (accept) value.value = next;
      });
      const control = shallowRef<{ focus(): void }>();
      const view = mount(() =>
        h(BvnMultiSelect, {
          ref: control,
          value: value.value,
          options: [
            { value: "a", label: "Alpha" },
            { value: "b", label: "Beta" },
          ],
          onChange: change,
        })
      );
      await tick();
      const field = node<HTMLSelectElement>(view.root, "select[multiple]");
      expect(field.classList.contains("form-select")).toBe(true);
      control.value?.focus();
      expect(document.activeElement).toBe(field);
      option(field, "Beta").selected = true;
      field.dispatchEvent(new Event("change", { bubbles: true }));
      await tick();
      expect(change).toHaveBeenCalledExactlyOnceWith(["a", "b"]);
      expect(option(field, "Beta").selected).toBe(accept);
      expect(node(view.root, "select[multiple]")).toBe(field);
    }
  );
});
