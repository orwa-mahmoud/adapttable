import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { reorderHandlerTests } from "../../vue/test/kit/reorderHandler";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowReorder } from "../src/row-reorder";

for (const test of reorderHandlerTests({
  DataTable,
  cards,
  rowReorder,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
