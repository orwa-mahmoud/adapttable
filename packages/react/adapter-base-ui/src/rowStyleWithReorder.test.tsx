import { it } from "vitest";

import { rowStyleWithReorderTests } from "../../react/test/kit/suites/rowStyleWithReorder";
import { kit } from "./data-table.test-utils";

for (const test of rowStyleWithReorderTests(kit)) it(test.name, test.run);
