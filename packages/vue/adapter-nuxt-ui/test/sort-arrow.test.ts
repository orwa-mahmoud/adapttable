import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { sortArrowTests } from "../../vue/test/kit/sortArrow";
import { DataTable } from "../src";

for (const test of sortArrowTests({
  DataTable,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
