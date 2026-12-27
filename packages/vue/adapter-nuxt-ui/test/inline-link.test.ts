import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { inlineLinkTests } from "../../vue/test/kit/inlineLink";
import { DataTable } from "../src";
import { filters } from "../src/filters";

for (const test of inlineLinkTests({
  DataTable,
  filters,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
