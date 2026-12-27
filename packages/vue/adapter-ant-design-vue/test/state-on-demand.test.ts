import { it } from "vitest";

import { stateOnDemandTests } from "../../vue/test/kit/stateOnDemand";
import { DataTable } from "../src";

for (const test of stateOnDemandTests({
  DataTable,
  alert: ".ant-alert",
}))
  it(test.name, test.run);
