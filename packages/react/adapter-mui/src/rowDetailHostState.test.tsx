import { it } from "vitest";

import { rowDetailHostStateTests } from "../../react/test/kit/suites/rowDetailHostState";
import { kit } from "./data-table.test-utils";

for (const test of rowDetailHostStateTests(kit)) it(test.name, test.run);
