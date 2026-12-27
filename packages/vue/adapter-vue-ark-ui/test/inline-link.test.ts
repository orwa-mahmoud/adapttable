import { it } from "vitest";

import { inlineLinkTests } from "../../vue/test/kit/inlineLink";
import { DataTable } from "../src";
import { filters } from "../src/filters";

for (const test of inlineLinkTests({
  DataTable,
  filters,
}))
  it(test.name, test.run);
