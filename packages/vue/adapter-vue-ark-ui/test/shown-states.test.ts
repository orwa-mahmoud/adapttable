import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { expect, it } from "vitest";

import { find, mountTable, settle } from "../../vue/test/kit/harness";
import { shownStatesTests } from "../../vue/test/kit/shownStates";
import { DataTable } from "../src";
import { columnMenu } from "../src/column-menu";
import { densityChooser } from "../src/density";
import { rowActions } from "../src/row-actions";
import { sidePanel } from "../src/side-panel";

const source = createRequire(import.meta.url).resolve("../src/styles.css");
const css = readFileSync(source, "utf8");

for (const test of shownStatesTests({
  DataTable,
  columnMenu,
  densityChooser,
  rowActions,
  sidePanel,
  css,
  density: ".adapttable-ark-ui-density-option",
  tab: ".adapttable-ark-ui-tab",
}))
  it(test.name, test.run);

it("rings the density the keyboard is on", async () => {
  const sheet = document.createElement("style");
  sheet.textContent = css;
  document.head.append(sheet);
  const { root, unmount } = await mountTable(
    { DataTable },
    {
      data: [{ id: "ada" }],
      columns: [{ key: "id", header: "Name" }],
      features: [densityChooser()],
    }
  );
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Tab", bubbles: true })
  );
  const choice = find(root, ".adapttable-ark-ui-density-option");
  find(choice, "input").focus();
  await settle();
  expect(getComputedStyle(choice).outline).toContain("solid");
  unmount();
  sheet.remove();
});
