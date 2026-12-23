import { it } from "vitest";

import { rowAndPageMarksTests } from "../../react/test/kit/suites/rowAndPageMarks";
import { kit } from "./data-table.test-utils";

for (const test of rowAndPageMarksTests(kit)) it(test.name, test.run);
