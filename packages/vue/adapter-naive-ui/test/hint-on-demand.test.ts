import { it } from "vitest";

import { hintOnDemandTests } from "../../vue/test/kit/hintOnDemand";
import { naiveButton } from "../src/controls/button";
import { withNaiveHint } from "../src/controls/hint";

for (const test of hintOnDemandTests({
  hinted: (hint) =>
    withNaiveHint(hint, (attrs) =>
      naiveButton({ ...attrs, "aria-label": hint.name }, hint.name)
    ),
  tip: ".n-tooltip",
}))
  it(test.name, test.run);
