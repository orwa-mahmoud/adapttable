import { ElForm } from "element-plus";
import { describe, expect, it, vi } from "vitest";
import { h, nextTick, shallowRef } from "vue";

import { ElementDateInput } from "../src/controls/ElementDateInput";
import { elementValueField } from "../src/controls/valueField";
import { mount, node } from "./mount";

const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 40));
  await nextTick();
};
function field(root: ParentNode): HTMLInputElement {
  return node<HTMLInputElement>(root, ".el-date-editor input");
}

describe("Element Plus date input", () => {
  it("draws the kit's date picker and names the field the reader types in", async () => {
    const invalid = shallowRef(false);
    const { root } = mount(() =>
      h(ElementDateInput, {
        value: "2024-03-05",
        id: "from",
        class: "date-hook",
        "aria-label": "From",
        "aria-invalid": invalid.value ? "true" : undefined,
        "data-adapttable-part": "filter-input",
      })
    );
    await settle();
    const input = node<HTMLInputElement>(
      root,
      ".el-date-editor.date-hook input"
    );
    expect(input.value).toBe("2024-03-05");
    expect(input.id).toBe("from");
    expect(input.getAttribute("aria-label")).toBe("From");
    expect(
      root.querySelectorAll('[data-adapttable-part="filter-input"]')
    ).toHaveLength(1);
    expect(input.dataset.adapttablePart).toBe("filter-input");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    invalid.value = true;
    await settle();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    invalid.value = false;
    await settle();
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it.each(["", "soon"])(
    "shows an empty field for %j, which is not a calendar day",
    async (value) => {
      const { root } = mount(() => h(ElementDateInput, { value }));
      await settle();
      expect(field(root).value).toBe("");
    }
  );

  it("stays with the table's own state inside a disabled form", async () => {
    const disabled = shallowRef<boolean | undefined>(undefined);
    const { root } = mount(() =>
      h(
        ElForm,
        { disabled: true },
        {
          default: () =>
            h(ElementDateInput, {
              value: "2024-03-05",
              disabled: disabled.value,
            }),
        }
      )
    );
    await settle();
    expect(field(root).disabled).toBe(false);
    disabled.value = true;
    await settle();
    expect(field(root).disabled).toBe(true);
  });

  it("opens its calendar on a press or the down arrow, not on focus", async () => {
    const onOpenChange = vi.fn();
    const { root } = mount(() =>
      h(ElementDateInput, { value: "2024-03-05", onOpenChange })
    );
    await settle();
    const input = field(root);
    input.focus();
    await settle();
    expect(document.activeElement).toBe(input);
    expect(onOpenChange).not.toHaveBeenCalled();
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        code: "ArrowDown",
        bubbles: true,
      })
    );
    await settle();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("hands a typed day back as plain YYYY-MM-DD text", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(ElementDateInput, { value: "2024-03-05", onChange: change })
    );
    await settle();
    const input = field(root);
    input.value = "2024-04-09";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(change).toHaveBeenCalledExactlyOnceWith("2024-04-09");
  });

  it("draws the date picker for a calendar day and the input for every other value", async () => {
    const change = vi.fn();
    const { root } = mount(() => [
      elementValueField({
        type: "date",
        value: "2024-03-05",
        "aria-label": "Day",
        onChange: change,
      }),
      elementValueField({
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
    expect(count.closest(".el-date-editor")).toBeNull();
  });
});
