// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { it } from "vitest";

import { contextMenuKeysTests } from "../../angular/test/kit/suites/contextMenuKeys";
import { kit } from "../testing/kit";

for (const test of contextMenuKeysTests(kit)) it(test.name, test.run);
