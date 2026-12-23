import { it } from "vitest";

import { inputMethodKeysTests } from "../../react/test/kit/suites/inputMethodKeys";
import { kit } from "./data-table.test-utils";

for (const test of inputMethodKeysTests(kit)) it(test.name, test.run);
