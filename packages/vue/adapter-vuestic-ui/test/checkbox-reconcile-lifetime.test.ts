import { describe, expect, it, vi } from "vitest";
import {
  defineComponent,
  h,
  KeepAlive,
  nextTick,
  onDeactivated,
  ref,
} from "vue";

import VuesticCheckbox from "../src/controls/VuesticCheckbox.vue";
import { mount, node } from "./mount";
const tick = async () => {
  await nextTick();
  await nextTick();
};
// Vuestic UI itself restores a controlled input synchronously, before it
// emits the change. Writes seen after the host's handler runs belong to the kit.
let current: ReturnType<typeof observe> | undefined;
const forgetNativeWrites = () => {
  current?.checked.mockClear();
  current?.mixed.mockClear();
};
function observe(input: HTMLInputElement) {
  const spies = {
    checked: vi.spyOn(input, "checked", "set"),
    mixed: vi.spyOn(input, "indeterminate", "set"),
  };
  current = spies;
  return spies;
}
/**
 * A pointer press on Vuestic UI's checkbox lands on the square around its
 * visually hidden input, whose container toggles it.
 */
function press(input: HTMLInputElement): void {
  const container = input.closest<HTMLElement>(".va-checkbox__input-container");
  if (!container) throw new Error("Missing the checkbox container");
  container.click();
}
describe("Vuestic UI checkbox queued reconciliation ownership", () => {
  it("does not write after its change handler synchronously unmounts the owner", async () => {
    const changed = vi.fn(() => {
      forgetNativeWrites();
      view.unmount();
    });
    const view = mount(() =>
      h(VuesticCheckbox, {
        checked: false,
        indeterminate: true,
        label: "Select",
        onChange: changed,
      })
    );
    await tick();
    const input = node<HTMLInputElement>(view.root, "input");
    const writes = observe(input);
    press(input);
    await tick();
    expect(changed).toHaveBeenCalledExactlyOnceWith(true);
    expect(input.isConnected).toBe(false);
    expect(writes.checked).not.toHaveBeenCalled();
    expect(writes.mixed).not.toHaveBeenCalled();
  });
  it("retires the queued write during KeepAlive deactivation and reconciles on the next activation", async () => {
    const visible = ref(true);
    let retired = false;
    const changed = vi.fn(() => {
      forgetNativeWrites();
      visible.value = false;
    });
    const Child = defineComponent({
      setup() {
        onDeactivated(() => {
          retired = true;
        });
        return () =>
          h(VuesticCheckbox, {
            checked: false,
            indeterminate: true,
            label: "Select",
            onChange: changed,
          });
      },
    });
    const view = mount(() =>
      h(KeepAlive, null, {
        default: () => (visible.value ? h(Child) : h("span")),
      })
    );
    await tick();
    const input = node<HTMLInputElement>(view.root, "input");
    const writes = observe(input);
    press(input);
    await tick();
    expect(retired).toBe(true);
    expect(changed).toHaveBeenCalledExactlyOnceWith(true);
    expect(input.isConnected).toBe(false);
    expect(writes.checked).not.toHaveBeenCalled();
    expect(writes.mixed).not.toHaveBeenCalled();
    visible.value = true;
    await tick();
    expect(node(view.root, "input")).toBe(input);
    expect(input.checked).toBe(false);
    expect(input.indeterminate).toBe(true);
    expect(writes.checked).toHaveBeenCalledExactlyOnceWith(false);
    expect(writes.mixed).toHaveBeenCalledExactlyOnceWith(true);
  });
  it("does not repaint a detached native input or its physical replacement", async () => {
    let replacement: HTMLInputElement | undefined;
    let replacementWrites: ReturnType<typeof observe> | undefined;
    const changed = vi.fn(() => {
      forgetNativeWrites();
      replacement = document.createElement("input");
      replacement.type = "checkbox";
      replacementWrites = observe(replacement);
      input.replaceWith(replacement);
    });
    const view = mount(() =>
      h(VuesticCheckbox, {
        checked: false,
        indeterminate: true,
        label: "Select",
        onChange: changed,
      })
    );
    await tick();
    const input = node<HTMLInputElement>(view.root, "input");
    const writes = observe(input);
    press(input);
    await tick();
    expect(input.isConnected).toBe(false);
    expect(node(view.root, "input")).toBe(replacement);
    expect(writes.checked).not.toHaveBeenCalled();
    expect(writes.mixed).not.toHaveBeenCalled();
    expect(replacementWrites?.checked).not.toHaveBeenCalled();
    expect(replacementWrites?.mixed).not.toHaveBeenCalled();
  });
  it("retires a replaced keyed control and leaves the successor's values intact", async () => {
    const key = ref("old");
    const changed = vi.fn(() => {
      forgetNativeWrites();
      key.value = "new";
    });
    const view = mount(() =>
      h(VuesticCheckbox, {
        key: key.value,
        checked: false,
        indeterminate: key.value === "old",
        label: "Select",
        onChange: changed,
      })
    );
    await tick();
    const old = node<HTMLInputElement>(view.root, "input");
    const writes = observe(old);
    press(old);
    await tick();
    const successor = node<HTMLInputElement>(view.root, "input");
    expect(successor).not.toBe(old);
    expect(old.isConnected).toBe(false);
    expect(writes.checked).not.toHaveBeenCalled();
    expect(writes.mixed).not.toHaveBeenCalled();
    expect(successor.checked).toBe(false);
    expect(successor.indeterminate).toBe(false);
    press(successor);
    await tick();
    expect(changed).toHaveBeenCalledTimes(2);
    expect(successor.checked).toBe(false);
  });
  it("retires the old activation and lets the replacement ref owner reconcile once", async () => {
    const second = vi.fn();
    const owner = ref<(input: HTMLInputElement | null) => void>(
      () => undefined
    );
    const changed = vi.fn(() => {
      owner.value = second;
    });
    const view = mount(() =>
      h(VuesticCheckbox, {
        checked: false,
        label: "Select",
        inputRef: owner.value,
        onChange: changed,
      })
    );
    await tick();
    const input = node<HTMLInputElement>(view.root, "input");
    const writes = observe(input);
    second.mockImplementation((target: unknown) => {
      if (target) {
        writes.checked.mockClear();
        writes.mixed.mockClear();
      }
    });
    press(input);
    await tick();
    expect(second).toHaveBeenCalledExactlyOnceWith(input);
    expect(writes.checked).toHaveBeenCalledExactlyOnceWith(false);
    expect(writes.mixed).toHaveBeenCalledExactlyOnceWith(false);
    expect(input.checked).toBe(false);
  });
});
