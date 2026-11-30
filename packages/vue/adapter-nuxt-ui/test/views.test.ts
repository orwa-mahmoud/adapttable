import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";

for (const test of viewsTests({
  name: "nuxt-ui",
  DataTable,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
