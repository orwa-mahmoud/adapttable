import { it } from "vitest";

import { localizedFilterTests } from "../../vue/test/kit/localizedFilter";
import { DataTable } from "../src";
import { filters } from "../src/filters";

for (const test of localizedFilterTests({
  name: "bootstrap-vue-next",
  DataTable,
  filters,
}))
  it(test.name, test.run);
