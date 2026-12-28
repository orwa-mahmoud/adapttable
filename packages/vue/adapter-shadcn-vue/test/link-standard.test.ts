import { it } from "vitest";

import { linkStandardTests } from "../../vue/test/kit/linkStandard";
import { DataTable } from "../src";
import { standardFeatures } from "../src/preset";

for (const test of linkStandardTests({
  DataTable,
  standardFeatures,
}))
  it(test.name, test.run);
