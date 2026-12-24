import { it } from "vitest";

import { focusAfterRemovalTests } from "../../angular/test/kit/suites/focusAfterRemoval";
import { kit } from "../testing/kit";

for (const test of focusAfterRemovalTests(kit)) it(test.name, test.run);
