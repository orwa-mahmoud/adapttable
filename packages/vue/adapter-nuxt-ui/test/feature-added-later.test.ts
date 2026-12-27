import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { featureAddedLaterTests } from "../../vue/test/kit/featureAddedLater";
import { DataTable } from "../src";
import { sidePanel } from "../src/side-panel";
import { tree } from "../src/tree";

for (const test of featureAddedLaterTests({
  DataTable,
  sidePanel,
  tree,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
