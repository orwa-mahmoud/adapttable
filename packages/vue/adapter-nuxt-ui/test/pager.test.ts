import ui from "@nuxt/ui/vue-plugin";
import { describe, it } from "vitest";

import { pagerConformanceTests } from "../../vue/test/pagerConformance";
import { DataTable, PaginationFooter } from "../src";

describe("the pager left out — nuxt-ui", () => {
  for (const test of pagerConformanceTests({
    name: "nuxt-ui",
    DataTable,
    PaginationFooter,
    install: (app) => {
      app.use(ui);
    },
  }))
    it(test.name, test.run);
});
