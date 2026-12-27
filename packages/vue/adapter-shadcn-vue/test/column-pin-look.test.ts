import { it } from "vitest";

import { columnPinTests } from "../../vue/test/kit/columnPinLook";
import { columnControls } from "../src/columns/controls";

for (const test of columnPinTests({
  Button: columnControls.Button,
  primary: '[data-variant="default"]',
}))
  it(test.name, test.run);
