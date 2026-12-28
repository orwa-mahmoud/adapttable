import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { linkStandardTests } from "../../vue/test/kit/linkStandard";
import { DataTable } from "../src";
import { standardFeatures } from "../src/preset";

for (const test of linkStandardTests({
  DataTable,
  standardFeatures,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
