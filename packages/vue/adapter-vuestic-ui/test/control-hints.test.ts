import { it } from "vitest";

import { controlHintTests } from "../../vue/test/kit/controlHints";
import { vuesticButton } from "../src/controls/button";
import { withVuesticHint } from "../src/controls/hint";
import { vuesticColumnGroupToggle } from "../src/vuesticHierarchyControls";

for (const test of controlHintTests({
  columnGroupToggle: vuesticColumnGroupToggle,
  hinted: (hint) =>
    withVuesticHint(hint, (attrs) =>
      vuesticButton(
        { ...attrs, "aria-label": hint.name, disabled: hint.disabled },
        hint.name
      )
    ),
}))
  it(test.name, test.run);
