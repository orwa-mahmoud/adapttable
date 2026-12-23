import { describe, expect, it, vi } from "vitest";
import { h, nextTick, ref, shallowRef } from "vue";

import VuesticSelect from "../src/controls/VuesticSelect.vue";
import { mount, node, optionText, pickOption } from "./mount";

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];
async function tick() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 40));
  await nextTick();
}
/** Opens the list the way a keyboard user does, from the focused combobox. */
async function open(root: ParentNode) {
  const combobox = node<HTMLElement>(root, '[role="combobox"]');
  combobox.focus();
  combobox.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    })
  );
  await tick();
}
function option(_root: ParentNode, label: string): HTMLElement {
  const result = [
    ...document.querySelectorAll<HTMLElement>(".va-select-option"),
  ].find((item) => optionText(item) === label);
  if (!result) throw new Error(`Missing option ${label}`);
  return result;
}

describe("Vuestic UI controlled select", () => {
  it("names and styles its focusable combobox and supports focus", async () => {
    const control = shallowRef<{ focus(): void }>();
    const { root } = mount(() =>
      h(VuesticSelect, {
        ref: control,
        value: "a",
        options,
        "aria-label": "Sort column",
        class: "host-select",
        "data-adapttable-part": "sort-select",
      })
    );
    await tick();
    // Vuestic UI's combobox is the select's host: it carries the name, the
    // part and the class, and takes focus itself.
    const input = node<HTMLElement>(root, '[role="combobox"]');
    expect(input.getAttribute("aria-label")).toBe("Sort column");
    expect(input.classList.contains("va-select")).toBe(true);
    expect(input.classList.contains("host-select")).toBe(true);
    expect(node(root, '[data-adapttable-part="sort-select"]')).toBe(input);
    expect(input.tabIndex).toBe(0);
    control.value?.focus();
    expect(document.activeElement).toBe(input);
  });

  it("opens its list on the layer above the table's pinned cells", async () => {
    const { root } = mount(() => h(VuesticSelect, { value: "a", options }));
    await tick();
    await open(root);
    const list = option(root, "Beta").closest(".va-dropdown__content-wrapper");
    expect(list?.classList.contains("adapttable-vuestic-ui-layer")).toBe(true);
  });

  it("requests one change and retains the selected option when the host rejects it", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(VuesticSelect, { value: "a", options, onChange: change })
    );
    await tick();
    await open(root);
    pickOption(option(root, "Beta"));
    await tick();
    expect(change).toHaveBeenCalledExactlyOnceWith("b");
    await open(root);
    expect(option(root, "Alpha").getAttribute("aria-selected")).toBe("true");
    expect(option(root, "Beta").getAttribute("aria-selected")).toBe("false");
  });

  it("follows an accepted host update without a second change request", async () => {
    const value = ref("a");
    const change = vi.fn((next: string) => {
      value.value = next;
    });
    const { root } = mount(() =>
      h(VuesticSelect, { value: value.value, options, onChange: change })
    );
    await tick();
    await open(root);
    pickOption(option(root, "Beta"));
    await tick();
    expect(value.value).toBe("b");
    expect(change).toHaveBeenCalledExactlyOnceWith("b");
    await open(root);
    expect(option(root, "Beta").getAttribute("aria-selected")).toBe("true");
    expect(option(root, "Alpha").getAttribute("aria-selected")).toBe("false");
  });

  it("leaves a disabled combobox out of the tab order and closed on activation", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(VuesticSelect, {
        value: "a",
        options,
        disabled: true,
        onChange: change,
      })
    );
    await tick();
    const input = node<HTMLElement>(root, '[role="combobox"]');
    expect(input.getAttribute("aria-disabled")).toBe("true");
    expect(input.tabIndex).toBe(-1);
    input.click();
    await tick();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(change).not.toHaveBeenCalled();
  });

  it("opens its list on Enter without picking an option, and leaves the next Enter to the list", async () => {
    const change = vi.fn();
    const visibleChange = vi.fn();
    const { root } = mount(() =>
      h(VuesticSelect, {
        value: "a",
        options,
        "aria-label": "Rows per page",
        onChange: change,
        onVisibleChange: visibleChange,
      })
    );
    await tick();
    const input = node<HTMLElement>(root, '[role="combobox"]');
    input.focus();
    const enter = () => {
      const event = new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      });
      input.dispatchEvent(event);
      return event;
    };
    expect(enter().defaultPrevented).toBe(true);
    await tick();
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(visibleChange).toHaveBeenLastCalledWith(true);
    expect(change).not.toHaveBeenCalled();
    let reachedList = false;
    root.addEventListener("keydown", () => {
      reachedList = true;
    });
    enter();
    expect(reachedList).toBe(true);
    expect(visibleChange).toHaveBeenCalledTimes(1);
  });

  it("leaves Enter alone while disabled", async () => {
    const { root } = mount(() =>
      h(VuesticSelect, { value: "a", options, disabled: true })
    );
    await tick();
    const input = node<HTMLElement>(root, '[role="combobox"]');
    const event = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(event);
    await tick();
    expect(event.defaultPrevented).toBe(false);
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps an Escape inside the open list from the surface around it", async () => {
    const outer = vi.fn();
    document.addEventListener("keydown", outer);
    try {
      const { root } = mount(() =>
        h(VuesticSelect, { value: "a", options, "aria-label": "Sort column" })
      );
      await tick();
      await open(root);
      const combobox = node<HTMLElement>(root, '[role="combobox"]');
      expect(combobox.getAttribute("aria-expanded")).toBe("true");
      option(root, "Beta").dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        })
      );
      await tick();
      expect(combobox.getAttribute("aria-expanded")).not.toBe("true");
      expect(outer).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener("keydown", outer);
    }
  });
});
