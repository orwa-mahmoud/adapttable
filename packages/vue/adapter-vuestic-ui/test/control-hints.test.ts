import { expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import { controlHintTests } from "../../vue/test/kit/controlHints";
import { vuesticButton } from "../src/controls/button";
import { withVuesticHint } from "../src/controls/hint";
import { vuesticColumnGroupToggle } from "../src/vuesticHierarchyControls";

for (const test of controlHintTests({
  columnGroupToggle: vuesticColumnGroupToggle,
  hinted: (hint) =>
    withVuesticHint(hint, (attrs) =>
      vuesticButton(
        { ...attrs, "aria-label": hint.name, disabled: hint.disabled },
        hint.name
      )
    ),
}))
  it(test.name, test.run);

it("a hint that closes leaves the focus where the reader took it", async () => {
  vi.useFakeTimers();
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () => [
      withVuesticHint({ text: "Stop answering", name: "Stop" }, (attrs) =>
        vuesticButton({ ...attrs, "aria-label": "Stop" }, "Stop")
      ),
      h("input", { "aria-label": "Elsewhere" }),
    ],
  });
  try {
    app.mount(host);
    await vi.advanceTimersByTimeAsync(50);
    const anchor = host.querySelector("button")?.parentElement;
    anchor?.dispatchEvent(new MouseEvent("mouseenter"));
    await vi.advanceTimersByTimeAsync(1000);
    expect(document.body.textContent).toContain("Stop answering");
    const elsewhere = host.querySelector("input");
    elsewhere?.focus();
    anchor?.dispatchEvent(new MouseEvent("mouseleave"));
    await vi.advanceTimersByTimeAsync(1000);
    await nextTick();
    expect(document.body.textContent).not.toContain("Stop answering");
    expect(document.activeElement).toBe(elsewhere);
  } finally {
    app.unmount();
    host.remove();
    vi.useRealTimers();
  }
});
