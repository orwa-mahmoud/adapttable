import { it } from "vitest";

import { columnLayoutFeatureTests } from "../../react/test/kit/suites/columnLayoutFeature";
import { kit } from "./data-table.test-utils";

for (const test of columnLayoutFeatureTests(kit)) it(test.name, test.run);
