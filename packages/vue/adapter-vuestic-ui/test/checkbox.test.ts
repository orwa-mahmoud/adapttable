import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick, ref } from "vue";
import { renderToString } from "vue/server-renderer";

import { vuesticSelectionCheckbox } from "../src/controls/checkbox";
import VuesticCheckbox from "../src/controls/VuesticCheckbox.vue";
import { mount, node } from "./mount";

const settle = async () => {
  await nextTick();
  await nextTick();
};
/**
 * A pointer press on Vuestic UI's checkbox lands on its square, whose
 * container toggles it; a press on the visually hidden input itself is stopped.
 */
function activate(root: ParentNode): void {
  node<HTMLElement>(root, ".va-checkbox__input-container").click();
}

describe("Vuestic UI compound checkbox", () => {
  it("keeps the public part and class on the kit host and labels its input", async () => {
    const { root } = mount(() =>
      h(VuesticCheckbox, {
        checked: true,
        indeterminate: true,
        label: "Select all rows",
        id: "all-rows",
        tabindex: -1,
        class: "selection-hook",
        "data-adapttable-part": "selection-checkbox",
      })
    );
    await settle();
    const host = node<HTMLElement>(root, "div.va-checkbox");
    const input = node<HTMLInputElement>(root, "input");
    expect(host.dataset.adapttablePart).toBe("selection-checkbox");
    expect(host.classList.contains("selection-hook")).toBe(true);
    // The name is spoken from the input; no visible label is drawn.
    expect(input.getAttribute("aria-label")).toBe("Select all rows");
    expect(host.querySelector("label")).toBeNull();
    expect(input.getAttribute("aria-checked")).toBe("mixed");
    expect(input.id).toBe("all-rows");
    expect(input.tabIndex).toBe(-1);
    expect(input.checked).toBe(true);
    expect(input.indeterminate).toBe(true);
  });

  it("requests once per input change and restores rejected controlled values", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(VuesticCheckbox, {
        checked: false,
        label: "Select row",
        onChange: change,
      })
    );
    const input = node<HTMLInputElement>(root, "input");
    activate(root);
    await settle();
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenLastCalledWith(true);
    expect(input.checked).toBe(false);
    activate(root);
    await settle();
    expect(change).toHaveBeenCalledTimes(2);
    expect(input.checked).toBe(false);
  });

  it("renders accepted state and prevents disabled and readonly edits", async () => {
    const value = ref(false);
    const change = vi.fn((next: boolean) => {
      value.value = next;
    });
    const { root } = mount(() =>
      h(VuesticCheckbox, {
        checked: value.value,
        label: "Select row",
        onChange: change,
      })
    );
    activate(root);
    await settle();
    expect(value.value).toBe(true);
    expect(node<HTMLInputElement>(root, "input").checked).toBe(true);
    for (const property of ["disabled", "readonly"] as const) {
      const locked = mount(() =>
        h(VuesticCheckbox, {
          checked: false,
          label: "Locked row",
          [property]: true,
          onChange: change,
        })
      );
      activate(locked.root);
      await settle();
      expect(change).toHaveBeenCalledTimes(1);
      locked.unmount();
    }
  });

  it("emits one request for a key press on its focused input and one for a label click", async () => {
    const value = ref(false);
    const change = vi.fn((next: boolean) => {
      value.value = next;
    });
    const { root } = mount(() =>
      h(VuesticCheckbox, {
        checked: value.value,
        label: "Select row",
        labelVisible: true,
        onChange: change,
      })
    );
    const input = node<HTMLInputElement>(root, "input");
    input.focus();
    const space = new KeyboardEvent("keydown", {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
    await settle();
    expect(change).toHaveBeenCalledExactlyOnceWith(true);
    expect(input.checked).toBe(true);
    expect(document.activeElement).toBe(input);
    node<HTMLLabelElement>(root, "label.va-checkbox__label").click();
    await settle();
    expect(change.mock.calls).toEqual([[true], [false]]);
    expect(input.checked).toBe(false);
  });

  it("restores rejected mixed state after every real native change", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(VuesticCheckbox, {
        checked: false,
        indeterminate: true,
        label: "Select all",
        onChange: change,
      })
    );
    const input = node<HTMLInputElement>(root, "input");
    for (let count = 1; count <= 2; count += 1) {
      activate(root);
      await settle();
      expect(change).toHaveBeenCalledTimes(count);
      expect(change).toHaveBeenLastCalledWith(true);
      expect(input.checked).toBe(false);
      expect(input.indeterminate).toBe(true);
    }
  });

  it("forwards its associated input ref and clears it on destruction", async () => {
    const inputRef = vi.fn();
    const { root, unmount } = mount(() =>
      h(VuesticCheckbox, { checked: false, label: "Select row", inputRef })
    );
    await settle();
    const input = node<HTMLInputElement>(root, "input");
    expect(inputRef).toHaveBeenLastCalledWith(input);
    input.focus();
    expect(document.activeElement).toBe(input);
    unmount();
    expect(inputRef).toHaveBeenLastCalledWith(null);
  });

  it("requests one change from a real label activation", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(VuesticCheckbox, {
        checked: false,
        label: "Select row",
        labelVisible: true,
        onChange: change,
      })
    );
    await settle();
    const label = node<HTMLLabelElement>(root, "label.va-checkbox__label");
    expect(label.control).toBe(node(root, "input"));
    label.click();
    await settle();
    expect(change).toHaveBeenCalledExactlyOnceWith(true);
    expect(node<HTMLInputElement>(root, "input").checked).toBe(false);
  });

  it("releases a replaced control ref before forwarding the new input", async () => {
    const key = ref("first");
    const inputRef = vi.fn();
    const { root } = mount(() =>
      h(VuesticCheckbox, {
        key: key.value,
        checked: false,
        label: "Select row",
        labelVisible: true,
        inputRef,
      })
    );
    await settle();
    const first = node<HTMLInputElement>(root, "input");
    expect(inputRef).toHaveBeenLastCalledWith(first);
    inputRef.mockClear();
    key.value = "second";
    await settle();
    const second = node<HTMLInputElement>(root, "input");
    expect(second).not.toBe(first);
    expect(inputRef.mock.calls[0]).toEqual([null]);
    expect(inputRef).toHaveBeenLastCalledWith(second);
    expect(
      node<HTMLLabelElement>(root, "label.va-checkbox__label").control
    ).toBe(second);
  });

  it("preserves nested label names and supplied IDs across SSR hydration", async () => {
    const render = () =>
      h("div", [
        h(VuesticCheckbox, {
          checked: false,
          id: "row-a",
          label: "Select Alice",
          labelVisible: true,
        }),
        h(VuesticCheckbox, {
          checked: true,
          id: "row-b",
          label: "Select Bob",
          labelVisible: true,
        }),
      ]);
    const server = createSSRApp(render);
    const html = await renderToString(server);
    const root = document.createElement("div");
    root.innerHTML = html;
    document.body.append(root);
    const labels = [
      ...root.querySelectorAll<HTMLLabelElement>("label.va-checkbox__label"),
    ];
    expect(labels).toHaveLength(2);
    expect(labels.map((label) => label.textContent)).toEqual([
      "Select Alice",
      "Select Bob",
    ]);
    expect(
      labels.every((label) => label.control instanceof HTMLInputElement)
    ).toBe(true);
    const warnings: unknown[][] = [];
    const warn = vi
      .spyOn(console, "warn")
      .mockImplementation((...args) => warnings.push(args));
    const errors = vi
      .spyOn(console, "error")
      .mockImplementation((...args) => warnings.push(args));
    const client = createSSRApp(render);
    try {
      client.mount(root);
      await settle();
      expect(node<HTMLInputElement>(root, "#row-a").checked).toBe(false);
      expect(node<HTMLInputElement>(root, "#row-b").checked).toBe(true);
      expect(root.querySelectorAll("#row-a")).toHaveLength(1);
      expect(root.querySelectorAll("#row-b")).toHaveLength(1);
      expect(warnings).toEqual([]);
    } finally {
      client.unmount();
      root.remove();
      warn.mockRestore();
      errors.mockRestore();
    }
  });
  it("writes the spoken state when it changes and not when the box redraws", async () => {
    const checked = ref(false);
    const label = ref("Select row");
    const { root } = mount(() =>
      h(VuesticCheckbox, { checked: checked.value, label: label.value })
    );
    await settle();
    const input = node<HTMLInputElement>(root, "input");
    const written: MutationRecord[] = [];
    const observer = new MutationObserver((records) =>
      written.push(...records)
    );
    observer.observe(input, { attributeFilter: ["aria-checked"] });
    label.value = "Select Ada";
    await settle();
    expect(input.getAttribute("aria-label")).toBe("Select Ada");
    expect(written).toHaveLength(0);
    checked.value = true;
    await settle();
    expect(input.getAttribute("aria-checked")).toBe("true");
    expect(input.checked).toBe(true);
    observer.disconnect();
  });

  it("stays a checkbox while its row goes away", async () => {
    const { root, unmount } = mount(() =>
      vuesticSelectionCheckbox({
        attrs: { type: "checkbox", "aria-label": "Select row" },
        checked: true,
        indeterminate: false,
        onToggle: () => undefined,
      })
    );
    await settle();
    const input = node<HTMLInputElement>(root, "input");
    unmount();
    expect(input.type).toBe("checkbox");
  });
});
