import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { it } from "vitest";

import { servedWindowTests } from "../../react/test/kit/suites/servedWindow";
import { kit } from "./data-table.test-utils";

for (const test of servedWindowTests(kit, (table) => (
  <ChakraProvider value={defaultSystem}>{table}</ChakraProvider>
)))
  it(test.name, test.run);
