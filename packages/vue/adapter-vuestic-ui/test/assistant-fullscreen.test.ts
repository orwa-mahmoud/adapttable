import { it } from "vitest";

import { assistantFullscreenTests } from "../../vue/test/kit/assistantFullscreen";
import { DataTable } from "../src";
import { tableAssistant } from "../src/assistant";
import { fullscreen } from "../src/fullscreen";

for (const test of assistantFullscreenTests({
  DataTable,
  fullscreen,
  tableAssistant,
}))
  it(test.name, test.run);
