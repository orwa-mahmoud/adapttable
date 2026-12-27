import { it } from "vitest";

import { removeTargetsTests } from "../../react/test/kit/suites/removeTargets";
import { kit } from "./data-table.test-utils";

for (const test of removeTargetsTests(kit, { hostStyled: true }))
  it(test.name, test.run);
