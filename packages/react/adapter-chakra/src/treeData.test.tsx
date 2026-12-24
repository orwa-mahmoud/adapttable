import { it } from "vitest";

import {
  treeDataTests,
  windowedTreeTests,
} from "../../react/test/kit/suites/treeData";
import { kit } from "./data-table.test-utils";

for (const test of treeDataTests(kit)) it(test.name, test.run);
for (const test of windowedTreeTests(kit)) it(test.name, test.run);
