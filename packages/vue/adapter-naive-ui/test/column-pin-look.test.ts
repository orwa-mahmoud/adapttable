import { it } from "vitest";

import { columnPinTests } from "../../vue/test/kit/columnPinLook";
import { naiveColumnMenuSlots } from "../src/columns/controls";

for (const test of columnPinTests({
  Button: naiveColumnMenuSlots.Button,
  primary: ".n-button--primary-type",
}))
  it(test.name, test.run);
