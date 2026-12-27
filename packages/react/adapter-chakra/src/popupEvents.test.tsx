import { it } from "vitest";

import { popupEventsTests } from "../../react/test/kit/suites/popupEvents";
import { kit } from "./data-table.test-utils";

for (const test of popupEventsTests(kit)) it(test.name, test.run);
