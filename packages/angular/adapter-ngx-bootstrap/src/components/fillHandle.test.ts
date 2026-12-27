// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { fillHandleTests } from "../../../angular/test/kit/suites/fillHandle";
import { kit } from "../../testing/kit";

for (const test of fillHandleTests(kit)) it(test.name, test.run);
