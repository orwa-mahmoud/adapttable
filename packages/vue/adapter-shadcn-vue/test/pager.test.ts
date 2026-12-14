import { describe, it } from "vitest";

import { pagerConformanceTests } from "../../vue/test/pagerConformance";
import { DataTable, PaginationFooter } from "../src";

describe("the pager left out — shadcn-vue", () => {
  for (const test of pagerConformanceTests({
    name: "shadcn-vue",
    DataTable,
    PaginationFooter,
  }))
    it(test.name, test.run);
});
