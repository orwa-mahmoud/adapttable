import { Dialog, DialogPanel } from "@headlessui/vue";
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
      Dialog,
      { open: true, onClose },
      { default: () => h(DialogPanel, null, { default: content }) }
    ),
}))
  it(test.name, test.run);
