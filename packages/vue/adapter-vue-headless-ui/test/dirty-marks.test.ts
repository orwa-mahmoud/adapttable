import { it } from "vitest";

import { dirtyMarksTests } from "../../vue/test/kit/dirtyMarks";
import { DataTable } from "../src";
import { dirtyIndicators, editing } from "../src/editing";

for (const test of dirtyMarksTests({
  name: "vue-headless-ui",
  DataTable,
  dirtyIndicators,
  editing,
}))
  it(test.name, test.run);
