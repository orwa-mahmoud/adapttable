import { it } from "vitest";

import { viewsTests } from "../../angular/test/kit/suites/views";
import { kit } from "../testing/kit";

for (const test of viewsTests(kit)) it(test.name, test.run);
