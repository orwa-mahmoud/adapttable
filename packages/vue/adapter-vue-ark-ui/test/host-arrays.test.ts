import { it } from "vitest";

import { hostArrayTests } from "../../vue/test/kit/hostArrays";
import { DataTable } from "../src";

for (const test of hostArrayTests({
  DataTable,
}))
  it(test.name, test.run);
