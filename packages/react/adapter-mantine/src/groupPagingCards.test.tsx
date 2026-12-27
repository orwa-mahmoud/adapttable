import { it } from "vitest";

import { groupPagingCardsTests } from "../../react/test/kit/suites/groupPagingCards";
import { kit } from "./data-table.test-utils";

for (const test of groupPagingCardsTests(kit)) it(test.name, test.run);
