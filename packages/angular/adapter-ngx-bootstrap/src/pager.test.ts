// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { pagerStandDownTests } from "../../angular/test/kit/suites/pagerStandDown";
import { kit } from "../testing/kit";

for (const test of pagerStandDownTests(kit)) it(test.name, test.run);
