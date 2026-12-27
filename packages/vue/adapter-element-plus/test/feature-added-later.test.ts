import { it } from "vitest";

import { featureAddedLaterTests } from "../../vue/test/kit/featureAddedLater";
import { DataTable } from "../src";
import { sidePanel } from "../src/side-panel";
import { tree } from "../src/tree";

for (const test of featureAddedLaterTests({
  DataTable,
  sidePanel,
  tree,
}))
  it(test.name, test.run);
