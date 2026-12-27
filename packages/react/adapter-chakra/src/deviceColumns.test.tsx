import { it } from "vitest";

import { deviceColumnsTests } from "../../react/test/kit/suites/deviceColumns";
import { kit } from "./data-table.test-utils";

for (const test of deviceColumnsTests(kit)) it(test.name, test.run);
