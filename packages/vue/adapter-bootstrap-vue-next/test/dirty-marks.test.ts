import { it } from "vitest";

import { dirtyMarksTests } from "../../vue/test/kit/dirtyMarks";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { dirtyIndicators, editing } from "../src/editing";

for (const test of dirtyMarksTests({
  cards,
  name: "bootstrap-vue-next",
  DataTable,
  dirtyIndicators,
  editing,
}))
  it(test.name, test.run);
