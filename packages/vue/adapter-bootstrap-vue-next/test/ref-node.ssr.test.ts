// @vitest-environment node
import { expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { bvnButton } from "../src/controls/button";
import BvnCheckbox from "../src/controls/BvnCheckbox.vue";
import { BvnCard } from "../src/presentation/BvnCard";

it("renders real kit controls without DOM globals or attaching a server ref", async () => {
  expect(typeof window).toBe("undefined");
  expect(typeof document).toBe("undefined");
  const owner = vi.fn();
  const app = createSSRApp(() =>
    h("section", [
      bvnButton(
        {
          ref: owner,
          "aria-label": "Act",
          "data-adapttable-part": "action-button",
        },
        "Act"
      ),
      h(BvnCheckbox, { checked: true, label: "Select", inputRef: owner }),
      h(
        BvnCard,
        {
          attrs: {
            ref: owner,
            role: "listitem",
            "data-adapttable-part": "card",
          },
        },
        { default: () => "Ada" }
      ),
    ])
  );
  const html = await renderToString(app);
  expect(html).toMatch(/<button[^>]*data-adapttable-part="action-button"/);
  expect(html).toContain('class="btn');
  expect(html).toContain('class="card');
  expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*checked/);
  expect(owner).not.toHaveBeenCalled();
});
