import { it } from "vitest";

import { serverGroupsTests } from "../../react/test/kit/suites/serverGroups";
import { kit } from "./data-table.test-utils";

for (const test of serverGroupsTests(kit)) it(test.name, test.run);
