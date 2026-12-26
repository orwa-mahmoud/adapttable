import { it } from "vitest";

import { savedViewNamesTests } from "../../react/test/kit/suites/savedViewNames";
import { kit } from "./data-table.test-utils";

for (const test of savedViewNamesTests(kit)) it(test.name, test.run);
