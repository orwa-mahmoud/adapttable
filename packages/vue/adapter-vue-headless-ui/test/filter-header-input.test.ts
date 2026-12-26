import { it } from "vitest";

import { filterHeaderInputTests } from "../../vue/test/kit/filterHeaderInput";
import { FilterHeaderRow } from "../src/header-filters";

for (const test of filterHeaderInputTests({
  name: "vue-headless-ui",
  FilterHeaderRow,
}))
  it(test.name, test.run);
