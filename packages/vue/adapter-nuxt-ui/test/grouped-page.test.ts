import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { groupedPageTests } from "../../vue/test/kit/groupedPage";
import { DataTable } from "../src";
import { grouping } from "../src/grouping";
import { selection } from "../src/selection";

for (const test of groupedPageTests({
  DataTable,
  grouping,
  selection,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
