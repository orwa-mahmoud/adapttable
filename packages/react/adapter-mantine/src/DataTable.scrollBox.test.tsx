import { it } from "vitest";

import { scrollBoxMeasureTests } from "../../react/test/kit/suites/scrollBoxMeasure";
import { kit } from "./data-table.test-utils";

for (const test of scrollBoxMeasureTests(kit)) it(test.name, test.run);
