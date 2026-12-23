// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { columnLayoutFeatureTests } from "../../angular/test/kit/suites/columnLayoutFeature";
import { kit } from "../testing/kit";

for (const test of columnLayoutFeatureTests(kit)) it(test.name, test.run);
