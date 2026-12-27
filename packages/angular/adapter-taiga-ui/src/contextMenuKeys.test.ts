import { it } from "vitest";

import { contextMenuKeysTests } from "../../angular/test/kit/suites/contextMenuKeys";
import { kit } from "../testing/kit";

for (const test of contextMenuKeysTests(kit)) it(test.name, test.run);
