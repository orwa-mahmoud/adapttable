import { describe, it } from "vitest";

import { pagerConformanceTests } from "../../vue/test/pagerConformance";
import { DataTable, PaginationFooter } from "../src";

describe("the pager left out — reka-ui", () => {
  for (const test of pagerConformanceTests({
    name: "reka-ui",
    DataTable,
    PaginationFooter,
  }))
    it(test.name, test.run);
});
