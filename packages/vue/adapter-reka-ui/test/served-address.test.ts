import { it } from "vitest";

import { servedAddressTests } from "../../vue/test/kit/servedAddress";
import { DataTable } from "../src";

for (const test of servedAddressTests({
  DataTable,
}))
  it(test.name, test.run);
