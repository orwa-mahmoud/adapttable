import { it } from "vitest";

import { sidePanelTabsTests } from "../../vue/test/kit/sidePanelTabs";
import { DataTable } from "../src";
import { sidePanel } from "../src/side-panel";

for (const test of sidePanelTabsTests({
  DataTable,
  sidePanel,
}))
  it(test.name, test.run);
