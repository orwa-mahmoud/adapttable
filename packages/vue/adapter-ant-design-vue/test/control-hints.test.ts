import { it } from "vitest";

import { controlHintTests } from "../../vue/test/kit/controlHints";
import { antdColumnGroupToggle } from "../src/antdHierarchyControls";
import { antdButton } from "../src/controls/button";
import { withAntdHint } from "../src/controls/hint";

for (const test of controlHintTests({
  columnGroupToggle: antdColumnGroupToggle,
  hinted: (hint) =>
    withAntdHint(hint, (attrs) =>
      antdButton(
        { ...attrs, "aria-label": hint.name, disabled: hint.disabled },
        hint.name
      )
    ),
}))
  it(test.name, test.run);
