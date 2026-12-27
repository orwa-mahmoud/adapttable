import { it } from "vitest";

import { localizedFilterTests } from "../../vue/test/kit/localizedFilter";
import { DataTable } from "../src";
import { filters } from "../src/filters";

for (const test of localizedFilterTests({
  name: "vue-headless-ui",
  DataTable,
  filters,
}))
  it(test.name, test.run);
