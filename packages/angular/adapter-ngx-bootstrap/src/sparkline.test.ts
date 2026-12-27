// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { sparklineTests } from "../../angular/test/kit/suites/sparkline";
import { kit } from "../testing/kit";

for (const test of sparklineTests(kit)) it(test.name, test.run);
