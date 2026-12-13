import { describe, it } from "vitest";

import { pagerConformanceTests } from "../../vue/test/pagerConformance";
import { DataTable, PaginationFooter } from "../src";

describe("the pager left out — ant-design-vue", () => {
  for (const test of pagerConformanceTests({
    name: "ant-design-vue",
    DataTable,
    PaginationFooter,
  }))
    it(test.name, test.run);
});
