import { it } from "vitest";

import { pagerStandDownTests } from "../../react/test/kit/suites/pagerStandDown";
import { kit } from "./data-table.test-utils";

for (const test of pagerStandDownTests(kit)) it(test.name, test.run);
