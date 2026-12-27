import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { Quasar } from "quasar";
import { it } from "vitest";

import { cardListTests } from "../../vue/test/kit/cardList";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowEditing } from "../src/editing";
import { grouping } from "../src/grouping";
import { rowDetail } from "../src/row-detail";
import { rowPinning } from "../src/row-pinning";
import { selection } from "../src/selection";

const source = createRequire(import.meta.url).resolve("../src/styles.css");
const css = readFileSync(source, "utf8");

for (const test of cardListTests({
  cards,
  DataTable,
  css,
  grouping,
  rowDetail,
  rowEditing,
  rowPinning,
  selection,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);
