import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { it } from "vitest";

import { shownStatesTests } from "../../vue/test/kit/shownStates";
import { DataTable } from "../src";
import { columnMenu } from "../src/column-menu";
import { densityChooser } from "../src/density";
import { rowActions } from "../src/row-actions";
import { sidePanel } from "../src/side-panel";

const source = createRequire(import.meta.url).resolve("../src/styles.css");

for (const test of shownStatesTests({
  DataTable,
  columnMenu,
  densityChooser,
  rowActions,
  sidePanel,
  css: readFileSync(source, "utf8"),
  density: ".at-headless-density-option",
  tab: ".at-headless-tab",
}))
  it(test.name, test.run);
