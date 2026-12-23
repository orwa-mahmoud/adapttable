import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { rowRedrawTests } from "../../vue/test/kit/rowRedraws";
import { DataTable } from "../src";

for (const test of rowRedrawTests({
  DataTable,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
