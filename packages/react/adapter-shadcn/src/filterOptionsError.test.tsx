import { it } from "vitest";

import { filterOptionsErrorTests } from "../../react/test/kit/suites/filterOptionsError";
import { kit } from "./data-table.test-utils";

for (const test of filterOptionsErrorTests(kit)) it(test.name, test.run);
