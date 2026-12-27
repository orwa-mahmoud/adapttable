import { it } from "vitest";

import { emptyUnderHeaderTests } from "../../react/test/kit/suites/emptyUnderHeader";
import { kit } from "./data-table.test-utils";

for (const test of emptyUnderHeaderTests(kit)) it(test.name, test.run);
