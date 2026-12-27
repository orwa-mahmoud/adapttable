import { resolveLabels } from "@adapttable/core/locale";
import { afterEach, expect, it, vi } from "vitest";
import { createApp, h, nextTick, shallowRef } from "vue";

import type { SidePanelControlModel } from "../src/actions/contracts";
import {
  SidePanelChrome,
  SidePanelLayoutChrome,
  type SidePanelPresentation,
  type SidePanelPresentationProps,
  type SidePanelSlots,
} from "../src/actions/sidePanelChrome";
import { toVueAttrs } from "../src/attrs";

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.replaceChildren();
});
const slots: SidePanelSlots = {
  Frame: ({ children }) => h("aside", [children]),
  Tab: ({ panel, buttonProps }) =>
    h("button", toVueAttrs(buttonProps), panel.label),
  Close: ({ label, onClose }) => h("button", { onClick: onClose }, label),
};
const panels = [
  { key: "a", label: "Alpha", content: "Alpha content" },
  { key: "b", label: "Beta", content: "Beta content" },
];
const currentLabels = resolveLabels({});
function mount(render: () => ReturnType<typeof h>) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ render });
  app.mount(host);
  stops.push(() => app.unmount());
  return { host, stop: () => app.unmount() };
}
it("associates Unicode panel tabs with the selected body", async () => {
  const unicodePanels = [
    { key: "😀", label: "Smile", content: "Smile content" },
    { key: "ع", label: "Arabic", content: "Arabic content" },
  ];
  const open = shallowRef("😀");
  const { host } = mount(() =>
    h(SidePanelChrome, {
      model: {
        panels: unicodePanels,
        open: open.value,
        onOpenChange: (key) => {
          if (key !== null) open.value = key;
        },
      },
      labels: currentLabels,
      slots,
      dir: "rtl",
    })
  );
  await nextTick();
  const tabs = host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  const body = host.querySelector('[data-adapttable-part="side-panel-body"]')!;
  expect(tabs[0]!.id).toMatch(/-tab-1f600$/);
  expect(body.getAttribute("aria-labelledby")).toBe(tabs[0]!.id);
  expect(tabs[0]!.getAttribute("aria-controls")).toBe(body.id);
  tabs[1]!.click();
  await nextTick();
  expect(body.textContent).toBe("Arabic content");
  expect(body.getAttribute("aria-labelledby")).toBe(tabs[1]!.id);
  expect(tabs[1]!.getAttribute("aria-controls")).toBe(body.id);
});
it("requires a complete renderer and keeps controlled selection rejectable", async () => {
  const requests = vi.fn();
  const model = shallowRef<SidePanelControlModel>({
    panels,
    open: "a",
    onOpenChange: requests,
  });
  const snapshots: SidePanelPresentationProps[] = [];
  const presentation: SidePanelPresentation = (props) => {
    snapshots.push(props);
    return h("section", { "data-presentation": "" }, [
      typeof props.view.selected.content === "function"
        ? props.view.selected.content()
        : props.view.selected.content,
    ]);
  };
  const { host, stop } = mount(() =>
    h(SidePanelChrome, {
      model: model.value,
      labels: currentLabels,
      dir: "ltr",
      presentation,
    })
  );
  await nextTick();
  const first = snapshots.at(-1)!;
  expect(first.isCurrent()).toBe(true);
  expect(host.textContent).toBe("Alpha content");
  first.onSelect("b");
  expect(requests).toHaveBeenLastCalledWith("b");
  expect(host.textContent).toBe("Alpha content");
  first.onSelect("unknown");
  expect(requests).toHaveBeenCalledTimes(1);
  model.value = { panels, open: "b", onOpenChange: requests };
  await nextTick();
  expect(host.textContent).toBe("Beta content");
  first.onClose();
  first.onSelect("a");
  expect(requests).toHaveBeenCalledTimes(1);
  const second = snapshots.at(-1)!;
  second.onClose();
  expect(requests).toHaveBeenLastCalledWith(null);
  stop();
  second.onSelect("a");
  second.onClose();
  expect(requests).toHaveBeenCalledTimes(2);
  stops.pop();
});
it("retires replaced drivers and only accepts Escape outside nested overlays", async () => {
  const close = vi.fn();
  const captured: SidePanelPresentationProps[] = [];
  const make = (): SidePanelPresentation => (props) => {
    captured.push(props);
    return h("section", { onKeydown: props.onBodyKeyDown }, [
      h("button", "Body"),
      h("div", { role: "dialog" }, h("button", "Nested")),
    ]);
  };
  const driver = shallowRef(make());
  const model: SidePanelControlModel = {
    panels,
    open: "a",
    onOpenChange: close,
  };
  const { host } = mount(() =>
    h(SidePanelChrome, {
      model,
      labels: currentLabels,
      dir: "rtl",
      presentation: driver.value,
    })
  );
  await nextTick();
  const prior = captured.at(-1)!;
  driver.value = make();
  await nextTick();
  prior.onClose();
  expect(close).not.toHaveBeenCalled();
  host.querySelector('[role="dialog"] button')?.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    })
  );
  expect(close).not.toHaveBeenCalled();
  host.querySelector("button")?.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    })
  );
  expect(close).toHaveBeenCalledExactlyOnceWith(null);
});
it("keeps the existing required generic controls when no presentation is supplied", async () => {
  const change = vi.fn();
  const model: SidePanelControlModel = {
    panels,
    open: "a",
    onOpenChange: change,
  };
  const { host } = mount(() =>
    h(SidePanelChrome, { model, slots, labels: currentLabels, dir: "ltr" })
  );
  await nextTick();
  const tab = host.querySelector<HTMLElement>('[role="tab"]');
  expect(host.querySelector('[role="tabpanel"]')?.textContent).toBe(
    "Alpha content"
  );
  tab?.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    })
  );
  expect(change).toHaveBeenCalledExactlyOnceWith("b");
});

