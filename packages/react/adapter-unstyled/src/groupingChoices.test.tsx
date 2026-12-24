import { it } from "vitest";

import { groupingChoicesTests } from "../../react/test/kit/suites/groupingChoices";
import { chooseOption } from "./choose-option.test-utils";
import { kit } from "./data-table.test-utils";

for (const test of groupingChoicesTests(kit, chooseOption))
  it(test.name, test.run);
