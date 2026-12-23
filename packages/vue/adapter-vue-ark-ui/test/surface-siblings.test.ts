import { afterEach, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, shallowRef } from "vue";

import { ArkSurface } from "../src/controls/ArkSurface";

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  document.body.replaceChildren();
});

/** Two popovers, the second opened while the first is still on the page. */
async function openSecondThenCloseFirst(
  secondAnchor: (first: HTMLElement) => HTMLElement
) {
  const first = shallowRef(true);
  const second = shallowRef<HTMLElement | null>(null);
  const onClose = vi.fn();
  const popover = (
    label: string,
    open: boolean,
    anchor: HTMLElement | null,
    close: () => void
  ) =>
    h(ArkSurface, {
      open,
      modal: false,
      label,
      dir: "ltr",
      anchor,
      contentAttrs: { "data-popover": label },
      children: h("button", label),
      onClose: close,
    });
  const host = document.createElement("div");
  const toolbar = document.createElement("button");
  document.body.append(host, toolbar);
  const app = createApp(
    defineComponent({
      setup: () => () => [
        popover("first", first.value, toolbar, vi.fn()),
        popover("second", second.value !== null, second.value, onClose),
      ],
    })
  );
  app.mount(host);
  cleanups.push(() => app.unmount());
  const content = (label: string) =>
    document.querySelector<HTMLElement>(`[data-popover="${label}"]`);
  await vi.waitFor(() => expect(content("first")).not.toBeNull());
  second.value = secondAnchor(content("first")!);
  await vi.waitFor(() =>
    expect(content("second")?.style.getPropertyValue("--layer-index")).toBe("1")
  );
  first.value = false;
  await vi.waitFor(() =>
    expect(content("second")?.style.getPropertyValue("--layer-index")).toBe("0")
  );
  await nextTick();
  return onClose;
}

it("stays open when the popover beside it closes", async () => {
  const onClose = await openSecondThenCloseFirst(() => {
    const anchor = document.createElement("button");
    document.body.append(anchor);
    return anchor;
  });
  expect(onClose).not.toHaveBeenCalled();
});

it("closes with the popover it was opened from", async () => {
  const onClose = await openSecondThenCloseFirst((first) =>
    first.querySelector("button")!
  );
  expect(onClose).toHaveBeenCalledOnce();
});
