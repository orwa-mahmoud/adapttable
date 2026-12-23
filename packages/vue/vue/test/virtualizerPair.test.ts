import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, shallowRef } from "vue";

import { useVirtualizerPair } from "../src/specialized/virtualizerPair";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Mount the pair over a list that is already on the page. */
async function attach(box: HTMLElement | null) {
  const scope = effectScope();
  const pair = scope.run(() =>
    useVirtualizerPair({
      settings: () => ({
        count: 1000,
        estimateSize: () => 50,
        getItemKey: (index) => index,
        overscan: 2,
      }),
      enabled: () => true,
      elementMode: () => box !== null,
      scrollElement: () => box,
      scrollMargin: () => 0,
      active: shallowRef(true),
      isDisposed: () => false,
      onChange: () => undefined,
      afterUpdate: () => undefined,
    })
  );
  await nextTick();
  return { pair, stop: () => scope.stop() };
}

describe("the virtualizers of a window that arrives late", () => {
  it("leave a scroll box where the reader scrolled it", async () => {
    const box = document.createElement("div");
    document.body.append(box);
    box.scrollTop = 400;
    const scrollTo = vi.fn();
    box.scrollTo = scrollTo;
    const { stop } = await attach(box);
    expect(scrollTo).toHaveBeenCalled();
    for (const [options] of scrollTo.mock.calls)
      expect(options).toMatchObject({ top: 400 });
    stop();
    box.remove();
  });

  it("leave the page where the reader scrolled it", async () => {
    vi.stubGlobal("scrollY", 900);
    const scrollTo = vi
      .spyOn(window, "scrollTo")
      .mockImplementation(() => undefined);
    const { stop } = await attach(null);
    expect(scrollTo).toHaveBeenCalled();
    for (const [options] of scrollTo.mock.calls)
      expect(options).toMatchObject({ top: 900 });
    stop();
  });
});
