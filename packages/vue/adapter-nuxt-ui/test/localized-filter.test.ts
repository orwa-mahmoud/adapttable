import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { localizedFilterTests } from "../../vue/test/kit/localizedFilter";
import { DataTable } from "../src";
import { filters } from "../src/filters";

for (const test of localizedFilterTests({
  name: "nuxt-ui",
  DataTable,
  filters,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
