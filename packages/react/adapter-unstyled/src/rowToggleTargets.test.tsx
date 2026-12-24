import { it } from "vitest";

import { rowToggleTargetsTests } from "../../react/test/kit/suites/rowToggleTargets";
import { kit } from "./data-table.test-utils";

for (const test of rowToggleTargetsTests(kit, { groups: false }))
  it(test.name, test.run);
