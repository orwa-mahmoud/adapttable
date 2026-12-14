import { Quasar } from "quasar";
import { describe, it } from "vitest";

import { pagerConformanceTests } from "../../vue/test/pagerConformance";
import { DataTable, PaginationFooter } from "../src";

describe("the pager left out — quasar", () => {
  for (const test of pagerConformanceTests({
    name: "quasar",
    DataTable,
    PaginationFooter,
    install: (app) => {
      app.use(Quasar, { config: {} });
    },
  }))
    it(test.name, test.run);
});
