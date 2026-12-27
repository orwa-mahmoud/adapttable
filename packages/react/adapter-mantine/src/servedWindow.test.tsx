import { MantineProvider } from "@mantine/core";
import { it } from "vitest";

import { servedWindowTests } from "../../react/test/kit/suites/servedWindow";
import { kit } from "./data-table.test-utils";

for (const test of servedWindowTests(kit, (table) => (
  <MantineProvider>{table}</MantineProvider>
)))
  it(test.name, test.run);
