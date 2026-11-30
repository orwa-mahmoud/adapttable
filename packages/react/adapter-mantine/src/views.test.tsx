import { it } from "vitest";

import { viewsTests } from "../../react/test/kit/suites/views";
import { kit } from "./data-table.test-utils";

for (const test of viewsTests(kit)) it(test.name, test.run);
