import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { treeLoadingTests } from "../../vue/test/kit/treeLoading";
import { DataTable } from "../src";
import { tree } from "../src/tree";

for (const test of treeLoadingTests({
  DataTable,
  tree,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
