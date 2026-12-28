import { it } from "vitest";

import { windowAfterRetryTests } from "../../vue/test/kit/windowAfterRetry";
import { DataTable } from "../src";
import { virtualize } from "../src/virtualize";

for (const test of windowAfterRetryTests({
  DataTable,
  virtualize,
}))
  it(test.name, test.run);
