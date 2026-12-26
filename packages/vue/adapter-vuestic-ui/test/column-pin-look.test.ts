import { it } from "vitest";

import { columnPinTests } from "../../vue/test/kit/columnPinLook";
import { vuesticColumnMenuSlots } from "../src/columns/vuesticColumnMenuControls";

for (const test of columnPinTests({
  Button: vuesticColumnMenuSlots.Button,
  primary: '[style*="--va-background-color-opacity: 1"]',
}))
  it(test.name, test.run);
