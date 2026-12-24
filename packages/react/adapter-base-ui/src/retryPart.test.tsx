import { it } from "vitest";

import { retryButtonTests } from "../../react/test/kit/suites/retryButton";
import { kit } from "./data-table.test-utils";

for (const test of retryButtonTests(kit)) it(test.name, test.run);
