import { DialogContent, DialogRoot } from "@ark-ui/vue";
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
      DialogRoot,
      { open: true, onOpenChange: onClose },
      { default: () => h(DialogContent, null, { default: content }) }
    ),
}))
  it(test.name, test.run);
