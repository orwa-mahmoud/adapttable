import { it } from "vitest";

import { filterPanelFieldsTests } from "../../vue/test/kit/filterPanelFields";
import { DataTable } from "../src";
import { filters, filtersDeclared, textFilterWidget } from "../src/filters";

for (const test of filterPanelFieldsTests({
  DataTable,
  filters,
  filtersDeclared,
  textFilterWidget,
}))
  it(test.name, test.run);
