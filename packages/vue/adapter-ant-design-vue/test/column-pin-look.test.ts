import { it } from "vitest";

import { columnPinTests } from "../../vue/test/kit/columnPinLook";
import { antdColumnMenuSlots } from "../src/columns/antdColumnMenuControls";

for (const test of columnPinTests({
  Button: antdColumnMenuSlots.Button,
  primary: ".ant-btn-primary",
}))
  it(test.name, test.run);
