import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { windowAfterRetryTests } from "../../vue/test/kit/windowAfterRetry";
import { DataTable } from "../src";
import { virtualize } from "../src/virtualize";

for (const test of windowAfterRetryTests({
  DataTable,
  virtualize,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);
