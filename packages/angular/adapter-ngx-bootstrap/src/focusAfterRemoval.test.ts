// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { focusAfterRemovalTests } from "../../angular/test/kit/suites/focusAfterRemoval";
import { kit } from "../testing/kit";

for (const test of focusAfterRemovalTests(kit)) it(test.name, test.run);
