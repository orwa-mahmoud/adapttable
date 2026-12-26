import { it } from "vitest";

import { hintOnDemandTests } from "../../vue/test/kit/hintOnDemand";
import { bvnButton } from "../src/controls/button";
import { withBvnHint } from "../src/controls/hint";

for (const test of hintOnDemandTests({
  hinted: (hint) =>
    withBvnHint(hint, (attrs) =>
      bvnButton({ ...attrs, "aria-label": hint.name }, hint.name)
    ),
  tip: '[role="tooltip"]',
}))
  it(test.name, test.run);
