import { afterEach, expect, it, vi } from "vitest";
import { h, nextTick, shallowRef } from "vue";

import { TableAssistant, type TableAssistantProps } from "../src/assistant";
import { mount as mountApp } from "./mount";

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.replaceChildren();
});
async function flush() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 25));
  await nextTick();
}
const part = (name: string) => `[data-adapttable-part="${name}"]`;
function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
function mount(render: () => ReturnType<typeof h>) {
  const view = mountApp(render);
  stops.push(view.unmount);
  return view.root;
}
/** Picks `label` on a native select, as a user's choice in its list does. */
async function choose(select: HTMLSelectElement, label: string) {
  const option = [...select.options].find(
    (node) => node.textContent?.trim() === label
  );
  if (!option) throw new Error(`Missing option ${label}`);
  select.value = option.value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await flush();
}
function view(): TableAssistantProps["assistant"] {
  return {
    status: "ready",
    messages: [],
    draft: "",
    setDraft: vi.fn(),
    send: vi.fn(),
    stop: vi.fn(),
    suggestions: [
      { id: "one", title: "Find Ada", description: "Locate a matching row" },
    ],
    runSuggestion: vi.fn(),
  };
}
it("selects a language through the genuine BFormSelect, then disables it while listening", async () => {
  const language = vi.fn();
  const start = vi.fn();
  const stop = vi.fn();
  const speech = shallowRef<NonNullable<TableAssistantProps["speech"]>>({
    available: true,
    state: { status: "idle", language: "en", interim: "" },
    languages: ["en", "fr"],
    setLanguage: language,
    start,
    stop,
  });
  const assistant = view();
  mount(() =>
    h(TableAssistant, {
      assistant,
      speech: speech.value,
      open: true,
      onOpenChange: vi.fn(),
    })
  );
  await flush();
  const trigger = element<HTMLSelectElement>(part("assistant-voice-language"));
  expect(trigger.classList.contains("form-select")).toBe(true);
  await choose(trigger, "fr");
  expect(language).toHaveBeenCalledExactlyOnceWith("fr");
  // The select stays on the host's language until the host changes it.
  expect(trigger.selectedOptions[0]?.textContent?.trim()).toBe("en");
  element<HTMLButtonElement>(part("assistant-voice")).click();
  expect(start).toHaveBeenCalledTimes(1);
  speech.value = {
    ...speech.value,
    state: { status: "listening", language: "en", interim: "Ada" },
  };
  await flush();
  expect(trigger.disabled).toBe(true);
  expect(element(part("assistant-voice-status")).textContent).toBe("Listening");
  element<HTMLButtonElement>(part("assistant-voice")).click();
  expect(stop).toHaveBeenCalledTimes(1);
});
it("selects current suggestions and rejects a retired menu item after suggestions change", async () => {
  const first = view();
  const selected = vi.fn();
  const assistant = shallowRef<TableAssistantProps["assistant"]>({
    ...first,
    runSuggestion: selected,
  });
  mount(() =>
    h(TableAssistant, {
      assistant: assistant.value,
      open: true,
      onOpenChange: vi.fn(),
    })
  );
  await flush();
  const trigger = element<HTMLButtonElement>(part("assistant-examples-menu"));
  // BootstrapVue Next's dropdown leaves through its own transition, and may
  // keep its hidden element in the page: gone is what a reader no longer sees.
  const isShown = () => {
    const menu = document.querySelector<HTMLElement>('[role="menu"]');
    return menu !== null && menu.style.display !== "none";
  };
  const menuGone = () => vi.waitFor(() => expect(isShown()).toBe(false));
  // A press while the menu still leaves opens it once it has left.
  const openedItem = async () => {
    trigger.click();
    return vi.waitFor(() => {
      expect(isShown()).toBe(true);
      return element<HTMLElement>('[role="menuitem"]');
    });
  };
  const old = await openedItem();
  expect(old.textContent).toContain("Locate a matching row");
  old.click();
  await flush();
  expect(selected).toHaveBeenCalledExactlyOnceWith("one");
  await menuGone();
  const retired = await openedItem();
  assistant.value = {
    ...assistant.value,
    suggestions: [{ id: "two", title: "Current shortcut" }],
  };
  await menuGone();
  retired.click();
  await flush();
  expect(selected).toHaveBeenCalledTimes(1);
  const current = await openedItem();
  expect(current.textContent?.trim()).toBe("Current shortcut");
  current.click();
  await flush();
  expect(selected).toHaveBeenLastCalledWith("two");
});
it("routes the drawer overlay dismissal once and honors rejected then accepted host close", async () => {
  const open = shallowRef(true);
  const accept = shallowRef(false);
  const changed = vi.fn((next: boolean) => {
    if (accept.value) open.value = next;
  });
  const assistant = view();
  mount(() =>
    h(TableAssistant, {
      assistant,
      open: open.value,
      onOpenChange: changed,
      presentation: "sheet",
    })
  );
  await flush();
  const dismiss = async () => {
    const overlay = element<HTMLElement>(".offcanvas-backdrop");
    for (const type of ["mousedown", "mouseup", "click"])
      overlay.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
    await flush();
  };
  await dismiss();
  expect(changed).toHaveBeenCalledExactlyOnceWith(false);
  expect(document.querySelector(part("assistant-sheet"))).not.toBeNull();
  accept.value = true;
  await dismiss();
  expect(changed).toHaveBeenCalledTimes(2);
  expect(document.querySelector(part("assistant-sheet"))).toBeNull();
});
