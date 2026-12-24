import { it } from "vitest";

import { panelFocusTests } from "../../angular/test/kit/suites/panelFocus";
import { kit } from "../testing/kit";

for (const test of panelFocusTests(kit)) it(test.name, test.run);
