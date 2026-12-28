import { it } from "vitest";

import { nestedTablesTests } from "../../react/test/kit/suites/nestedTables";
import { kit } from "./data-table.test-utils";

for (const test of nestedTablesTests(kit)) it(test.name, test.run);
