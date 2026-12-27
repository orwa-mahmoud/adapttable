import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { treeSelectionTests } from "../../vue/test/kit/treeSelection";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { selection } from "../src/selection";
import { tree } from "../src/tree";

for (const test of treeSelectionTests({
  DataTable,
  cards,
  selection,
  tree,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
