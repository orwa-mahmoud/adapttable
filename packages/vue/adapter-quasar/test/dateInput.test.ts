import { mount } from "@vue/test-utils";
import { QDate, QIcon, Quasar } from "quasar";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, shallowRef } from "vue";

import { isCalendarDay } from "../src/controls/calendarDay";
import QuasarDateInput from "../src/controls/QuasarDateInput.vue";

const wrappers: ReturnType<typeof mount>[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
});
const settle = async () => {
  await nextTick();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 30));
  await nextTick();
};
function dateField(
  initial: string,
  options: { accept?: boolean; onPopup?: (open: boolean) => void } = {}
) {
  const value = shallowRef(initial);
  const changed = vi.fn((next: string) => {
    if (options.accept !== false) value.value = next;
  });
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(QuasarDateInput, {
          control: {
            attrs: { "data-adapttable-part": "filter-input" },
            label: "Joined",
            value: value.value,
            type: "date",
            onChange: changed,
          },
          onPopup: options.onPopup,
        }),
    }),
    { attachTo: document.body, global: { plugins: [Quasar] } }
  );
  wrappers.push(wrapper);
  const input = wrapper.get<HTMLInputElement>("input");
  return { wrapper, input, value, changed };
}

describe("a complete calendar day", () => {
  it.each(["2026-01-01", "2024-02-29", "0099-06-05"])("accepts %s", (text) => {
    expect(isCalendarDay(text)).toBe(true);
  });
  it.each(["", "2026-1", "2026-02-31", "2026-13-01", "2026-10-07T10:30"])(
    "refuses %j",
    (text) => {
      expect(isCalendarDay(text)).toBe(false);
    }
  );
});

describe("Quasar's date field over YYYY-MM-DD text", () => {
  it("shows the held day and names the native field", async () => {
    const { input, wrapper } = dateField("2026-10-06");
    await settle();
    expect(input.element.value).toBe("2026-10-06");
    expect(input.attributes("aria-label")).toBe("Joined");
    expect(input.attributes("data-adapttable-part")).toBe("filter-input");
    expect(wrapper.findComponent(QIcon).exists()).toBe(true);
  });

  it("hands on a whole day or none, never one still being typed", async () => {
    const { input, changed } = dateField("");
    await settle();
    await input.setValue("2026-1");
    await settle();
    expect(changed).not.toHaveBeenCalled();
    await input.setValue("2026-02-31");
    await settle();
    expect(changed).not.toHaveBeenCalled();
    await input.setValue("2026-10-07");
    await settle();
    expect(changed).toHaveBeenLastCalledWith("2026-10-07");
    await input.setValue("");
    await settle();
    expect(changed).toHaveBeenLastCalledWith("");
  });

  it("drops an unfinished day when the field is left", async () => {
    const { input, changed } = dateField("2026-10-06");
    await settle();
    input.element.focus();
    await settle();
    await input.setValue("2026-1");
    await settle();
    expect(input.element.value).toBe("2026-1");
    input.element.blur();
    await settle();
    expect(changed).not.toHaveBeenCalled();
    expect(input.element.value).toBe("2026-10-06");
  });

  it("opens Quasar's calendar from the field's icon and takes the picked day", async () => {
    const onPopup = vi.fn();
    const { wrapper, changed, input } = dateField("2026-10-06", { onPopup });
    await settle();
    input.element.focus();
    const icon = wrapper.getComponent(QIcon).element.parentElement;
    if (!icon) throw new Error("Missing the calendar icon's anchor");
    const press = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
    });
    icon.dispatchEvent(press);
    // The press leaves focus in the field.
    expect(press.defaultPrevented).toBe(true);
    icon.click();
    await settle();
    const calendar = wrapper.getComponent(QDate);
    expect(calendar.props("modelValue")).toBe("2026-10-06");
    expect(calendar.props("mask")).toBe("YYYY-MM-DD");
    // The editor hears of the calendar as it starts to open and to close.
    expect(onPopup).toHaveBeenLastCalledWith(true);
    calendar.vm.$emit("update:model-value", "2026-10-15", "add-day");
    await settle();
    expect(onPopup).toHaveBeenLastCalledWith(false);
    expect(changed).toHaveBeenLastCalledWith("2026-10-15");
    expect(input.element.value).toBe("2026-10-15");
    expect(document.activeElement).toBe(input.element);
  });

  it("clears the day when the calendar unselects it", async () => {
    const { wrapper, changed } = dateField("2026-10-06");
    await settle();
    wrapper.getComponent(QIcon).element.parentElement?.click();
    await settle();
    wrapper.getComponent(QDate).vm.$emit("update:model-value", null);
    await settle();
    expect(changed).toHaveBeenLastCalledWith("");
  });
});
