// @vitest-environment node
import { expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { vuesticButton } from "../src/controls/button";
import VuesticCheckbox from "../src/controls/VuesticCheckbox.vue";
import { VuesticCard } from "../src/presentation/VuesticCard";

it("renders real kit controls without DOM globals or attaching a server ref", async () => {
  expect(typeof window).toBe("undefined");
  expect(typeof document).toBe("undefined");
  const owner = vi.fn();
  const app = createSSRApp(() =>
    h("section", [
      vuesticButton(
        {
          ref: owner,
          "aria-label": "Act",
          "data-adapttable-part": "action-button",
        },
        "Act"
      ),
      h(VuesticCheckbox, { checked: true, label: "Select", inputRef: owner }),
      h(
        VuesticCard,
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
  expect(html).toContain("va-button");
  expect(html).toContain("va-card");
  expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*checked/);
  expect(owner).not.toHaveBeenCalled();
});
