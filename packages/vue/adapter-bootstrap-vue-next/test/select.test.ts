import { describe, expect, it, vi } from "vitest";
import { h, nextTick, ref, shallowRef } from "vue";

import BvnSelect from "../src/controls/BvnSelect.vue";
import { KIT_MOTION_MS, mount, node } from "./mount";

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];
async function tick() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, KIT_MOTION_MS));
  await nextTick();
}
/** A user's pick in the native list: the browser sets the value, then fires change. */
function pick(select: HTMLSelectElement, value: string) {
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}
function option(select: HTMLSelectElement, label: string): HTMLOptionElement {
  const result = [...select.options].find(
    (item) => item.textContent?.trim() === label
  );
  if (!result) throw new Error(`Missing option ${label}`);
  return result;
}
function enter(select: HTMLSelectElement): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: "Enter",
    bubbles: true,
    cancelable: true,
  });
  select.dispatchEvent(event);
  return event;
}

describe("BootstrapVue Next controlled select", () => {
  it("keeps native naming and supported focus while styling the kit select", async () => {
    const control = shallowRef<{ focus(): void }>();
    const { root } = mount(() =>
      h(BvnSelect, {
        ref: control,
        value: "a",
        options,
        "aria-label": "Sort column",
        class: "host-select",
        "data-adapttable-part": "sort-select",
      })
    );
    await tick();
    const select = node<HTMLSelectElement>(root, "select");
    expect(select.getAttribute("aria-label")).toBe("Sort column");
    // BootstrapVue Next's select is the native element itself, so the part,
    // the host class and the kit's own class meet on it.
    expect(select.matches(".form-select.form-select-sm.host-select")).toBe(
      true
    );
    expect(node(root, '[data-adapttable-part="sort-select"]')).toBe(select);
    expect(option(select, "Alpha").selected).toBe(true);
    control.value?.focus();
    expect(document.activeElement).toBe(select);
  });

  it("requests one change and retains the selected option when the host rejects it", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(BvnSelect, { value: "a", options, onChange: change })
    );
    await tick();
    const select = node<HTMLSelectElement>(root, "select");
    pick(select, "b");
    await tick();
    expect(change).toHaveBeenCalledExactlyOnceWith("b");
    expect(select.value).toBe("a");
    expect(option(select, "Alpha").selected).toBe(true);
    expect(option(select, "Beta").selected).toBe(false);
  });

  it("follows an accepted host update without a second change request", async () => {
    const value = ref("a");
    const change = vi.fn((next: string) => {
      value.value = next;
    });
    const { root } = mount(() =>
      h(BvnSelect, { value: value.value, options, onChange: change })
    );
    await tick();
    const select = node<HTMLSelectElement>(root, "select");
    pick(select, "b");
    await tick();
    expect(value.value).toBe("b");
    expect(change).toHaveBeenCalledExactlyOnceWith("b");
    expect(option(select, "Beta").selected).toBe(true);
    expect(option(select, "Alpha").selected).toBe(false);
    value.value = "a";
    await tick();
    expect(select.value).toBe("a");
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("keeps its native select disabled and requests nothing", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(BvnSelect, {
        value: "a",
        options,
        disabled: true,
        onChange: change,
      })
    );
    await tick();
    const select = node<HTMLSelectElement>(root, "select");
    expect(select.disabled).toBe(true);
    select.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await tick();
    expect(select.value).toBe("a");
    expect(change).not.toHaveBeenCalled();
  });

  it("leaves Enter to the browser's own list without picking an option", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(BvnSelect, {
        value: "a",
        options,
        "aria-label": "Rows per page",
        onChange: change,
      })
    );
    await tick();
    const select = node<HTMLSelectElement>(root, "select");
    select.focus();
    let reachedPage = false;
    root.addEventListener("keydown", () => {
      reachedPage = true;
    });
    expect(enter(select).defaultPrevented).toBe(false);
    await tick();
    expect(reachedPage).toBe(true);
    expect(change).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(select);
    // A keyboard pick in the open list arrives as one native change.
    pick(select, "b");
    await tick();
    expect(change).toHaveBeenCalledExactlyOnceWith("b");
  });

  it("leaves Enter alone while disabled", async () => {
    const change = vi.fn();
    const { root } = mount(() =>
      h(BvnSelect, { value: "a", options, disabled: true, onChange: change })
    );
    await tick();
    const select = node<HTMLSelectElement>(root, "select");
    const event = enter(select);
    await tick();
    expect(event.defaultPrevented).toBe(false);
    expect(select.value).toBe("a");
    expect(change).not.toHaveBeenCalled();
  });
});
