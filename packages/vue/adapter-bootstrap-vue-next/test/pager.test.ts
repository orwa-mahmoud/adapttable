import { describe, it } from "vitest";

import { pagerConformanceTests } from "../../vue/test/pagerConformance";
import { DataTable, PaginationFooter } from "../src";

describe("the pager left out — bootstrap-vue-next", () => {
  for (const test of pagerConformanceTests({
    name: "bootstrap-vue-next",
    DataTable,
    PaginationFooter,
  }))
    it(test.name, test.run);
});
