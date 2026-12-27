import { it } from "vitest";

import { localizedFilterTests } from "../../vue/test/kit/localizedFilter";
import { DataTable } from "../src";
import { filters } from "../src/filters";

for (const test of localizedFilterTests({
  name: "reka-ui",
  DataTable,
  filters,
}))
  it(test.name, test.run);
