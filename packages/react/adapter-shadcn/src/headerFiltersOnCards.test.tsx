import { it } from "vitest";

import { headerFiltersOnCardsTests } from "../../react/test/kit/suites/headerFiltersOnCards";
import { kit } from "./data-table.test-utils";

for (const test of headerFiltersOnCardsTests(kit)) it(test.name, test.run);
