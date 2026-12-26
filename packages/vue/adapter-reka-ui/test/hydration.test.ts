import { it } from "vitest";

import { hydrationTests } from "../../vue/test/kit/hydration";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { filters } from "../src/filters";
import { grouping } from "../src/grouping";
import { headerFilters } from "../src/header-filters";
import { rowDetail } from "../src/row-detail";
import { selection } from "../src/selection";

for (const test of hydrationTests({
  cards,
  DataTable,
  filters,
  grouping,
  headerFilters,
  rowDetail,
  selection,
}))
  it(test.name, test.run);
