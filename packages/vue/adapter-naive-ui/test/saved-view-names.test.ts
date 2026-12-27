import { NModal } from "naive-ui";
import { it } from "vitest";
import { h } from "vue";

import { savedViewNameTests } from "../../vue/test/kit/savedViewNames";
import { DataTable } from "../src";
import { savedViews, SavedViewsPanel } from "../src/saved-views";

for (const test of savedViewNameTests({
  DataTable,
  savedViews,
  SavedViewsPanel,
  dialog: (content, onClose) =>
    h(
      NModal,
      {
        show: true,
        "onUpdate:show": (show: boolean) => {
          if (!show) onClose();
        },
      },
      { default: () => h("div", [content()]) }
    ),
}))
  it(test.name, test.run);
