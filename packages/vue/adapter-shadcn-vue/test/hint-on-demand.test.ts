import { it } from "vitest";

import { hintOnDemandTests } from "../../vue/test/kit/hintOnDemand";
import { withShadcnHint } from "../src/lib/hint";
import { shadcnAction } from "../src/tableControls";

for (const test of hintOnDemandTests({
  hinted: (hint) =>
    withShadcnHint(hint, (attrs) =>
      shadcnAction({ ...attrs, "aria-label": hint.name }, hint.name)
    ),
  tip: '[data-slot="tooltip-content"]',
}))
  it(test.name, test.run);
