import { it } from "vitest";

import { columnPinTests } from "../../vue/test/kit/columnPinLook";
import { bvnColumnMenuSlots } from "../src/columns/bvnColumnMenuControls";

for (const test of columnPinTests({
  Button: bvnColumnMenuSlots.Button,
  primary: ".btn-primary",
}))
  it(test.name, test.run);
