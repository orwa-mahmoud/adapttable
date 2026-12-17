// @vitest-environment node
import { expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { arkButton } from "../src/controls/basic";
import { arkCheckbox } from "../src/controls/checkbox";

it("renders real kit controls without DOM globals or attaching a server ref", async () => {
  expect(typeof window).toBe("undefined");
  expect(typeof document).toBe("undefined");
  const owner = vi.fn();
  const app = createSSRApp(() =>
    h("section", [
      arkButton(
        {
          ref: owner,
          "aria-label": "Act",
          "data-adapttable-part": "action-button",
        },
        "Act"
      ),
      arkCheckbox({
        attrs: { ref: owner, "aria-label": "Select" },
        checked: true,
        onChange: vi.fn(),
      }),
    ])
  );
  const html = await renderToString(app);
  expect(html).toMatch(/<button[^>]*data-adapttable-part="action-button"/);
  expect(html).toContain("adapttable-ark-ui-button");
  expect(html).toContain('data-scope="checkbox"');
  expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*checked/);
  expect(owner).not.toHaveBeenCalled();
});
