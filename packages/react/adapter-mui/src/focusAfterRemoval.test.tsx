import { it } from "vitest";

import { focusAfterRemovalTests } from "../../react/test/kit/suites/focusAfterRemoval";
import { kit } from "./data-table.test-utils";

for (const test of focusAfterRemovalTests(kit)) it(test.name, test.run);
