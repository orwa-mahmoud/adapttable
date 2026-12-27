import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick, ref } from "vue";

import { AntdDateInput } from "../src/controls/AntdDateInput";
import AntdInput from "../src/controls/AntdInput.vue";
import AntdSelect from "../src/controls/AntdSelect.vue";
import { AntdFilterSurface } from "../src/filters/AntdFilterSurface";
import { mount, node } from "./mount";

const anchors: HTMLElement[] = [];
afterEach(() => anchors.splice(0).forEach((anchor) => anchor.remove()));
async function tick() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 40));
  await nextTick();
}
function fixture(modal: boolean, accept = true, select = false) {
  const anchor = document.createElement("button");
  anchor.textContent = "Open filters";
  document.body.append(anchor);
  anchors.push(anchor);
  anchor.focus();
  const open = ref(true);
  const selectChange = vi.fn();
  const close = vi.fn((reason?: "escape" | "outside" | "done") => {
    if (accept) open.value = false;
    return reason;
  });
  const view = mount(() =>
    h(AntdFilterSurface, {
      open: open.value,
      modal,
      anchor,
      label: "Filter records",
      dir: "rtl",
      className: "host-panel",
      onClose: close,
      children: select
        ? h(AntdSelect, {
            teleported: true,
            value: "a",
            options: [
              { value: "a", label: "Alpha" },
              { value: "b", label: "Beta" },
            ],
            "aria-label": "Filter choice",
            onChange: selectChange,
          })
        : h(AntdInput, { value: "", "aria-label": "Filter name" }),
    })
  );
  return { ...view, anchor, open, close, selectChange };
}
function escape(element: HTMLElement) {
  element.dispatchEvent(
    // Ant Design Vue's select reads the legacy key code.
    new KeyboardEvent("keydown", {
      key: "Escape",
      keyCode: 27,
      which: 27,
      bubbles: true,
      cancelable: true,
    })
  );
}

function press(element: Element) {
  for (const type of ["mousedown", "mouseup"])
    element.dispatchEvent(
      new MouseEvent(type, { bubbles: true, cancelable: true })
    );
}

