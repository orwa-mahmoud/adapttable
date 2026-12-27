import { it } from "vitest";

import { classNameHookTests } from "../../vue/test/kit/classNameHooks";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { filters } from "../src/filters";
import { rowReorder } from "../src/row-reorder";

for (const test of classNameHookTests({
  DataTable,
  cards,
  filters,
  rowReorder,
}))
  it(test.name, test.run);
