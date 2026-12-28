import { Quasar } from "quasar";
import { it } from "vitest";

import { assistantPanelFocusTests } from "../../vue/test/kit/assistantPanelFocus";
import { DataTable } from "../src";
import { TableAssistant } from "../src/assistant";

for (const test of assistantPanelFocusTests({
  DataTable,
  TableAssistant,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
