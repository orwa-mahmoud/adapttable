import { it } from "vitest";

import { emptyUnderHeaderTests } from "../../vue/test/kit/emptyUnderHeader";
import { DataTable } from "../src";
import { filters } from "../src/filters";
import { headerFilters } from "../src/header-filters";

for (const test of emptyUnderHeaderTests({
  DataTable,
  filters,
  headerFilters,
}))
  it(test.name, test.run);
