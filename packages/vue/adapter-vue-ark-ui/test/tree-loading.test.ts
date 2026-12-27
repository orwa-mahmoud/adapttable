import { it } from "vitest";

import { treeLoadingTests } from "../../vue/test/kit/treeLoading";
import { DataTable } from "../src";
import { tree } from "../src/tree";

for (const test of treeLoadingTests({
  DataTable,
  tree,
}))
  it(test.name, test.run);
