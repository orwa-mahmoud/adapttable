import { describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

import { AntdDateInput } from "../src/controls/AntdDateInput";
import { antdValueField } from "../src/controls/valueField";
import { mount, node } from "./mount";

const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 40));
  await nextTick();
};
const legacyKeyCodes = { Enter: 13, Escape: 27 } as const;
function key(element: HTMLElement, value: keyof typeof legacyKeyCodes) {
  const event = new KeyboardEvent("keydown", {
    key: value,
    // Ant Design Vue's picker reads the legacy key code.
    keyCode: legacyKeyCodes[value],
    which: legacyKeyCodes[value],
    bubbles: true,
    cancelable: true,
  });
  element.dispatchEvent(event);
  return event;
}
function field(root: ParentNode): HTMLInputElement {
  return node<HTMLInputElement>(root, ".ant-picker input");
}

describe("Ant Design Vue date input", () => {
  it("draws the kit's date picker and names the field the reader types in", async () => {
    const { root } = mount(() =>
      h(AntdDateInput, {
        value: "2024-03-05",
        id: "from",
        class: "date-hook",
        "aria-label": "From",
        "data-adapttable-part": "filter-input",
      })
    );
    await settle();
    const input = node<HTMLInputElement>(root, ".ant-picker.date-hook input");
    expect(input.value).toBe("2024-03-05");
    expect(input.id).toBe("from");
    expect(input.getAttribute("aria-label")).toBe("From");
    expect(
      root.querySelectorAll('[data-adapttable-part="filter-input"]')
    ).toHaveLength(1);
    expect(input.dataset.adapttablePart).toBe("filter-input");
    // As wide as the input it stands in for.
    expect(node<HTMLElement>(root, ".ant-picker").style.inlineSize).toBe(
      "100%"
    );
  });

  it.each(["", "soon"])(
    "shows an empty field for %j, which is not a calendar day",
    async (value) => {
      const { root } = mount(() => h(AntdDateInput, { value }));
      await settle();
      expect(field(root).value).toBe("");
    }
  );

  it("hands a typed day back as plain YYYY-MM-DD text", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(AntdDateInput, { value: "2024-03-05", onChange: change })
    );
    await settle();
    const input = field(root);
    input.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await settle();
    input.value = "2024-04-09";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    key(input, "Enter");
    await settle();
    expect(change).toHaveBeenCalledExactlyOnceWith("2024-04-09");
  });

  it("keeps Escape for its open calendar and leaves the next one to the surface around it", async () => {
    const opened = vi.fn();
    const { root } = mount(() =>
      h(AntdDateInput, { value: "2024-03-05", onOpenChange: opened })
    );
    await settle();
    const input = field(root);
    input.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await settle();
    expect(opened).toHaveBeenLastCalledWith(true);
    expect(key(input, "Escape").defaultPrevented).toBe(true);
    await settle();
    expect(opened).toHaveBeenLastCalledWith(false);
    expect(key(input, "Escape").defaultPrevented).toBe(false);
  });

  it("draws the date picker for a calendar day and the input for every other value", async () => {
    const change = vi.fn();
    const { root } = mount(() => [
      antdValueField({
        type: "date",
        value: "2024-03-05",
        "aria-label": "Day",
        onChange: change,
      }),
      antdValueField({
        type: "number",
        value: "7",
        "aria-label": "Count",
        onChange: change,
      }),
    ]);
    await settle();
    await vi.waitFor(() =>
      expect(field(root).getAttribute("aria-label")).toBe("Day")
    );
    const count = node<HTMLInputElement>(root, 'input[aria-label="Count"]');
    expect(count.type).toBe("number");
    expect(count.closest(".ant-picker")).toBeNull();
  });
});
