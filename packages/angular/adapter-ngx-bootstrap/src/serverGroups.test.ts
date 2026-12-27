// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { serverGroupsTests } from "../../angular/test/kit/suites/serverGroups";
import { kit } from "../testing/kit";

for (const test of serverGroupsTests(kit)) it(test.name, test.run);
