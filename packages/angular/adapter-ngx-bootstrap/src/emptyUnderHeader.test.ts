// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { emptyUnderHeaderTests } from "../../angular/test/kit/suites/emptyUnderHeader";
import { kit } from "../testing/kit";

for (const test of emptyUnderHeaderTests(kit)) it(test.name, test.run);
