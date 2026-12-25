import { describe, expect, it, vi } from "vitest";
import { h, isVNode, nextTick } from "vue";

import { vuesticColumnMenuSlots } from "../src/columns/vuesticColumnMenuControls";
import { vuesticValueField } from "../src/controls/valueField";
import {
  dayText,
  parseDay,
  VuesticDateInput,
} from "../src/controls/VuesticDateInput";
import { mount, node } from "./mount";

const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 40));
  await nextTick();
};
function field(root: ParentNode): HTMLInputElement {
  return node<HTMLInputElement>(root, ".va-date-input input");
}

describe("Vuestic UI calendar day text", () => {
  it("reads YYYY-MM-DD as that day on the local calendar", () => {
    const date = parseDay("2024-03-05");
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([
      2024, 2, 5,
    ]);
    expect([date.getHours(), date.getMinutes(), date.getSeconds()]).toEqual([
      0, 0, 0,
    ]);
  });

  it.each(["2024-01-01", "2024-02-29", "2024-12-31", "0099-06-15"])(
    "writes %s back unchanged",
    (text) => {
      expect(dayText(parseDay(text))).toBe(text);
    }
  );

  it.each([
    "",
    "soon",
    "2024-3-5",
    "2024-02-30",
    "2024-13-01",
    "2024-03-05T10:00",
  ])("has no day for %j", (text) => {
    expect(Number.isNaN(parseDay(text).getTime())).toBe(true);
    expect(dayText(parseDay(text))).toBe("");
  });

  it("writes the local day of a date late in the evening", () => {
    expect(dayText(new Date(2024, 2, 5, 23, 59, 59))).toBe("2024-03-05");
  });
});

describe("Vuestic UI date input", () => {
  it("draws the kit's date input and names the field the reader types in", async () => {
    const { root } = mount(() =>
      h(VuesticDateInput, {
        value: "2024-03-05",
        id: "from",
        class: "date-hook",
        "aria-label": "From",
        "data-adapttable-part": "filter-input",
      })
    );
    await settle();
    const input = field(root);
    expect(input.value).toBe("2024-03-05");
    expect(input.id).toBe("from");
    expect(input.getAttribute("aria-label")).toBe("From");
    expect(input.dataset.adapttablePart).toBe("filter-input");
    expect(
      root.querySelectorAll('[data-adapttable-part="filter-input"]')
    ).toHaveLength(1);
    expect(root.querySelector(".va-date-input.date-hook")).not.toBeNull();
  });

  it.each(["", "soon"])(
    "shows an empty field for %j, which is not a calendar day",
    async (value) => {
      const { root } = mount(() => h(VuesticDateInput, { value }));
      await settle();
      expect(field(root).value).toBe("");
    }
  );

  it("hands a typed day back as plain YYYY-MM-DD text", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(VuesticDateInput, { value: "2024-03-05", onChange: change })
    );
    await settle();
    const input = field(root);
    input.value = "2024-04-09";
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(change).toHaveBeenCalledExactlyOnceWith("2024-04-09");
  });

  it("closes its calendar alone on Escape and gives the field the focus back", async () => {
    const opened = vi.fn();
    const outer = vi.fn();
    const { root } = mount(() =>
      h("div", { onKeydown: outer }, [
        h(VuesticDateInput, { value: "2024-03-05", onOpenChange: opened }),
      ])
    );
    await settle();
    const escape = () =>
      field(root).dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    node<HTMLElement>(root, ".va-date-input .va-icon").click();
    await settle();
    expect(opened).toHaveBeenLastCalledWith(true);
    escape();
    await settle();
    expect(opened).toHaveBeenLastCalledWith(false);
    expect(outer).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field(root));
    // With the calendar closed, the panel around the field hears the key.
    escape();
    expect(outer).toHaveBeenCalledOnce();
  });

  it("draws the date input for a calendar day and the input for every other value", async () => {
    const change = vi.fn();
    const { root } = mount(() => [
      vuesticValueField({
        type: "date",
        value: "2024-03-05",
        "aria-label": "Day",
        onChange: change,
      }),
      vuesticValueField({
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
    const count = node<HTMLInputElement>(root, 'input[type="number"]');
    expect(count.closest(".va-date-input")).toBeNull();
  });
});

describe("Vuestic UI column menu pin button", () => {
  function pin(pinned: boolean): unknown {
    const button = vuesticColumnMenuSlots.Button({
      label: "Pin",
      icon: "pin",
      variant: "quiet",
      attrs: {
        "data-adapttable-part": "column-menu-pin",
        "data-active": pinned || undefined,
      },
    });
    if (!isVNode(button)) throw new Error("Missing pin button");
    const attrs: unknown = button.props?.attrs;
    return attrs;
  }

  it("is the kit's filled primary button while its column is pinned", () => {
    expect(pin(true)).toMatchObject({ tone: "primary" });
    expect(pin(false)).not.toHaveProperty("tone");
  });
});
