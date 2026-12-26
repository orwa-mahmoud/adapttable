import { it } from "vitest";

import { controlHintTests } from "../../vue/test/kit/controlHints";
import { bvnColumnGroupToggle } from "../src/bvnHierarchyControls";
import { bvnButton } from "../src/controls/button";
import { withBvnHint } from "../src/controls/hint";

for (const test of controlHintTests({
  columnGroupToggle: bvnColumnGroupToggle,
  nativeFirst: true,
  hinted: (hint) =>
    withBvnHint(hint, (attrs) =>
      bvnButton(
        { ...attrs, "aria-label": hint.name, disabled: hint.disabled },
        hint.name
      )
    ),
}))
  it(test.name, test.run);
