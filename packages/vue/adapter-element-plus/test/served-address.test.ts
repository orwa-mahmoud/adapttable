import { ID_INJECTION_KEY, ZINDEX_INJECTION_KEY } from "element-plus";
import { it } from "vitest";

import { servedAddressTests } from "../../vue/test/kit/servedAddress";
import { DataTable } from "../src";

for (const test of servedAddressTests({
  DataTable,
  // What Element Plus asks of an app a server draws.
  install: (app) => {
    app.provide(ID_INJECTION_KEY, { prefix: 1, current: 0 });
    app.provide(ZINDEX_INJECTION_KEY, { current: 0 });
  },
}))
  it(test.name, test.run);
