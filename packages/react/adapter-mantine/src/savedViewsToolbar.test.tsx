import { it } from "vitest";

import { savedViewsMenuTests } from "../../react/test/kit/suites/savedViewsMenu";
import { kit } from "./data-table.test-utils";

for (const test of savedViewsMenuTests(kit)) it(test.name, test.run);