describe("Ant Design Vue filter overlays", () => {
  for (const modal of [false, true]) {
    const mode = modal ? "drawer" : "popover";
    it(`${mode}: keeps focus in the field for a composing or already-handled Escape`, async () => {
      const state = fixture(modal);
      await tick();
      const input = node<HTMLInputElement>(
        document,
        'input[aria-label="Filter name"]'
      );
      input.focus();
      await tick();
      for (const init of [{ isComposing: true }, {}]) {
        const event = new KeyboardEvent("keydown", {
          key: "Escape",
          keyCode: 27,
          which: 27,
          bubbles: true,
          cancelable: true,
          ...init,
        });
        if (!init.isComposing) event.preventDefault();
        input.dispatchEvent(event);
        await new Promise((resolve) => setTimeout(resolve, 30));
        await tick();
      }
      expect(state.close).not.toHaveBeenCalled();
      expect(state.open.value).toBe(true);
      expect(document.activeElement).toBe(input);
    });

    it(`${mode}: first Escape closes an open select and the next closes only the outer layer`, async () => {
      const state = fixture(modal, true, true);
      await tick();
      const input = node<HTMLInputElement>(
        document,
        'input[aria-label="Filter choice"]'
      );
      input.focus();
      input.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      await tick();
      expect(input.getAttribute("aria-expanded")).toBe("true");
      escape(input);
      await tick();
      expect(input.getAttribute("aria-expanded")).not.toBe("true");
      expect(state.close).not.toHaveBeenCalled();
      expect(state.open.value).toBe(true);
      escape(input);
      await tick();
      expect(state.close).toHaveBeenCalledExactlyOnceWith("escape");
      expect(state.open.value).toBe(false);
      expect(state.selectChange).not.toHaveBeenCalled();
      await vi.waitFor(() => expect(document.activeElement).toBe(state.anchor));
    });

    it(`${mode}: a press in the list of its select is not a press outside`, async () => {
      const state = fixture(modal, true, true);
      await tick();
      const input = node<HTMLInputElement>(
        document,
        'input[aria-label="Filter choice"]'
      );
      input.focus();
      input.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      await tick();
      const beta = [
        ...document.querySelectorAll<HTMLElement>(".ant-select-item-option"),
      ].find((item) => item.textContent?.trim() === "Beta");
      if (!beta) throw new Error("Missing option Beta");
      expect(beta.closest('[data-adapttable-part^="filters-"]')).toBeNull();
      press(beta);
      beta.click();
      await tick();
      expect(state.selectChange).toHaveBeenCalledExactlyOnceWith("b");
      expect(state.close).not.toHaveBeenCalled();
      expect(state.open.value).toBe(true);
      expect(document.activeElement).toBe(input);
    });

    it(`${mode}: a closed select requests outer Escape once and preserves rejected state and focus`, async () => {
      const state = fixture(modal, false, true);
      await tick();
      const input = node<HTMLInputElement>(
        document,
        'input[aria-label="Filter choice"]'
      );
      input.focus();
      expect(input.getAttribute("aria-expanded")).not.toBe("true");
      escape(input);
      await tick();
      expect(state.close).toHaveBeenCalledExactlyOnceWith("escape");
      expect(state.open.value).toBe(true);
      expect(document.activeElement).toBe(input);
      escape(input);
      await tick();
      expect(state.close).toHaveBeenCalledTimes(2);
      expect(state.open.value).toBe(true);
      expect(document.activeElement).toBe(input);
      expect(state.selectChange).not.toHaveBeenCalled();
    });
  }

  it("renders a named real nonmodal kit dialog with no backdrop", async () => {
    fixture(false);
    await tick();
    const surface = node(document, '[data-adapttable-part="filters-popover"]');
    const dialog = node(document, '[role="dialog"]');
    expect(surface.classList.contains("ant-card")).toBe(true);
    expect(surface.classList.contains("host-panel")).toBe(true);
    expect(dialog).toBe(surface);
    expect(surface.closest(".ant-popover")).not.toBeNull();
    expect(dialog.getAttribute("aria-label")).toBe("Filter records");
    expect(dialog.getAttribute("aria-modal")).not.toBe("true");
    expect(surface.getAttribute("dir")).toBe("rtl");
    expect(document.querySelector(".ant-drawer-mask")).toBeNull();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    await vi.waitFor(() => expect(document.activeElement).toBe(surface));
  });

  it.each(["control", "outside"])(
    "preserves %s focus when the popover finishes opening",
    async (destination) => {
      fixture(false);
      await tick();
      const input = node<HTMLInputElement>(
        document,
        'input[aria-label="Filter name"]'
      );
      const outside = document.createElement("button");
      document.body.append(outside);
      anchors.push(outside);
      const target = destination === "control" ? input : outside;
      target.focus();
      await vi.waitFor(() =>
        expect(document.querySelector(".ant-zoom-big-enter-active")).toBeNull()
      );
      await new Promise((resolve) => setTimeout(resolve, 60));
      expect(document.activeElement).toBe(target);
    }
  );

  it("requests accepted Escape once and restores the connected trigger", async () => {
    const state = fixture(false);
    await tick();
    const input = node<HTMLInputElement>(
      document,
      'input[aria-label="Filter name"]'
    );
    input.focus();
    escape(input);
    await tick();
    expect(state.close).toHaveBeenCalledExactlyOnceWith("escape");
    expect(state.open.value).toBe(false);
    await vi.waitFor(() => expect(document.activeElement).toBe(state.anchor));
    await vi.waitFor(() =>
      expect(
        document.querySelector('[data-adapttable-part="filters-popover"]')
      ).toBeNull()
    );
  });

  it("keeps the popover open for a press in the calendar of its date field", async () => {
    const anchor = document.createElement("button");
    document.body.append(anchor);
    anchors.push(anchor);
    const close = vi.fn();
    mount(() =>
      h(AntdFilterSurface, {
        open: true,
        dir: "ltr",
        modal: false,
        anchor,
        label: "Filter records",
        onClose: close,
        children: h(AntdDateInput, {
          value: "2024-03-05",
          teleported: true,
          "aria-label": "From",
        }),
      })
    );
    await tick();
    const input = node<HTMLInputElement>(document, 'input[aria-label="From"]');
    input.focus();
    press(input);
    await tick();
    const calendar = node(document, ".ant-picker-panel");
    expect(
      calendar.closest('[data-adapttable-part="filters-popover"]')
    ).toBeNull();
    press(calendar);
    expect(close).not.toHaveBeenCalled();
    press(document.body);
    expect(close).toHaveBeenCalledExactlyOnceWith("outside");
  });

  it("retains a rejected outside close without taking host state", async () => {
    const state = fixture(false, false);
    await tick();
    document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await tick();
    expect(state.close).toHaveBeenCalledExactlyOnceWith("outside");
    expect(state.open.value).toBe(true);
    expect(
      node(document, '[data-adapttable-part="filters-popover"]')
    ).not.toBeNull();
  });

  it("puts drawer semantics, marker and class on the actual kit dialog", async () => {
    fixture(true);
    await tick();
    const dialog = node<HTMLElement>(
      document,
      '[data-adapttable-part="filters-panel"]'
    );
    expect(dialog.classList.contains("ant-card")).toBe(true);
    expect(dialog.classList.contains("host-panel")).toBe(true);
    expect(dialog.getAttribute("role")).toBe("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.getAttribute("aria-label")).toBe("Filter records");
    expect(dialog.getAttribute("dir")).toBe("rtl");
    expect(dialog.closest(".ant-drawer")).not.toBeNull();
    expect(
      dialog.closest(".ant-drawer")?.querySelector(".ant-drawer-mask")
    ).not.toBeNull();
    expect(dialog.getAttribute("tabindex")).toBe("-1");
    await vi.waitFor(() =>
      expect(dialog.contains(document.activeElement)).toBe(true)
    );
  });

  it("keeps a rejected drawer Escape open and emits one close request", async () => {
    const state = fixture(true, false);
    await tick();
    const input = node<HTMLInputElement>(
      document,
      'input[aria-label="Filter name"]'
    );
    input.focus();
    escape(input);
    await tick();
    expect(state.close).toHaveBeenCalledExactlyOnceWith("escape");
    expect(state.open.value).toBe(true);
    expect(
      document.querySelector(
        '.ant-drawer-open [data-adapttable-part="filters-panel"]'
      )
    ).not.toBeNull();
    expect(document.activeElement).toBe(input);
  });
});
