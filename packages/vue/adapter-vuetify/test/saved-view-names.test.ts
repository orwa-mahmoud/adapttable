import { it } from "vitest";
import { h } from "vue";
import { createVuetify } from "vuetify";
import { VDialog } from "vuetify/components/VDialog";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { savedViewNameTests } from "../../vue/test/kit/savedViewNames";
import DataTable from "../src/DataTable.vue";
import { savedViews, SavedViewsPanel } from "../src/saved-views";

for (const test of savedViewNameTests({
  DataTable,
  savedViews,
  SavedViewsPanel,
  dialog: (content, onClose) =>
    h(
      VDialog,
      {
        modelValue: true,
        "onUpdate:modelValue": (open: boolean) => {
          if (!open) onClose();
        },
      },
      { default: () => h("div", [content()]) }
    ),
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);
