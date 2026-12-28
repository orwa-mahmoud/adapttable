import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { hostArrayTests } from "../../vue/test/kit/hostArrays";
import { DataTable } from "../src";

for (const test of hostArrayTests({
  DataTable,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
