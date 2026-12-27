import { it } from "vitest";

import { columnPinTests } from "../../vue/test/kit/columnPinLook";
import { elementColumnMenuSlots } from "../src/columns/elementColumnMenuControls";

for (const test of columnPinTests({
  Button: elementColumnMenuSlots.Button,
  primary: ".el-button--primary",
}))
  it(test.name, test.run);
