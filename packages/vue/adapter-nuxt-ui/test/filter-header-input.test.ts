import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { filterHeaderInputTests } from "../../vue/test/kit/filterHeaderInput";
import { FilterHeaderRow } from "../src/header-filters";

for (const test of filterHeaderInputTests({
  name: "nuxt-ui",
  FilterHeaderRow,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
