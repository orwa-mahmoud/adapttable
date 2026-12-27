import { Theme } from "@radix-ui/themes";
import { it } from "vitest";

import { servedWindowTests } from "../../react/test/kit/suites/servedWindow";
import { kit } from "./data-table.test-utils";

for (const test of servedWindowTests(kit, (table) => <Theme>{table}</Theme>))
  it(test.name, test.run);
