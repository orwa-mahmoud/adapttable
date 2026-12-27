import { QDialog, Quasar } from "quasar";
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
      QDialog,
      {
        modelValue: true,
        "onUpdate:modelValue": (open: boolean) => {
          if (!open) onClose();
        },
      },
      { default: () => h("div", [content()]) }
    ),
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
