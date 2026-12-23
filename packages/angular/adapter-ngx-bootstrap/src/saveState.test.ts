// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { saveStateTests } from "../../angular/test/kit/suites/saveState";
import { kit } from "../testing/kit";

for (const test of saveStateTests(kit)) it(test.name, test.run);
