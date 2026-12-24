import { it } from "vitest";

import { bulkActionsTests } from "../../react/test/kit/suites/bulkActions";
import { kit } from "./data-table.test-utils";

for (const test of bulkActionsTests(kit)) it(test.name, test.run);
