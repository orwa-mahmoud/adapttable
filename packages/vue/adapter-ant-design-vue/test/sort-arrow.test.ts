import { it } from "vitest";

import { sortArrowTests } from "../../vue/test/kit/sortArrow";
import { DataTable } from "../src";

for (const test of sortArrowTests({
  DataTable,
}))
  it(test.name, test.run);
