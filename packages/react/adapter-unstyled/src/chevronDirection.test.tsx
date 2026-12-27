import { it } from "vitest";

import { groupChevronDirectionTests } from "../../react/test/kit/suites/chevronDirection";
import { kit } from "./data-table.test-utils";

// A row's chevron is turned by the app's own styles, from `data-expanded`.
for (const test of groupChevronDirectionTests(kit)) it(test.name, test.run);