it("closes on Escape from a tab without telling what is around the panel", async () => {
  const change = vi.fn();
  const outside = vi.fn();
  document.body.addEventListener("keydown", outside);
  stops.push(() => document.body.removeEventListener("keydown", outside));
  const { host } = mount(() =>
    h(SidePanelChrome, {
      model: { panels, open: "a", onOpenChange: change },
      slots,
      labels: currentLabels,
      dir: "ltr",
    })
  );
  await nextTick();
  const tab = host.querySelector<HTMLElement>('[role="tab"]')!;
  tab.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
  );
  expect(change).toHaveBeenCalledExactlyOnceWith(null);
  expect(outside).not.toHaveBeenCalled();
});
it("leaves a key that a host's tab has used alone", async () => {
  const change = vi.fn();
  const { host } = mount(() =>
    h(SidePanelChrome, {
      model: { panels, open: "a", onOpenChange: change },
      slots,
      labels: currentLabels,
      dir: "ltr",
    })
  );
  await nextTick();
  for (const target of ['[role="tab"]', '[role="tabpanel"]']) {
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    event.preventDefault();
    host.querySelector(target)?.dispatchEvent(event);
  }
  expect(change).not.toHaveBeenCalled();
});
it("names the control a kit's side panel is missing", async () => {
  const failed = vi.fn();
  const host = document.createElement("div");
  const incomplete = { ...slots };
  Reflect.deleteProperty(incomplete, "Close");
  const app = createApp({
    render: () =>
      h(SidePanelChrome, {
        model: { panels, open: "a", onOpenChange: vi.fn() },
        slots: incomplete,
        labels: currentLabels,
        dir: "ltr",
      }),
  });
  app.config.errorHandler = failed;
  app.mount(host);
  stops.push(() => app.unmount());
  await nextTick();
  expect(String(failed.mock.calls[0]?.[0])).toContain(
    "requires the Close control slot"
  );
});
it("stands on the side it is given, under the table on a phone, and leaves no box when closed", async () => {
  const layout = shallowRef<{
    open: boolean;
    side?: "start" | "end";
    mobile?: boolean;
  }>({ open: true, side: "end" });
  const { host } = mount(() =>
    h(
      SidePanelLayoutChrome,
      { ...layout.value, panel: () => h("aside", "Panel") },
      { default: () => h("main", "Table") }
    )
  );
  const region = () =>
    host.querySelector<HTMLElement>('[data-adapttable-part="table-region"]');
  expect(region()?.style.flexDirection).toBe("row");
  layout.value = { open: true, side: "start" };
  await nextTick();
  expect(region()?.style.flexDirection).toBe("row-reverse");
  layout.value = { open: true, side: "start", mobile: true };
  await nextTick();
  expect(region()?.style.flexDirection).toBe("column");
  layout.value = { open: false };
  await nextTick();
  expect(region()).toBeNull();
  expect(host.textContent).toBe("Table");
});
