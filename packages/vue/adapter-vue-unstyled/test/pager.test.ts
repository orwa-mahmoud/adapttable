import { describe, it } from "vitest";

import { pagerConformanceTests } from "../../vue/test/pagerConformance";
import { DataTable, PaginationFooter } from "../src";

describe("the pager left out — vue-unstyled", () => {
  for (const test of pagerConformanceTests({
    name: "vue-unstyled",
    DataTable,
    PaginationFooter,
  }))
    it(test.name, test.run);
});
