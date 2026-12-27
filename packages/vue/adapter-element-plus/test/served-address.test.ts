import { ID_INJECTION_KEY } from "element-plus";
import { it } from "vitest";

import { servedAddressTests } from "../../vue/test/kit/servedAddress";
import { DataTable } from "../src";

for (const test of servedAddressTests({
  DataTable,
  // Element Plus asks a server-drawn app for its ids.
  install: (app) => app.provide(ID_INJECTION_KEY, { prefix: 1, current: 0 }),
}))
  it(test.name, test.run);
