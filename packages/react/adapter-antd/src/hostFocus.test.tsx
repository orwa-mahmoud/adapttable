import { it } from "vitest";

import { hostFocusTests } from "../../react/test/kit/suites/hostFocus";
import { kit } from "./data-table.test-utils";

for (const test of hostFocusTests(kit)) it(test.name, test.run);
