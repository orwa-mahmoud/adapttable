import { it } from "vitest";

import {
  groupChevronDirectionTests,
  rowChevronDirectionTests,
} from "../../react/test/kit/suites/chevronDirection";
import { kit } from "./data-table.test-utils";

for (const test of groupChevronDirectionTests(kit)) it(test.name, test.run);
for (const test of rowChevronDirectionTests(kit)) it(test.name, test.run);
