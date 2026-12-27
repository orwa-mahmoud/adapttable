import { it } from "vitest";

import { headerFilterTwoTablesTests } from "../../react/test/kit/suites/headerFilterTwoTables";
import { kit } from "./data-table.test-utils";

for (const test of headerFilterTwoTablesTests(kit)) it(test.name, test.run);
