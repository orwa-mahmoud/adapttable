import { it } from "vitest";

import { controlHintTests } from "../../vue/test/kit/controlHints";
import { elementColumnGroupToggle } from "../src/elementHierarchyControls";
import { elementButton } from "../src/controls/button";
import { withElementHint } from "../src/controls/hint";

for (const test of controlHintTests({
  columnGroupToggle: elementColumnGroupToggle,
  hinted: (hint) =>
    withElementHint(hint, (attrs) =>
      elementButton(
        { ...attrs, "aria-label": hint.name, disabled: hint.disabled },
        hint.name
      )
    ),
}))
  it(test.name, test.run);
