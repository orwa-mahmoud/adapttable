import { createApp, h, nextTick, shallowRef, type VNode } from "vue";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import VuetifyDateInput from "../src/controls/VuetifyDateInput.vue";

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});
function mount(render: () => VNode): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ setup: () => render }).use(
    createVuetify({
      ssr: true,
      icons: { defaultSet: "mdi", aliases, sets: { mdi } },
    })
  );
  app.mount(host);
  cleanups.push(() => {
    app.unmount();
    host.remove();
  });
  return host;
}
async function settle(): Promise<void> {
  await nextTick();
  await nextTick();
}
/** Long enough for Vuetify's overlay stack, which settles on a timer. */
async function pause(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 25));
  await settle();
}
async function key(target: HTMLElement, value: string): Promise<void> {
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: value,
      bubbles: true,
      cancelable: true,
    })
  );
  await settle();
}
function field(host: ParentNode): HTMLInputElement {
  const input = host.querySelector<HTMLInputElement>(".v-date-input input");
  if (!input) throw new Error("Missing Vuetify date field");
  return input;
}
/** A day the way the field's own placeholder spells it. */
function dayText(input: HTMLInputElement, day: string): string {
  return input.placeholder
    .replace(/y+/, day.slice(0, 4))
    .replace(/m+/, day.slice(5, 7))
    .replace(/d+/, day.slice(8, 10));
}
/** The field's calendar, while Vuetify shows it. */
const calendar = () =>
  document.querySelector(".v-overlay--active [data-adapttable-date-menu]");

it("shows the held day in the reader's format and hands back YYYY-MM-DD", async () => {
  const value = shallowRef("2026-03-08");
  const changed = vi.fn((next: string) => {
    value.value = next;
  });
  const host = mount(() =>
    h(VuetifyDateInput, {
      attrs: { "aria-label": "Joined" },
      value: value.value,
      onChange: changed,
    })
  );
  await settle();
  const input = field(host);
  expect(input.getAttribute("aria-label")).toBe("Joined");
  expect(input.value).toBe(dayText(input, "2026-03-08"));
  input.focus();
  input.value = dayText(input, "2026-03-09");
  await key(input, "Enter");
  expect(changed).toHaveBeenLastCalledWith("2026-03-09");
  expect(input.value).toBe(dayText(input, "2026-03-09"));
});

it("hands back empty text when the field is cleared", async () => {
  const changed = vi.fn();
  const host = mount(() =>
    h(VuetifyDateInput, {
      attrs: { "aria-label": "Joined" },
      value: "2026-03-08",
      onChange: changed,
    })
  );
  await settle();
  const input = field(host);
  input.focus();
  input.value = "";
  await key(input, "Enter");
  expect(changed).toHaveBeenLastCalledWith("");
});

it("shows nothing for text that names no day", async () => {
  const host = mount(() =>
    h(VuetifyDateInput, {
      attrs: { "aria-label": "Joined" },
      value: "2026-02-31",
      onChange: () => undefined,
    })
  );
  await settle();
  expect(field(host).value).toBe("");
});

it("opens Vuetify's calendar on Enter in a filter and leaves Enter to a cell editor", async () => {
  const filter = mount(() =>
    h(VuetifyDateInput, {
      attrs: { "aria-label": "Joined" },
      value: "2026-03-08",
      onChange: () => undefined,
    })
  );
  await settle();
  const filterInput = field(filter);
  filterInput.focus();
  await key(filterInput, "Enter");
  await pause();
  expect(calendar()).not.toBeNull();
  await key(filterInput, "Escape");
  await pause();
  expect(calendar()).toBeNull();

  const onKeyDown = vi.fn();
  const onBlur = vi.fn();
  const editor = mount(() =>
    h(VuetifyDateInput, {
      attrs: { "aria-label": "Joined" },
      value: "2026-03-08",
      onChange: () => undefined,
      editor: { onBlur, onKeyDown },
    })
  );
  await settle();
  const editorInput = field(editor);
  editorInput.focus();
  await key(editorInput, "Enter");
  await pause();
  expect(onKeyDown).toHaveBeenCalledTimes(1);
  expect(calendar()).toBeNull();
  // A click still opens the calendar after Enter was the editor's.
  editorInput.click();
  await pause();
  expect(calendar()).not.toBeNull();
  expect(onBlur).not.toHaveBeenCalled();
});
