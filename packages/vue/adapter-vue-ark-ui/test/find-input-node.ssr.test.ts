// @vitest-environment node
import { expect, it, vi } from "vitest";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";

import { arkInput } from "../src/controls/basic";

it("does not expose a native input ref on the server", async () => {
  const callback = vi.fn();
  const app = createSSRApp(() =>
    arkInput({
      value: "Ada",
      attrs: { ref: callback, "aria-label": "Name" },
      onChange: vi.fn(),
    })
  );
  const html = await renderToString(app);
  expect(html).toMatch(/<input[^>]*value="Ada"/);
  expect(html).toContain("adapttable-ark-ui-input");
  expect(callback).not.toHaveBeenCalled();
});
