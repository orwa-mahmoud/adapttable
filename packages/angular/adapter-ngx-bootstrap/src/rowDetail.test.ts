// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { rowDetailTests } from "../../angular/test/kit/suites/rowDetail";
import { kit } from "../testing/kit";

for (const test of rowDetailTests(kit)) it(test.name, test.run);
