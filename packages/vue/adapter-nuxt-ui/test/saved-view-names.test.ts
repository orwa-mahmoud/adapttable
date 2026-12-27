import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { savedViewNameTests } from "../../vue/test/kit/savedViewNames";
import { DataTable } from "../src";
import { savedViews, SavedViewsPanel } from "../src/saved-views";

for (const test of savedViewNameTests({
  DataTable,
  savedViews,
  SavedViewsPanel,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
