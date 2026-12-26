// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { featuresTests } from "../../angular/test/kit/suites/features";
import { kit } from "../testing/kit";

for (const test of featuresTests(kit)) it(test.name, test.run);
